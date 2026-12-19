import type { ScaleReading } from '@prisma/client';
import { prisma } from '../../shared/db.ts';

/** eventId nokta basina tekildir: cihaz yeniden baslayinca ya da iki cihaz cakisinca okuma kaybolmaz. */
export function findReadingByEventId(pointId: string, eventId: string): Promise<ScaleReading | null> {
  return prisma.scaleReading.findUnique({ where: { pointId_eventId: { pointId, eventId } } });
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
