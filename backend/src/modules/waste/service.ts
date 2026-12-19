import { AppError, Errors } from '../../shared/errors.ts';
import { prisma } from '../../shared/db.ts';
import { gToKg, kgToG } from '../../shared/units.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import {
  findActiveCollectionPointById,
  findActiveCollectionPoints,
  findActiveWasteTypeById,
  findActiveWasteTypes,
  findDepositById,
  findDepositsByUser,
  insertDeposit,
  findOperatorDeposits,
  findOperatorDepositById,
  updatePendingDeposit,
  insertDepositDecisionAudit,
  summarizeUserDeposits,
  type DepositDecision,
  type CollectionPointRow,
  type DepositRow,
  type UserDepositSummaryTotals,
} from './repository.ts';
import {
  collectionPointOutSchema,
  depositOutSchema,
  wasteTypeOutSchema,
  type CollectionPointOut,
  type DepositIn,
  type DepositOut,
  type DepositStatus,
  type VerifyIn,
  type RejectIn,
  type WasteTypeOut,
} from './schemas.ts';

function toCollectionPointOut(r: CollectionPointRow): CollectionPointOut {
  return collectionPointOutSchema.parse({
    id: r.id,
    name: r.name,
    capacityKg: r.capacityKg,
    ...(r.address ? { address: r.address } : {}),
  });
}

export async function listWasteTypes(): Promise<WasteTypeOut[]> {
  const rows = await findActiveWasteTypes();
  return rows.map((r) => wasteTypeOutSchema.parse(r));
}

export async function listCollectionPoints(): Promise<CollectionPointOut[]> {
  const rows = await findActiveCollectionPoints();
  return rows.map(toCollectionPointOut);
}

const gramToKgOrNull = (g: number | null): number | null => (g === null ? null : gToKg(g));

/** Puan/co2e/enerji V1'de hep null: hesap V2'de engine ile yapilir. */
function toDepositOut(r: DepositRow): DepositOut {
  return depositOutSchema.parse({
    id: r.id,
    wasteType: wasteTypeOutSchema.parse(r.wasteType),
    collectionPoint: toCollectionPointOut(r.point),
    declaredWeightKg: gToKg(r.declaredWeightG),
    verifiedWeightKg: gramToKgOrNull(r.verifiedWeightG),
    quality: r.quality,
    weightSource: r.weightSource,
    status: r.status,
    rejectReason: r.rejectReason,
    points: null,
    co2eAvoidedKg: null,
    energyKwh: null,
    coefficientVersion: null,
    isDemo: r.isDemo,
    createdAt: r.createdAt.toISOString(),
    verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
  });
}

const invalidRef = (what: string): AppError =>
  new AppError(422, 'VALIDATION_ERROR', `${what} gecersiz veya aktif degil.`);

async function assertActiveRefs(input: DepositIn): Promise<void> {
  if (!(await findActiveWasteTypeById(input.wasteTypeId))) throw invalidRef('Atik turu');
  if (!(await findActiveCollectionPointById(input.collectionPointId))) throw invalidRef('Toplama noktasi');
}

export async function createDeposit(user: AuthUser, input: DepositIn): Promise<DepositOut> {
  await assertActiveRefs(input);
  const row = await insertDeposit({
    userId: user.id,
    wasteTypeId: input.wasteTypeId,
    pointId: input.collectionPointId,
    declaredWeightG: kgToG(input.declaredWeightKg),
  });
  return toDepositOut(row);
}

export async function listMyDeposits(user: AuthUser, limit: number): Promise<DepositOut[]> {
  const rows = await findDepositsByUser(user.id, limit);
  return rows.map(toDepositOut);
}

/** Sahibi, noktasinin OPERATOR'u ve ADMIN gorur; digerleri icin 404 (varlik sizdirilmaz). */
export async function getDepositFor(user: AuthUser, id: string): Promise<DepositOut> {
  const row = await findDepositById(id, user);
  if (!row) throw Errors.notFound('Teslim');
  return toDepositOut(row);
}

function operatorIdFor(user: AuthUser): string | undefined {
  if (user.role === 'ADMIN') return undefined;
  if (user.role === 'OPERATOR') return user.id;
  throw Errors.forbidden();
}

export async function listOperatorDeposits(
  user: AuthUser,
  status: DepositStatus | undefined,
): Promise<DepositOut[]> {
  return (await findOperatorDeposits(operatorIdFor(user), status)).map(toDepositOut);
}

async function decideDeposit(user: AuthUser, id: string, decision: DepositDecision): Promise<DepositOut> {
  const operatorId = operatorIdFor(user);
  return prisma.$transaction(async (tx) => {
    // Ilk sorgu kosullu yazmadir: iki istek ayni PENDING kaydi degistiremez.
    const { count } = await updatePendingDeposit(tx, id, operatorId, user.id, decision);
    const row = await findOperatorDepositById(tx, id, operatorId);
    if (!row) throw Errors.notFound('Teslim');
    if (count === 0) {
      if (row.status === 'VERIFIED') throw Errors.alreadyVerified();
      if (row.status === 'REJECTED') throw Errors.alreadyRejected();
      throw Errors.notFound('Teslim');
    }
    await insertDepositDecisionAudit(tx, user.id, id, decision.status);
    return toDepositOut(row);
  });
}

export function verifyDeposit(user: AuthUser, id: string, input: VerifyIn): Promise<DepositOut> {
  return decideDeposit(user, id, {
    status: 'VERIFIED',
    verifiedWeightG: kgToG(input.verifiedWeightKg),
    quality: input.quality,
    weightSource: input.weightSource,
  });
}

export function rejectDeposit(user: AuthUser, id: string, input: RejectIn): Promise<DepositOut> {
  return decideDeposit(user, id, { status: 'REJECTED', rejectReason: input.reason });
}

export type { UserDepositSummaryTotals };

/** Baska modullerin Deposit tablosuna dogrudan erismeden kullanici ozetini okumasi icindir. */
export function getUserDepositSummary(userId: string): Promise<UserDepositSummaryTotals> {
  return summarizeUserDeposits(userId);
}
