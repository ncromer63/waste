import { prisma } from '../../shared/db.ts';

export interface WasteTypeWeightRow {
  wasteTypeId: string;
  verifiedWeightG: number;
}

export interface WasteTypeMetaRow {
  id: string;
  code: string;
  name: string;
}

export interface AdminDashboardSnapshot {
  verifiedWeightG: number;
  co2eAvoidedG: number;
  energyWh: number;
  userCount: number;
  pendingCount: number;
  byWasteType: WasteTypeWeightRow[];
  wasteTypes: WasteTypeMetaRow[];
  includesDemoData: boolean;
}

/** Yonetim ozeti icin tum okumalari tek anlik goruntude toplar. */
export async function readAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  const [verifiedTotals, userCount, pendingCount, groupedWeights, wasteTypes, demoCitizenCount, demoDepositCount] =
    await prisma.$transaction([
      prisma.deposit.aggregate({
        where: { status: 'VERIFIED' },
        _sum: {
          verifiedWeightG: true,
          co2eAvoidedG: true,
          energyWh: true,
        },
      }),
      prisma.user.count({
        where: { role: 'CITIZEN' },
      }),
      prisma.deposit.count({
        where: { status: 'PENDING' },
      }),
      prisma.deposit.groupBy({
        by: ['wasteTypeId'],
        where: { status: 'VERIFIED' },
        _sum: { verifiedWeightG: true },
        orderBy: { wasteTypeId: 'asc' },
      }),
      prisma.wasteType.findMany({
        select: { id: true, code: true, name: true },
      }),
      // Demo bayragi, ayni yanitta sayilan her seye bakar: vatandas sayisi ile VERIFIED/PENDING teslimler
      // (demo teslim, simule tarti ya da demo kullanicinin teslimi).
      prisma.user.count({
        where: { role: 'CITIZEN', isDemo: true },
      }),
      prisma.deposit.count({
        where: {
          status: { in: ['VERIFIED', 'PENDING'] },
          OR: [{ isDemo: true }, { weightSource: 'SIMULATED' }, { user: { isDemo: true } }],
        },
      }),
    ]);

  return {
    verifiedWeightG: verifiedTotals._sum.verifiedWeightG ?? 0,
    co2eAvoidedG: verifiedTotals._sum.co2eAvoidedG ?? 0,
    energyWh: verifiedTotals._sum.energyWh ?? 0,
    userCount,
    pendingCount,
    byWasteType: groupedWeights.map((row) => ({
      wasteTypeId: row.wasteTypeId,
      verifiedWeightG: row._sum?.verifiedWeightG ?? 0,
    })),
    wasteTypes,
    includesDemoData: demoCitizenCount > 0 || demoDepositCount > 0,
  };
}
