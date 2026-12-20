import type { Prisma } from '@prisma/client';
import type { LoyaltySettled, LoyaltyWindow } from '../../engine/index.ts';
import { prisma } from '../../shared/db.ts';
import { keysetAfter, type KeysetCursor } from '../../shared/pagination.ts';

type Db = Prisma.TransactionClient | typeof prisma;

export interface PointTransactionRow {
  id: string;
  depositId: string | null;
  amount: number;
  type: string;
  createdAt: Date;
}

export interface CitizenSummarySnapshot {
  verifiedWeightG: number;
  co2eAvoidedG: number;
  energyWh: number;
  pendingCount: number;
  pointsBalance: number;
}

export interface LoyaltyTxRow {
  amount: number;
  type: string;
  createdAt: Date;
}

export interface RewardOfferRow {
  id: string;
  partnerName: string;
  title: string;
  description: string;
  type: string;
  pointCost: number;
  stock: number;
  validUntil: Date;
  enabled: boolean;
  disabledReason: string | null;
  partnerId: string | null;
  faceValueTry: number | null;
}

export interface RedemptionWithOfferRow {
  id: string;
  userId: string;
  offerId: string;
  pointCost: number;
  code: string;
  idempotencyKey: string;
  ledgerSeq: number | null;
  createdAt: Date;
  partnerId: string | null;
  faceValueTry: number | null;
  expiresAt: Date | null;
  subscriberMask: string | null;
  offer: RewardOfferRow;
}

export const LIST_LIMIT_DEFAULT = 200;
export const LIST_LIMIT_MAX = 200;

// Tek anlik goruntu icin uc ozet okumasi waste/repository ithal edilmeden tek $transaction dizisinde toplanir.
export async function readCitizenSummarySnapshot(userId: string): Promise<CitizenSummarySnapshot> {
  const [verifiedTotals, pendingCount, points] = await prisma.$transaction([
    prisma.deposit.aggregate({
      where: { userId, status: 'VERIFIED' },
      _sum: {
        verifiedWeightG: true,
        co2eAvoidedG: true,
        energyWh: true,
      },
    }),
    prisma.deposit.count({
      where: { userId, status: 'PENDING' },
    }),
    prisma.pointTransaction.aggregate({
      where: { userId },
      _sum: { amount: true },
    }),
  ]);

  return {
    verifiedWeightG: verifiedTotals._sum.verifiedWeightG ?? 0,
    co2eAvoidedG: verifiedTotals._sum.co2eAvoidedG ?? 0,
    energyWh: verifiedTotals._sum.energyWh ?? 0,
    pendingCount,
    pointsBalance: points._sum.amount ?? 0,
  };
}

/** Kullanicinin kendi puan islemlerini yeniden eskiye dondurur. */
export function findPointTransactionsByUser(
  userId: string,
  take: number,
  cursor?: KeysetCursor,
): Promise<PointTransactionRow[]> {
  return prisma.pointTransaction.findMany({
    where: { userId, ...keysetAfter(cursor) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take,
    select: {
      id: true,
      depositId: true,
      amount: true,
      type: true,
      createdAt: true,
    },
  });
}

const ASC_ORDER = [{ createdAt: 'asc' as const }, { id: 'asc' as const }];
const SPEND_WHERE = { type: { in: ['SPEND', 'REVERSAL'] }, NOT: { amount: 0 } } satisfies Prisma.PointTransactionWhereInput;
const EARN_WHERE = { type: 'EARN', amount: { gt: 0 } } satisfies Prisma.PointTransactionWhereInput;

/** En fazla `take` satir (eskiden yeniye); `take` asilirsa cagiran pencere yoluna gecer. */
export function findLoyaltyRows(db: Db, userId: string, take: number): Promise<LoyaltyTxRow[]> {
  return db.pointTransaction.findMany({
    where: { userId },
    select: { amount: true, type: true, createdAt: true },
    orderBy: ASC_ORDER,
    take,
  });
}

export async function findSpendRange(
  db: Db,
  userId: string,
  now: Date,
): Promise<{ first: Date | null; last: Date | null }> {
  const range = await db.pointTransaction.aggregate({
    where: { userId, ...SPEND_WHERE, createdAt: { lte: now } },
    _min: { createdAt: true },
    _max: { createdAt: true },
  });
  return { first: range._min.createdAt, last: range._max.createdAt };
}

/** Pencere satirlari: tum harcamalar + harcamanin dokunabildigi/sinira yakin kazanclar. */
export function findLoyaltyWindowRows(
  db: Db,
  userId: string,
  now: Date,
  window: LoyaltyWindow,
  touchedUntil: Date,
): Promise<LoyaltyTxRow[]> {
  const band = (from: Date, to: Date) => ({
    ...EARN_WHERE,
    createdAt: { gte: later(from, window.deadBefore), lte: earlier(to, now) },
  });
  const earnBands = [
    band(window.deadBefore, touchedUntil),
    band(window.grayLive.from, window.grayLive.to),
    band(window.grayExpiring.from, window.grayExpiring.to),
  ];
  return db.pointTransaction.findMany({
    where: {
      userId,
      OR: [
        { ...SPEND_WHERE, createdAt: { lte: now } },
        ...earnBands,
      ],
    },
    select: { amount: true, type: true, createdAt: true },
    orderBy: ASC_ORDER,
  });
}

function earlier(a: Date, b: Date): Date {
  return a.getTime() <= b.getTime() ? a : b;
}

function later(a: Date, b: Date): Date {
  return a.getTime() >= b.getTime() ? a : b;
}

/** Harcamanin dokunamadigi kesin canli kazanclarin toplamlari (iki toplama sorgusu). */
export async function aggregateLoyaltySettled(
  db: Db,
  userId: string,
  now: Date,
  window: LoyaltyWindow,
  touchedUntil: Date,
): Promise<LoyaltySettled> {
  const [expiring, steady] = await Promise.all([
    db.pointTransaction.aggregate({
      where: {
        userId,
        ...EARN_WHERE,
        createdAt: { gt: later(window.expiringRegion.after, touchedUntil), lt: earlier(window.expiringRegion.before, now) },
      },
      _sum: { amount: true },
      _min: { createdAt: true },
    }),
    db.pointTransaction.aggregate({
      where: { userId, ...EARN_WHERE, createdAt: { gt: later(window.steadyAfter, touchedUntil), lte: now } },
      _sum: { amount: true },
    }),
  ]);
  return {
    expiringPoints: expiring._sum.amount ?? 0,
    expiringFirstAt: expiring._min.createdAt,
    steadyPoints: steady._sum.amount ?? 0,
  };
}

export async function sumVerifiedWeightG(db: Db, userId: string): Promise<number> {
  const totals = await db.deposit.aggregate({
    where: { userId, status: 'VERIFIED' },
    _sum: { verifiedWeightG: true },
  });
  return totals._sum.verifiedWeightG ?? 0;
}

export function findAllRewardOffers(): Promise<RewardOfferRow[]> {
  return prisma.rewardOffer.findMany({
    orderBy: [{ enabled: 'desc' }, { pointCost: 'asc' }, { id: 'asc' }],
  });
}

export function findRewardOfferById(
  client: Prisma.TransactionClient | typeof prisma,
  offerId: string,
): Promise<RewardOfferRow | null> {
  return client.rewardOffer.findUnique({ where: { id: offerId } });
}

export function findRedemptionByIdempotencyKey(
  client: Prisma.TransactionClient | typeof prisma,
  userId: string,
  idempotencyKey: string,
): Promise<RedemptionWithOfferRow | null> {
  return client.redemption.findUnique({
    where: { userId_idempotencyKey: { userId, idempotencyKey } },
    include: { offer: true },
  });
}

export function findRedemptionsByUser(
  userId: string,
  take: number,
  cursor?: KeysetCursor,
): Promise<RedemptionWithOfferRow[]> {
  return prisma.redemption.findMany({
    where: { userId, ...keysetAfter(cursor) },
    include: { offer: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take,
  });
}

export function findLedgerEventIdBySeq(
  client: Prisma.TransactionClient | typeof prisma,
  seq: number,
): Promise<{ eventId: string } | null> {
  return client.ledgerEvent.findUnique({
    where: { seq },
    select: { eventId: true },
  });
}

export function findLedgerEventIdsBySeqs(
  seqs: readonly number[],
): Promise<Array<{ seq: number; eventId: string }>> {
  if (seqs.length === 0) return Promise.resolve([]);
  return prisma.ledgerEvent.findMany({
    where: { seq: { in: [...seqs] } },
    select: { seq: true, eventId: true },
  });
}
