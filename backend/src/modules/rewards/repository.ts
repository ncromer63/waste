import { prisma } from '../../shared/db.ts';

export interface PointTransactionRow {
  id: string;
  depositId: string;
  amount: number;
  type: string;
  createdAt: Date;
}

const TRANSACTIONS_LIMIT = 200;

/** Kullanicinin EARN + REVERSAL isaretli puan islemlerinin toplamini dondurur. */
export async function sumPointsByUser(userId: string): Promise<number> {
  const result = await prisma.pointTransaction.aggregate({
    where: { userId },
    _sum: { amount: true },
  });
  return result._sum.amount ?? 0;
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
