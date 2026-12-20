import { AppError, Errors } from '../../shared/errors.ts';
import { prisma } from '../../shared/db.ts';
import { gToKg, kgToG, kwhToWh, m3ToL, whToKwh } from '../../shared/units.ts';
import { loadCoefficients } from '../../config/coefficients.ts';
import {
  allocatePointedKg,
  EngineError,
  estimateDeposit,
  isRepeatVerifyAnomaly,
  isReviewNoteMissing,
} from '../../engine/index.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import type { Prisma } from '@prisma/client';
import { runLedgerTransaction } from '../ledger/repository.ts';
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
  insertAuditEntry,
  countVerifiedByOperatorSince,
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
import { toKeysetPage, type KeysetCursor, type KeysetPage } from '../../shared/pagination.ts';
import { assertDailyDepositRoom, currentPeriods, readUsedKg } from './limits.ts';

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
    pointedKg: gramToKgOrNull(r.pointedWeightG),
    capped: r.pointedWeightG !== null && r.verifiedWeightG !== null && r.pointedWeightG < r.verifiedWeightG,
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
  maxDepositsPerDay?: number,
  now: Date = new Date(),
): Promise<DepositOut> {
  await assertActiveRefs(input);
  // Gunluk sayim + ekleme Serializable: eszamanli istekler gunluk siniri asamaz.
  const row = await runLedgerTransaction(async (tx) => {
    await assertDailyDepositRoom(tx, user.id, maxDepositsPerDay, now);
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

export async function listMyDeposits(
  user: AuthUser,
  limit: number,
  cursor?: KeysetCursor,
): Promise<KeysetPage<DepositOut>> {
  const page = toKeysetPage(await findDepositsByUser(user.id, limit + 1, cursor), limit);
  return { items: page.rows.map(toDepositOut), nextCursor: page.nextCursor };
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
  limit: number,
  cursor?: KeysetCursor,
): Promise<KeysetPage<DepositOut>> {
  const rows = await findOperatorDeposits(operatorIdFor(user), status, limit + 1, cursor);
  const page = toKeysetPage(rows, limit);
  return { items: page.rows.map(toDepositOut), nextCursor: page.nextCursor };
}

function throwIfAlreadyDecided(status: string): void {
  if (status === 'VERIFIED') throw Errors.alreadyVerified();
  if (status === 'REJECTED') throw Errors.alreadyRejected();
}

type VerifiedDecision = Extract<DepositDecision, { status: 'VERIFIED' }>;
type Tx = Prisma.TransactionClient;

function estimateWithLimits(
  codeOfType: string,
  savedWeightKg: number,
  decision: VerifiedDecision,
  pointedKg: number,
) {
  try {
    return estimateDeposit(coefficients, codeOfType, savedWeightKg, decision.quality, pointedKg);
  } catch (error) {
    if (error instanceof EngineError) throw new AppError(422, error.code, error.message);
    throw error;
  }
}

/** Anomali kayitlari: engelleme yok, yalniz AuditLog (kisisel veri yok). */
async function recordVerifyAudits(
  tx: Tx,
  actorId: string,
  row: DepositRow,
  hasReviewNote: boolean,
  now: Date,
): Promise<void> {
  if (hasReviewNote) {
    await insertAuditEntry(tx, { actorId, action: 'DEPOSIT_REVIEW_NOTE', entityType: 'Deposit', entityId: row.id });
  }
  const sameDay = await countVerifiedByOperatorSince(tx, row.userId, actorId, currentPeriods(now).day);
  if (isRepeatVerifyAnomaly(sameDay, coefficients.limits)) {
    await insertAuditEntry(tx, { actorId, action: 'ANOMALY', entityType: 'User', entityId: row.userId });
  }
}

async function applyVerification(
  tx: Tx,
  actor: AuthUser,
  row: DepositRow,
  decision: VerifiedDecision,
  now: Date,
): Promise<DepositRow> {
  // DB'ye yazilan gram yuvarlamasiyla ayni agirlik verilir; yeniden hesaplama tutarli kalir.
  const savedWeightKg = gToKg(kgToG(decision.verifiedWeightKg));
  const used = await readUsedKg(tx, row.userId, currentPeriods(now));
  const { pointedKg } = allocatePointedKg(savedWeightKg, used, coefficients.limits.perUser);
  const estimate = estimateWithLimits(row.wasteType.code, savedWeightKg, decision, pointedKg);
  const updated = await updateDepositEstimate(tx, row.id, {
    points: estimate.points,
    pointedWeightG: kgToG(estimate.pointedKg),
    co2eAvoidedG: kgToG(estimate.co2eAvoidedKg),
    methaneL: m3ToL(estimate.methaneM3),
    energyWh: kwhToWh(estimate.energyKwh),
    coefficientVersion: estimate.coefficientVersion,
  });
  const ledgerEvent = await appendEvent(tx, {
    userId: updated.userId,
    type: 'EARN',
    co2eAvoidedG: updated.co2eAvoidedG ?? 0,
    energyWh: updated.energyWh ?? 0,
    isDemo: updated.isDemo,
    points: estimate.points,
    grams: kgToG(decision.verifiedWeightKg),
    coefficientVersion: estimate.coefficientVersion,
  });
  await insertDepositEarn(tx, row.id, updated.userId, estimate.points, ledgerEvent.seq);
  await recordVerifyAudits(tx, actor.id, updated, decision.reviewNote !== undefined, now);
  return updated;
}

function assertReviewNote(decision: VerifiedDecision): void {
  if (isReviewNoteMissing(decision.verifiedWeightKg, decision.reviewNote, coefficients.limits)) {
    throw new AppError(
      422,
      'REVIEW_NOTE_REQUIRED',
      `${coefficients.limits.singleDepositReviewKg} kg ustu teslimde en az ${coefficients.limits.reviewNoteMinChars} karakterlik inceleme notu gerekir.`,
    );
  }
}

async function decideDeposit(
  user: AuthUser,
  id: string,
  decision: DepositDecision,
  now: Date,
): Promise<DepositOut> {
  const operatorId = operatorIdFor(user);
  return runLedgerTransaction(async (tx) => {
    // Ilk sorgu kosullu yazmadir: iki istek ayni PENDING kaydi degistiremez.
    const { count } = await updatePendingDeposit(tx, id, operatorId, user.id, decision);
    let row = await findOperatorDepositById(tx, id, operatorId);
    if (!row) throw Errors.notFound('Teslim');
    if (count === 0) {
      throwIfAlreadyDecided(row.status);
      throw Errors.notFound('Teslim');
    }
    if (decision.status === 'VERIFIED') {
      // 409/404 once; not eksikligi transaction'i geri alir (teslim PENDING kalir).
      assertReviewNote(decision);
      row = await applyVerification(tx, user, row, decision, now);
    }
    await insertDepositDecisionAudit(tx, user.id, id, decision.status);
    return toDepositOut(row);
  });
}

export function verifyDeposit(user: AuthUser, id: string, input: VerifyIn, now: Date = new Date()): Promise<DepositOut> {
  return decideDeposit(user, id, {
    status: 'VERIFIED',
    verifiedWeightKg: input.verifiedWeightKg,
    quality: input.quality,
    weightSource: input.weightSource,
    ...(input.reviewNote ? { reviewNote: input.reviewNote } : {}),
  }, now);
}

export function rejectDeposit(user: AuthUser, id: string, input: RejectIn, now: Date = new Date()): Promise<DepositOut> {
  return decideDeposit(user, id, { status: 'REJECTED', rejectReason: input.reason }, now);
}
