import type { ScaleReading } from '@prisma/client';
import { prisma } from '../../shared/db.ts';

export function findReadingByEventId(eventId: string): Promise<ScaleReading | null> {
  return prisma.scaleReading.findUnique({ where: { eventId } });
}

export function insertReading(data: {
  pointId: string;
  weightG: number;
  eventId: string;
}): Promise<ScaleReading> {
  return prisma.scaleReading.create({ data });
}

export function findLatestReading(pointId: string, operatorId: string): Promise<ScaleReading | null> {
  return prisma.scaleReading.findFirst({
    where: { pointId, point: { operatorId } },
    orderBy: [{ receivedAt: 'desc' }, { id: 'desc' }],
  });
}
