import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db.ts';
import { AppError } from '../../shared/errors.ts';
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
  co2eAvoidedG: number;
  energyWh: number;
  isDemo: boolean;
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
  const user = await tx.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user || /^erased-.+@invalid$/.test(user.email)) {
    throw new AppError(409, 'ACCOUNT_ERASED', 'Silinmis hesap icin islem yapilamaz.');
  }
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

export async function insertLedgerEvent(
  tx: Prisma.TransactionClient,
  data: LedgerEventRow,
): Promise<LedgerEventRow> {
  try {
    return await tx.ledgerEvent.create({ data });
  } catch (error) {
    if (error instanceof Error && error.message.includes('LEDGER_DAY_SEALED')) {
      throw new AppError(409, 'LEDGER_DAY_SEALED', 'Muhurlenmis gune olay eklenemez.');
    }
    throw error;
  }
}

export function findLedgerEventsByDay(day: string, lastSeq?: number, client: Prisma.TransactionClient = prisma): Promise<LedgerEventRow[]> {
  return client.ledgerEvent.findMany({
    where: { day, ...(lastSeq === undefined ? {} : { seq: { lte: lastSeq } }) },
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
  return prisma.$queryRaw<Array<{ day: string }>>`
    SELECT DISTINCT e.day FROM "LedgerEvent" e
    WHERE e.day < ${beforeDay}
      AND NOT EXISTS (SELECT 1 FROM "DailyRoot" r WHERE r.day = e.day)
    ORDER BY e.day ASC
  `;
}

export function findDailyRootByDay(day: string, client: Prisma.TransactionClient = prisma): Promise<DailyRootRow | null> {
  return client.dailyRoot.findUnique({ where: { day } });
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

export function insertDailyRoot(data: Omit<DailyRootRow, 'publishedAt'> & { publishedAt: Date }, client: Prisma.TransactionClient = prisma): Promise<DailyRootRow> {
  return client.dailyRoot.create({ data });
}

export function findVerifiedDepositsInRange(
  startUtc: Date,
  endUtc: Date,
  client: Prisma.TransactionClient = prisma,
): Promise<
  Array<{
    verifiedWeightG: number | null;
    co2eAvoidedG: number | null;
    energyWh: number | null;
    isDemo: boolean;
  }>
> {
  return client.deposit.findMany({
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
  client: Prisma.TransactionClient = prisma,
): Promise<Array<{ userId: string; user: { isDemo: boolean } }>> {
  if (seqs.length === 0) return Promise.resolve([]);
  return client.pointTransaction.findMany({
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
  anonRef: string;
  now: Date;
}): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const source = await tx.user.findUniqueOrThrow({ where: { id: input.userId } });
    const tombstone = await tx.user.create({
      data: {
        id: randomUUID(), name: 'Silinmis kullanici', email: `erased-${randomUUID()}@invalid`,
        passwordHash: '!', role: 'CITIZEN', isDemo: source.isDemo,
      },
    });
    await tx.deposit.updateMany({
      where: { userId: input.userId, status: 'PENDING' },
      data: { status: 'REJECTED', rejectReason: 'Hesap silindi.' },
    });
    // reviewNote serbest metindir; kisisel veri icerebilecegi icin silmede temizlenir.
    await tx.deposit.updateMany({ where: { userId: input.userId }, data: { userId: tombstone.id, reviewNote: null } });
    // ANOMALY kaydi entityId olarak gercek userId tutar; tombstone kimligine tasinir.
    await tx.auditLog.updateMany({
      where: { action: 'ANOMALY', entityType: 'User', entityId: input.userId }, data: { entityId: tombstone.id },
    });
    await tx.redemption.updateMany({
      where: { userId: input.userId }, data: { userId: tombstone.id, ledgerSeq: null, subscriberHash: null, subscriberMask: null },
    });
    // SPEND anahtari eski userId'yi icerir; dolayli bagi da kaldir.
    const transactions = await tx.pointTransaction.findMany({
      where: { userId: input.userId }, select: { id: true },
    });
    for (const row of transactions) {
      await tx.pointTransaction.update({
        where: { id: row.id },
        data: { userId: tombstone.id, ledgerSeq: null, idempotencyKey: `erased:${randomUUID()}` },
      });
    }
    await tx.userKey.deleteMany({ where: { userId: input.userId } });
    await tx.membership.deleteMany({ where: { userId: input.userId } });
    await tx.user.update({
      where: { id: input.userId },
      data: {
        name: 'Silinmis kullanici',
        email: input.anonymizedEmail,
        passwordHash: '!',
        role: 'CITIZEN',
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

/** Tum transaction yeniden baslar; basarisiz denemenin yazilari geri alinir. */
export async function runLedgerTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  const MAX_RETRIES = 3;
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction(work, { isolationLevel: 'Serializable' });
    } catch (error) {
      const retryable = error instanceof Prisma.PrismaClientKnownRequestError &&
        (['P2002', 'P2034', 'P1008'].includes(error.code) ||
          (['P2010', 'P2028'].includes(error.code) && /SQLITE_BUSY|database is locked|write conflict/i.test(error.message))) ||
        error instanceof Prisma.PrismaClientUnknownRequestError && /SQLITE_BUSY|database is locked/i.test(error.message);
      if (!retryable) throw error;
      if (attempt === MAX_RETRIES) {
        throw new AppError(409, 'RETRY', 'Eszamanli islem cakismasi; lutfen yeniden deneyin.');
      }
      await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
    }
  }
}
