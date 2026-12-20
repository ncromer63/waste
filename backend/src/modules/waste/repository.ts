import { prisma } from '../../shared/db.ts';
import { keysetAfter, type KeysetCursor } from '../../shared/pagination.ts';
import type { Prisma } from '@prisma/client';
import type { Role } from '../../middleware/auth.ts';
import type { DepositStatus, VerifyIn } from './schemas.ts';
import { kgToG } from '../../shared/units.ts';

export interface WasteTypeRow {
  id: string;
  code: string;
  name: string;
  pointFactor: number;
}

export interface CollectionPointRow {
  id: string;
  name: string;
  address: string | null;
  capacityKg: number;
}

export function findActiveWasteTypes(): Promise<WasteTypeRow[]> {
  return prisma.wasteType.findMany({
    where: { active: true },
    select: { id: true, code: true, name: true, pointFactor: true },
    orderBy: { code: 'asc' },
  });
}

export function findActiveCollectionPoints(): Promise<CollectionPointRow[]> {
  return prisma.collectionPoint.findMany({
    where: { active: true },
    select: { id: true, name: true, address: true, capacityKg: true },
    orderBy: { name: 'asc' },
  });
}

export interface DepositRow {
  id: string;
  userId: string;
  declaredWeightG: number;
  verifiedWeightG: number | null;
  pointedWeightG: number | null;
  quality: string | null;
  weightSource: string | null;
  status: string;
  rejectReason: string | null;
  points: number | null;
  co2eAvoidedG: number | null;
  energyWh: number | null;
  coefficientVersion: string | null;
  isDemo: boolean;
  createdAt: Date;
  verifiedAt: Date | null;
  wasteType: WasteTypeRow;
  point: CollectionPointRow;
}

const depositInclude = {
  wasteType: { select: { id: true, code: true, name: true, pointFactor: true } },
  point: { select: { id: true, name: true, address: true, capacityKg: true } },
} as const;

export function findActiveWasteTypeById(id: string): Promise<{ id: string } | null> {
  return prisma.wasteType.findFirst({ where: { id, active: true }, select: { id: true } });
}

export function findActiveCollectionPointById(id: string): Promise<{ id: string } | null> {
  return prisma.collectionPoint.findFirst({ where: { id, active: true }, select: { id: true } });
}

export function countPendingDeposits(tx: Prisma.TransactionClient, userId: string): Promise<number> {
  return tx.deposit.count({ where: { userId, status: 'PENDING' } });
}

/** Gunluk teslim siniri: bekleyen ve dogrulanan teslimler (reddedilenler sayilmaz). */
export function countDepositsSince(
  tx: Prisma.TransactionClient,
  userId: string,
  since: Date,
): Promise<number> {
  return tx.deposit.count({
    where: { userId, status: { in: ['PENDING', 'VERIFIED'] }, createdAt: { gte: since } },
  });
}

/** Donem kullanimi: dogrulama aninda puana esas alinan gramlar. */
export async function findPointedSince(
  db: Prisma.TransactionClient,
  userId: string,
  since: Date,
): Promise<{ at: Date; pointedWeightG: number }[]> {
  const rows = await db.deposit.findMany({
    where: { userId, status: 'VERIFIED', verifiedAt: { gte: since }, pointedWeightG: { not: null } },
    select: { verifiedAt: true, pointedWeightG: true },
  });
  return rows.flatMap((r) =>
    r.verifiedAt && r.pointedWeightG !== null ? [{ at: r.verifiedAt, pointedWeightG: r.pointedWeightG }] : [],
  );
}

/** Ayni gorevlinin ayni kullanicinin teslimlerini bugun kac kez dogruladigi. */
export function countVerifiedByOperatorSince(
  tx: Prisma.TransactionClient,
  userId: string,
  operatorId: string,
  since: Date,
): Promise<number> {
  return tx.deposit.count({
    where: { userId, verifiedById: operatorId, status: 'VERIFIED', verifiedAt: { gte: since } },
  });
}

export function insertDeposit(
  tx: Prisma.TransactionClient,
  data: {
    userId: string;
    wasteTypeId: string;
    pointId: string;
    declaredWeightG: number;
  },
): Promise<DepositRow> {
  return tx.deposit.create({ data: { ...data, status: 'PENDING' }, include: depositInclude });
}

export function findDepositsByUser(userId: string, take: number, cursor?: KeysetCursor): Promise<DepositRow[]> {
  return prisma.deposit.findMany({
    where: { userId, ...keysetAfter(cursor) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take,
    include: depositInclude,
  });
}

/** undefined kapsam ADMIN icindir; OPERATOR her sorguda noktasiyla sinirlanir. */
function operatorScope(operatorId: string | undefined): Prisma.DepositWhereInput {
  return operatorId === undefined ? {} : { point: { operatorId } };
}

export function findDepositById(
  id: string,
  viewer: { id: string; role: Role },
): Promise<DepositRow | null> {
  const scope: Prisma.DepositWhereInput =
    viewer.role === 'ADMIN'
      ? operatorScope(undefined)
      : viewer.role === 'OPERATOR'
        ? { OR: [{ userId: viewer.id }, operatorScope(viewer.id)] }
        : { userId: viewer.id };
  return prisma.deposit.findFirst({ where: { id, ...scope }, include: depositInclude });
}

export function findOperatorDeposits(
  operatorId: string | undefined,
  status: DepositStatus | undefined,
  take: number,
  cursor?: KeysetCursor,
): Promise<DepositRow[]> {
  return prisma.deposit.findMany({
    where: { AND: [operatorScope(operatorId), status ? { status } : {}, keysetAfter(cursor)] },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take,
    include: depositInclude,
  });
}

export type DepositDecision =
  | {
      status: 'VERIFIED';
      verifiedWeightKg: number;
      quality: VerifyIn['quality'];
      weightSource: VerifyIn['weightSource'];
      reviewNote?: string;
    }
  | { status: 'REJECTED'; rejectReason: string };

export function updatePendingDeposit(
  tx: Prisma.TransactionClient,
  id: string,
  operatorId: string | undefined,
  actorId: string,
  decision: DepositDecision,
) {
  return tx.deposit.updateMany({
    where: { id, status: 'PENDING', ...operatorScope(operatorId) },
    data: {
      ...(decision.status === 'VERIFIED'
        ? {
            status: decision.status,
            verifiedWeightG: kgToG(decision.verifiedWeightKg),
            quality: decision.quality,
            weightSource: decision.weightSource,
            reviewNote: decision.reviewNote ?? null,
          }
        : decision),
      verifiedById: actorId,
      verifiedAt: new Date(),
      points: decision.status === 'REJECTED' ? 0 : null,
      pointedWeightG: null,
      co2eAvoidedG: null,
      methaneL: null,
      energyWh: null,
      coefficientVersion: null,
    },
  });
}

export function updateDepositEstimate(
  tx: Prisma.TransactionClient,
  id: string,
  data: {
    points: number;
    pointedWeightG: number;
    co2eAvoidedG: number;
    methaneL: number;
    energyWh: number;
    coefficientVersion: string;
  },
): Promise<DepositRow> {
  return tx.deposit.update({ where: { id }, data, include: depositInclude });
}

export function insertDepositEarn(
  tx: Prisma.TransactionClient,
  depositId: string,
  userId: string,
  amount: number,
  ledgerSeq: number,
) {
  return tx.pointTransaction.create({
    data: {
      depositId,
      userId,
      amount,
      type: 'EARN',
      idempotencyKey: `deposit:${depositId}:earn`,
      ledgerSeq,
    },
  });
}

export function findOperatorDepositById(
  tx: Prisma.TransactionClient,
  id: string,
  operatorId: string | undefined,
): Promise<DepositRow | null> {
  return tx.deposit.findFirst({
    where: { id, ...operatorScope(operatorId) },
    include: depositInclude,
  });
}

export function insertDepositDecisionAudit(
  tx: Prisma.TransactionClient,
  actorId: string,
  entityId: string,
  status: DepositDecision['status'],
) {
  return tx.auditLog.create({
    data: { actorId, entityId, entityType: 'Deposit', action: `DEPOSIT_${status}` },
  });
}

/** Kisisel veri yok: yalniz eylem kodu ve kayit kimligi. */
export function insertAuditEntry(
  tx: Prisma.TransactionClient,
  entry: { actorId: string; action: string; entityType: string; entityId: string },
) {
  return tx.auditLog.create({ data: entry });
}
