import type { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db.ts';
import { generateUserKey } from './crypto.ts';

export interface LedgerEventRow {
  seq: number;
  eventId: string;
  type: string;
  commitment: string;
  prevHash: string;
  hash: string;
  day: string;
  canonical: string;
  createdAt: Date;
}

export interface DailyRootRow {
  day: string;
  root: string;
  eventCount: number;
  participantCount: number;
  verifiedKg: number;
  co2eAvoidedKg: number;
  energyKwh: number;
  pointsEarned: number;
  pointsRedeemed: number;
  lastSeq: number;
  lastHash: string;
  includesDemoData: boolean;
  coefficientVersion: string;
  publishedAt: Date;
}

export async function findOrCreateUserKey(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<Uint8Array> {
  const existing = await tx.userKey.findUnique({
    where: { userId },
    select: { key: true },
  });
  if (existing) {
    return existing.key;
  }
  const created = await tx.userKey.create({
    data: { userId, key: generateUserKey() },
    select: { key: true },
  });
  return created.key;
}

export function findLastLedgerEvent(
  tx: Prisma.TransactionClient,
): Promise<{ seq: number; hash: string } | null> {
  return tx.ledgerEvent.findFirst({
    orderBy: { seq: 'desc' },
    select: { seq: true, hash: true },
  });
}

export function insertLedgerEvent(
  tx: Prisma.TransactionClient,
  data: {
    seq: number;
    eventId: string;
    type: string;
    commitment: string;
    prevHash: string;
    hash: string;
    day: string;
    canonical: string;
    createdAt: Date;
  },
): Promise<LedgerEventRow> {
  return tx.ledgerEvent.create({ data });
}

export function findLedgerEventsByDay(day: string): Promise<LedgerEventRow[]> {
  return prisma.ledgerEvent.findMany({
    where: { day },
    orderBy: { seq: 'asc' },
  });
}

export function findLedgerEventByEventId(eventId: string): Promise<LedgerEventRow | null> {
  return prisma.ledgerEvent.findUnique({ where: { eventId } });
}

export function findLedgerEventsBySeqs(seqs: readonly number[]): Promise<LedgerEventRow[]> {
  if (seqs.length === 0) return Promise.resolve([]);
  return prisma.ledgerEvent.findMany({
    where: { seq: { in: [...seqs] } },
  });
}

export function findLedgerSeqsByDays(days: readonly string[]): Promise<Array<{ seq: number }>> {
  if (days.length === 0) return Promise.resolve([]);
  return prisma.ledgerEvent.findMany({
    where: { day: { in: [...days] } },
    select: { seq: true },
  });
}

export function findDistinctPastLedgerDays(beforeDay: string): Promise<Array<{ day: string }>> {
  return prisma.ledgerEvent.findMany({
    where: { day: { lt: beforeDay } },
    distinct: ['day'],
    select: { day: true },
    orderBy: { day: 'asc' },
  });
}

export function findDailyRootByDay(day: string): Promise<DailyRootRow | null> {
  return prisma.dailyRoot.findUnique({ where: { day } });
}

export function findAllDailyRootDays(): Promise<Array<{ day: string }>> {
  return prisma.dailyRoot.findMany({ select: { day: true } });
}

export function findDailyRootsDesc(limit: number): Promise<DailyRootRow[]> {
  return prisma.dailyRoot.findMany({
    orderBy: { day: 'desc' },
    take: limit,
  });
}

export function findAllDailyRootsAsc(): Promise<DailyRootRow[]> {
  return prisma.dailyRoot.findMany({
    orderBy: { day: 'asc' },
  });
}

export function findDailyRootsByDays(days: readonly string[]): Promise<Array<{ day: string }>> {
  if (days.length === 0) return Promise.resolve([]);
  return prisma.dailyRoot.findMany({
    where: { day: { in: [...days] } },
    select: { day: true },
  });
}

export function insertDailyRoot(data: Omit<DailyRootRow, 'publishedAt'> & { publishedAt: Date }): Promise<DailyRootRow> {
  return prisma.dailyRoot.create({ data });
}

export function findVerifiedDepositsInRange(
  startUtc: Date,
  endUtc: Date,
): Promise<
  Array<{
    verifiedWeightG: number | null;
    co2eAvoidedG: number | null;
    energyWh: number | null;
    isDemo: boolean;
  }>
> {
  return prisma.deposit.findMany({
    where: {
      status: 'VERIFIED',
      verifiedAt: { gte: startUtc, lt: endUtc },
    },
    select: {
      verifiedWeightG: true,
      co2eAvoidedG: true,
      energyWh: true,
      isDemo: true,
    },
  });
}

export function findPointTransactionsByLedgerSeqs(
  seqs: readonly number[],
): Promise<Array<{ userId: string; user: { isDemo: boolean } }>> {
  if (seqs.length === 0) return Promise.resolve([]);
  return prisma.pointTransaction.findMany({
    where: { ledgerSeq: { in: [...seqs] } },
    select: { userId: true, user: { select: { isDemo: true } } },
  });
}

export function findUserReceiptTransactions(
  userId: string,
  cursorSeq: number | undefined,
  take: number,
): Promise<Array<{ ledgerSeq: number | null; amount: number }>> {
  return prisma.pointTransaction.findMany({
    where: {
      userId,
      ledgerSeq: cursorSeq !== undefined ? { not: null, lt: cursorSeq } : { not: null },
    },
    orderBy: { ledgerSeq: 'desc' },
    take,
    select: { ledgerSeq: true, amount: true },
  });
}

export function findOwnedTransactionByLedgerSeq(
  userId: string,
  ledgerSeq: number,
): Promise<{ id: string } | null> {
  return prisma.pointTransaction.findFirst({
    where: { userId, ledgerSeq },
    select: { id: true },
  });
}

export async function eraseUserAccount(input: {
  userId: string;
  anonymizedEmail: string;
  randomPasswordHash: string;
  anonRef: string;
  now: Date;
}): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.userKey.deleteMany({ where: { userId: input.userId } });
    await tx.pointTransaction.updateMany({
      where: { userId: input.userId, ledgerSeq: { not: null } },
      data: { ledgerSeq: null },
    });
    await tx.membership.deleteMany({ where: { userId: input.userId } });
    await tx.user.update({
      where: { id: input.userId },
      data: {
        name: 'Silinmis kullanici',
        email: input.anonymizedEmail,
        passwordHash: input.randomPasswordHash,
      },
    });
    await tx.session.updateMany({
      where: { userId: input.userId, revokedAt: null },
      data: { revokedAt: input.now },
    });
    await tx.auditLog.create({
      data: {
        actorId: null,
        action: 'ERASE',
        entityType: 'User',
        entityId: input.anonRef,
      },
    });
  });
}
