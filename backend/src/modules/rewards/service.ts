import { loadCoefficients } from '../../config/coefficients.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import { gToKg, whToKwh } from '../../shared/units.ts';
import { getUserDepositSummary } from '../waste/service.ts';
import {
  findPointTransactionsByUser,
  sumPointsByUser,
  type PointTransactionRow,
} from './repository.ts';
import {
  citizenSummaryOutSchema,
  methodologyOutSchema,
  pointTransactionOutSchema,
  type CitizenSummaryOut,
  type MethodologyOut,
  type PointTransactionOut,
} from './schemas.ts';

let cachedMethodology: MethodologyOut | null = null;

function getMethodology(): MethodologyOut {
  if (!cachedMethodology) {
    const coefficients = loadCoefficients();
    cachedMethodology = methodologyOutSchema.parse({
      coefficientVersion: coefficients.version,
      climateSource: coefficients.climate.source,
      note: coefficients.climate.note,
    });
  }
  return { ...cachedMethodology };
}

function toPointTransactionOut(row: PointTransactionRow): PointTransactionOut {
  return pointTransactionOutSchema.parse({
    id: row.id,
    depositId: row.depositId,
    amount: row.amount,
    type: row.type,
    createdAt: row.createdAt.toISOString(),
  });
}

/** Ozet hicbir hesap yapmaz; veritabanindaki VERIFIED alanlari ve puan defterini toplar. */
export async function getCitizenSummary(user: AuthUser): Promise<CitizenSummaryOut> {
  const [depositSummary, pointsBalance] = await Promise.all([
    getUserDepositSummary(user.id),
    sumPointsByUser(user.id),
  ]);

  return citizenSummaryOutSchema.parse({
    pointsBalance,
    verifiedKg: gToKg(depositSummary.verifiedWeightG),
    co2eAvoidedKg: gToKg(depositSummary.co2eAvoidedG),
    energyKwh: whToKwh(depositSummary.energyWh),
    pendingCount: depositSummary.pendingCount,
    methodology: getMethodology(),
  });
}

export async function listMyPointTransactions(user: AuthUser): Promise<PointTransactionOut[]> {
  const rows = await findPointTransactionsByUser(user.id);
  return rows.map(toPointTransactionOut);
}
