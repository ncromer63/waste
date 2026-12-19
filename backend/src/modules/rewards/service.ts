import type { AuthUser } from '../../middleware/auth.ts';
import { getMethodology } from '../../shared/methodology.ts';
import { gToKg, whToKwh } from '../../shared/units.ts';
import { getUserDepositSummary } from '../waste/service.ts';
import {
  findPointTransactionsByUser,
  sumPointsByUser,
  type PointTransactionRow,
} from './repository.ts';
import {
  citizenSummaryOutSchema,
  pointTransactionOutSchema,
  type CitizenSummaryOut,
  type PointTransactionOut,
} from './schemas.ts';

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
