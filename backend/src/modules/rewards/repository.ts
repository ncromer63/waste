import { prisma } from '../../shared/db.ts';

export interface PointTransactionRow {
  id: string;
  depositId: string;
  amount: number;
  type: string;
  createdAt: Date;
}

export interface CitizenSummarySnapshot {
  verifiedWeightG: number;
  co2eAvoidedG: number;
  energyWh: number;
  pendingCount: number;
  pointsBalance: number;
}

const TRANSACTIONS_LIMIT = 200;

// Tek anlik goruntu icin uc ozet okumasi waste/repository ithal edilmeden tek $transaction dizisinde toplanir.
export async function readCitizenSummarySnapshot(userId: string): Promise<CitizenSummarySnapshot> {
  const [verifiedTotals, pendingCount, points] = await prisma.$transaction([
    prisma.deposit.aggregate({
      where: { userId, status: 'VERIFIED' },
      _sum: {
        verifiedWeightG: true,
        co2eAvoidedG: true,
        energyWh: true,
      },
    }),
    prisma.deposit.count({
      where: { userId, status: 'PENDING' },
    }),
    prisma.pointTransaction.aggregate({
      where: { userId },
      _sum: { amount: true },
    }),
  ]);

  return {
    verifiedWeightG: verifiedTotals._sum.verifiedWeightG ?? 0,
    co2eAvoidedG: verifiedTotals._sum.co2eAvoidedG ?? 0,
    energyWh: verifiedTotals._sum.energyWh ?? 0,
    pendingCount,
    pointsBalance: points._sum.amount ?? 0,
  };
}

/** Kullanicinin kendi puan islemlerini yeniden eskiye dondurur. */
export function findPointTransactionsByUser(userId: string): Promise<PointTransactionRow[]> {
  return prisma.pointTransaction.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: TRANSACTIONS_LIMIT,
    select: {
      id: true,
      depositId: true,
      amount: true,
      type: true,
      createdAt: true,
    },
  });
}
