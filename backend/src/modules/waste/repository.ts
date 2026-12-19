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
