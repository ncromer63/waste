import { Prisma } from '@prisma/client';
import { AppError, Errors } from '../../shared/errors.ts';
import { prisma } from '../../shared/db.ts';
import { gToKg, kgToG, kwhToWh, m3ToL, whToKwh } from '../../shared/units.ts';
import { loadCoefficients } from '../../config/coefficients.ts';
import { EngineError, estimateDeposit } from '../../engine/index.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import { appendEvent } from '../ledger/service.ts';
import {
  findActiveCollectionPointById,
  findActiveCollectionPoints,
  findActiveWasteTypeById,
  findActiveWasteTypes,
  findDepositById,
  findDepositsByUser,
  insertDeposit,
  countPendingDeposits,
  findOperatorDeposits,
  findOperatorDepositById,
  updatePendingDeposit,
  insertDepositDecisionAudit,
  updateDepositEstimate,
  insertDepositEarn,
  type DepositDecision,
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
  type DepositStatus,
  type VerifyIn,
  type RejectIn,
  type WasteTypeOut,
} from './schemas.ts';
import { parseOutput } from '../../shared/output.ts';

// Modul yuklenirken dogrulanir; gecersiz katsayilarla sunucu baslamaz.
const coefficients = loadCoefficients();

function toCollectionPointOut(r: CollectionPointRow): CollectionPointOut {
  return parseOutput(collectionPointOutSchema, {
    id: r.id,
    name: r.name,
    capacityKg: r.capacityKg,
    ...(r.address ? { address: r.address } : {}),
  });
}

export async function listWasteTypes(): Promise<WasteTypeOut[]> {
  const rows = await findActiveWasteTypes();
  return rows.map((r) => parseOutput(wasteTypeOutSchema, r));
}

export async function listCollectionPoints(): Promise<CollectionPointOut[]> {
  const rows = await findActiveCollectionPoints();
  return rows.map(toCollectionPointOut);
}

const gramToKgOrNull = (g: number | null): number | null => (g === null ? null : gToKg(g));

function toDepositOut(r: DepositRow): DepositOut {
  return parseOutput(depositOutSchema, {
    id: r.id,
    wasteType: parseOutput(wasteTypeOutSchema, r.wasteType),
    collectionPoint: toCollectionPointOut(r.point),
    declaredWeightKg: gToKg(r.declaredWeightG),
    verifiedWeightKg: gramToKgOrNull(r.verifiedWeightG),
    quality: r.quality,
    weightSource: r.weightSource,
    status: r.status,
    rejectReason: r.rejectReason,
    points: r.points,
    co2eAvoidedKg: gramToKgOrNull(r.co2eAvoidedG),
    energyKwh: r.energyWh === null ? null : whToKwh(r.energyWh),
    coefficientVersion: r.coefficientVersion,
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

export const MAX_PENDING_DEPOSITS = 20;

export async function createDeposit(
  user: AuthUser,
  input: DepositIn,
  maxPendingDeposits = MAX_PENDING_DEPOSITS,
): Promise<DepositOut> {
  await assertActiveRefs(input);
  const row = await prisma.$transaction(async (tx) => {
    if ((await countPendingDeposits(tx, user.id)) >= maxPendingDeposits) {
      throw new AppError(429, 'RATE_LIMITED', 'Cok fazla bekleyen teslim. Gorevli onayini bekleyin.');
    }
    return insertDeposit(tx, {
      userId: user.id,
      wasteTypeId: input.wasteTypeId,
      pointId: input.collectionPointId,
      declaredWeightG: kgToG(input.declaredWeightKg),
    });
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

function throwIfAlreadyDecided(status: string): void {
  if (status === 'VERIFIED') throw Errors.alreadyVerified();
  if (status === 'REJECTED') throw Errors.alreadyRejected();
}

async function decideDeposit(user: AuthUser, id: string, decision: DepositDecision): Promise<DepositOut> {
  const operatorId = operatorIdFor(user);
  try {
    return await prisma.$transaction(async (tx) => {
      // Ilk sorgu kosullu yazmadir: iki istek ayni PENDING kaydi degistiremez.
      const { count } = await updatePendingDeposit(tx, id, operatorId, user.id, decision);
      let row = await findOperatorDepositById(tx, id, operatorId);
      if (!row) throw Errors.notFound('Teslim');
      if (count === 0) {
        throwIfAlreadyDecided(row.status);
        throw Errors.notFound('Teslim');
      }
      if (decision.status === 'VERIFIED') {
        // DB'ye yazilan gram yuvarlamasiyla ayni agirlik verilir; yeniden hesaplama tutarli kalir.
        const savedWeightKg = gToKg(kgToG(decision.verifiedWeightKg));
        let estimate;
        try {
          estimate = estimateDeposit(coefficients, row.wasteType.code, savedWeightKg, decision.quality);
        } catch (error) {
          if (error instanceof EngineError) throw new AppError(422, error.code, error.message);
          throw error;
        }
        row = await updateDepositEstimate(tx, id, {
          points: estimate.points,
          co2eAvoidedG: kgToG(estimate.co2eAvoidedKg),
          methaneL: m3ToL(estimate.methaneM3),
          energyWh: kwhToWh(estimate.energyKwh),
          coefficientVersion: estimate.coefficientVersion,
        });
        const verifiedAt = row.verifiedAt ?? new Date();
        const ledgerEvent = await appendEvent(tx, {
          userId: row.userId,
          type: 'EARN',
          points: estimate.points,
          grams: kgToG(decision.verifiedWeightKg),
          coefficientVersion: estimate.coefficientVersion,
          occurredAt: verifiedAt,
        });
        await insertDepositEarn(tx, id, row.userId, estimate.points, ledgerEvent.seq);
      }
      await insertDepositDecisionAudit(tx, user.id, id, decision.status);
      return toDepositOut(row);
    });
  } catch (error) {
    // Eszamanli cakismada (unique veya yazma kilidi) kaydin son durumuna gore 409 don.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === 'P2002' || error.code === 'P2034')
    ) {
      const current = await findOperatorDepositById(prisma, id, operatorId);
      if (current) throwIfAlreadyDecided(current.status);
    }
    throw error;
  }
}

export function verifyDeposit(user: AuthUser, id: string, input: VerifyIn): Promise<DepositOut> {
  return decideDeposit(user, id, {
    status: 'VERIFIED',
    verifiedWeightKg: input.verifiedWeightKg,
    quality: input.quality,
    weightSource: input.weightSource,
  });
}

export function rejectDeposit(user: AuthUser, id: string, input: RejectIn): Promise<DepositOut> {
  return decideDeposit(user, id, { status: 'REJECTED', rejectReason: input.reason });
}
