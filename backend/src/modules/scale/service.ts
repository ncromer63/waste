import { Prisma } from '@prisma/client';
import type { ScaleReading } from '@prisma/client';
import { AppError, Errors } from '../../shared/errors.ts';
import { gToKg, kgToG } from '../../shared/units.ts';
import { findActiveCollectionPointById } from '../waste/repository.ts';
import { findLatestReading, findReadingByEventId, insertReading } from './repository.ts';
import {
  scaleLatestOutSchema,
  scaleReadingOutSchema,
  type ScaleLatestOut,
  type ScaleReadingIn,
  type ScaleReadingOut,
} from './schemas.ts';
import { parseOutput } from '../../shared/output.ts';

function toReadingOut(row: ScaleReading): ScaleReadingOut {
  return parseOutput(scaleReadingOutSchema, {
    id: row.id,
    pointId: row.pointId,
    weightKg: gToKg(row.weightG),
    eventId: row.eventId,
    receivedAt: row.receivedAt.toISOString(),
  });
}

export async function createReading(input: ScaleReadingIn): Promise<ScaleReadingOut> {
  const existing = await findReadingByEventId(input.pointId, input.eventId);
  if (existing) return toReadingOut(existing);

  if (!(await findActiveCollectionPointById(input.pointId))) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Toplama noktasi gecersiz veya aktif degil.');
  }
  try {
    return toReadingOut(
      await insertReading({
        pointId: input.pointId,
        weightG: kgToG(input.weightKg),
        eventId: input.eventId,
      }),
    );
  } catch (error) {
    // Eszamanli tekrar ilk kaydi degistirmeden dondurur.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const current = await findReadingByEventId(input.pointId, input.eventId);
      if (current) return toReadingOut(current);
    }
    throw error;
  }
}

export async function getLatestReading(pointId: string, operatorId: string): Promise<ScaleLatestOut> {
  const row = await findLatestReading(pointId, operatorId);
  if (!row) throw Errors.notFound();
  return parseOutput(scaleLatestOutSchema, toReadingOut(row));
}
