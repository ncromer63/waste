import type { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db.ts';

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

export interface LoyaltySnapshot {
  transactions: Array<{ amount: number; type: string; createdAt: Date }>;
  verifiedWeightG: number;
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

const TRANSACTIONS_LIMIT = 200;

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
export function findPointTransactionsByUser(userId: string): Promise<PointTransactionRow[]> {
  return prisma.pointTransaction.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: TRANSACTIONS_LIMIT,
    select: {
      id: true,
      depositId: true,
      amount: true,
      type: true,
      createdAt: true,
    },
  });
}

export async function readUserLoyaltySnapshot(userId: string): Promise<LoyaltySnapshot> {
  const [transactions, verifiedTotals] = await prisma.$transaction([
    prisma.pointTransaction.findMany({
      where: { userId },
      select: { amount: true, type: true, createdAt: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    }),
    prisma.deposit.aggregate({
      where: { userId, status: 'VERIFIED' },
      _sum: { verifiedWeightG: true },
    }),
  ]);

  return {
    transactions,
    verifiedWeightG: verifiedTotals._sum.verifiedWeightG ?? 0,
  };
}

export function findUserPointTransactionsTx(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<Array<{ amount: number; type: string; createdAt: Date }>> {
  return tx.pointTransaction.findMany({
    where: { userId },
    select: { amount: true, type: true, createdAt: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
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

export function findRedemptionsByUser(userId: string): Promise<RedemptionWithOfferRow[]> {
  return prisma.redemption.findMany({
    where: { userId },
    include: { offer: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: TRANSACTIONS_LIMIT,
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
