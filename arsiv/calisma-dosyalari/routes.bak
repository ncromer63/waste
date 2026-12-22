import { createHash, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import type { RequestHandler } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { AppError } from '../../shared/errors.ts';
import { ipLimiter } from '../../shared/rate-limit.ts';
import { getLatest, postReading } from './controller.ts';

function requireDeviceKey(deviceKey: string | undefined): RequestHandler {
  const key = deviceKey?.trim();
  const expected = key ? createHash('sha256').update(key).digest() : undefined;
  return (req, _res, next) => {
    const supplied = req.get('X-Device-Key');
    // Ozetler esit uzunluktadir; ham anahtar hata mesajina tasinmaz.
    if (!expected || !supplied || !timingSafeEqual(expected, createHash('sha256').update(supplied).digest())) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Cihaz kimligi dogrulanamadi.'));
    }
    next();
  };
}

export const SCALE_READING_LIMIT = 600;
export const SCALE_READING_WINDOW_MS = 15 * 60 * 1000;

export interface ScaleRouterOptions {
  deviceKey?: string;
  /** Test icin; varsayilan SCALE_READING_LIMIT. */
  readingLimit?: number;
}

export function createScaleRouter({ deviceKey, readingLimit = SCALE_READING_LIMIT }: ScaleRouterOptions = {}): Router {
  const router = Router();
  const readingLimiter = ipLimiter(
    SCALE_READING_WINDOW_MS,
    readingLimit,
    'Cok fazla tarti istegi. Lutfen daha sonra tekrar deneyin.',
  );
  // Limit anahtar kontrolunden once: yanlis anahtar denemeleri de sayilir (kaba kuvvet onlemi).
  router.post('/scale/readings', readingLimiter, requireDeviceKey(deviceKey), postReading);
  router.get('/scale/latest', requireAuth, requireRole('OPERATOR'), getLatest);
  return router;
}
