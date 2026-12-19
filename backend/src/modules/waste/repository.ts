import { prisma } from '../../shared/db.ts';

export interface WasteTypeRow {
  id: string;
  code: string;
  name: string;
  pointFactor: number;
}

export interface CollectionPointRow {
  id: string;
  name: string;
  address: string | null;
  capacityKg: number;
}

export function findActiveWasteTypes(): Promise<WasteTypeRow[]> {
  return prisma.wasteType.findMany({
    where: { active: true },
    select: { id: true, code: true, name: true, pointFactor: true },
    orderBy: { code: 'asc' },
  });
}

export function findActiveCollectionPoints(): Promise<CollectionPointRow[]> {
  return prisma.collectionPoint.findMany({
    where: { active: true },
    select: { id: true, name: true, address: true, capacityKg: true },
    orderBy: { name: 'asc' },
  });
}

export interface DepositRow {
  id: string;
  userId: string;
  declaredWeightG: number;
  verifiedWeightG: number | null;
  quality: string | null;
  weightSource: string | null;
  status: string;
  rejectReason: string | null;
  points: number | null;
  co2eAvoidedG: number | null;
  energyWh: number | null;
  coefficientVersion: string | null;
  isDemo: boolean;
  createdAt: Date;
  verifiedAt: Date | null;
  wasteType: WasteTypeRow;
  point: CollectionPointRow;
}

const depositInclude = {
  wasteType: { select: { id: true, code: true, name: true, pointFactor: true } },
  point: { select: { id: true, name: true, address: true, capacityKg: true } },
} as const;

export function findActiveWasteTypeById(id: string): Promise<{ id: string } | null> {
  return prisma.wasteType.findFirst({ where: { id, active: true }, select: { id: true } });
}

export function findActiveCollectionPointById(id: string): Promise<{ id: string } | null> {
  return prisma.collectionPoint.findFirst({ where: { id, active: true }, select: { id: true } });
}

export function insertDeposit(data: {
  userId: string;
  wasteTypeId: string;
  pointId: string;
  declaredWeightG: number;
}): Promise<DepositRow> {
  return prisma.deposit.create({ data: { ...data, status: 'PENDING' }, include: depositInclude });
}

export function findDepositsByUser(userId: string, limit: number): Promise<DepositRow[]> {
  return prisma.deposit.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
    include: depositInclude,
  });
}

export function findDepositById(id: string): Promise<DepositRow | null> {
  return prisma.deposit.findUnique({ where: { id }, include: depositInclude });
}
