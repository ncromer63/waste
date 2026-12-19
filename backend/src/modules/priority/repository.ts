import type { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db.ts';

export interface PriorityPointRow {
  id: string;
  name: string;
  capacityKg: number;
}

export interface PendingPointWasteGroupRow {
  pointId: string;
  wasteTypeId: string;
  declaredWeightG: number;
  oldestCreatedAt: Date | null;
  pendingCount: number;
}

export interface WasteTypeCodeRow {
  id: string;
  code: string;
}

export interface CollectionPrioritySnapshot {
  points: PriorityPointRow[];
  pendingGroups: PendingPointWasteGroupRow[];
  demoPointIds: string[];
  wasteTypes: WasteTypeCodeRow[];
}

/** Transaction icindeki groupBy _count tipini (true | {_all}) sayiya daraltir. */
function countAll(count: unknown): number {
  if (typeof count === 'object' && count !== null && '_all' in count) {
    const value = (count as { _all?: unknown })._all;
    return typeof value === 'number' ? value : 0;
  }
  return 0;
}

/** Toplama onceligi icin kapsam dahilindeki aktif nokta ve PENDING gruplarini tek anlik goruntude okur. */
export async function readCollectionPrioritySnapshot(
  operatorId: string | undefined,
): Promise<CollectionPrioritySnapshot> {
  const pointWhere: Prisma.CollectionPointWhereInput = {
    active: true,
    ...(operatorId === undefined ? {} : { operatorId }),
  };

  const pendingDepositWhere: Prisma.DepositWhereInput = {
    status: 'PENDING',
    point: pointWhere,
  };

  const [points, groupedPending, demoGroups, wasteTypes] = await prisma.$transaction([
    prisma.collectionPoint.findMany({
      where: pointWhere,
      select: { id: true, name: true, capacityKg: true },
      orderBy: { name: 'asc' },
    }),
    prisma.deposit.groupBy({
      by: ['pointId', 'wasteTypeId'],
      where: pendingDepositWhere,
      _sum: { declaredWeightG: true },
      _min: { createdAt: true },
      _count: { _all: true },
      orderBy: { pointId: 'asc' },
    }),
    prisma.deposit.groupBy({
      by: ['pointId'],
      where: { ...pendingDepositWhere, isDemo: true },
      _count: { _all: true },
      orderBy: { pointId: 'asc' },
    }),
    prisma.wasteType.findMany({
      select: { id: true, code: true },
    }),
  ]);

  return {
    points,
    pendingGroups: groupedPending.map((row) => ({
      pointId: row.pointId,
      wasteTypeId: row.wasteTypeId,
      declaredWeightG: row._sum?.declaredWeightG ?? 0,
      oldestCreatedAt: row._min?.createdAt ?? null,
      pendingCount: countAll(row._count),
    })),
    demoPointIds: demoGroups
      .filter((row) => countAll(row._count) > 0)
      .map((row) => row.pointId),
    wasteTypes,
  };
}
