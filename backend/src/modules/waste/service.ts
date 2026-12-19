import { AppError, Errors } from '../../shared/errors.ts';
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
  type CollectionPointRow,
  type DepositRow,
} from './repository.ts';
import {
  collectionPointOutSchema,
  depositOutSchema,
  wasteTypeOutSchema,
  type CollectionPointOut,
  type DepositIn,
  type DepositOut,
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

/** Sahibi, OPERATOR ve ADMIN gorur; digerleri icin 404 (varlik sizdirilmaz). */
export async function getDepositFor(user: AuthUser, id: string): Promise<DepositOut> {
  const row = await findDepositById(id);
  const allowed = row !== null && (row.userId === user.id || user.role !== 'CITIZEN');
  if (!row || !allowed) throw Errors.notFound('Teslim');
  return toDepositOut(row);
}
