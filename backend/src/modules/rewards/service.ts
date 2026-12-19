import type { AuthUser } from '../../middleware/auth.ts';
import { getMethodology } from '../../shared/methodology.ts';
import { gToKg, whToKwh } from '../../shared/units.ts';
import {
  findPointTransactionsByUser,
  readCitizenSummarySnapshot,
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
  const snapshot = await readCitizenSummarySnapshot(user.id);

  return citizenSummaryOutSchema.parse({
    pointsBalance: snapshot.pointsBalance,
    verifiedKg: gToKg(snapshot.verifiedWeightG),
    co2eAvoidedKg: gToKg(snapshot.co2eAvoidedG),
    energyKwh: whToKwh(snapshot.energyWh),
    pendingCount: snapshot.pendingCount,
    methodology: getMethodology(),
  });
}

export async function listMyPointTransactions(user: AuthUser): Promise<PointTransactionOut[]> {
  const rows = await findPointTransactionsByUser(user.id);
  return rows.map(toPointTransactionOut);
}
