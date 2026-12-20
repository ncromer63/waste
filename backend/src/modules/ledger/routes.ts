import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.ts';
import { ipLimiter } from '../../shared/rate-limit.ts';
import { createLedgerControllers } from './controller.ts';

export const TRANSPARENCY_LIMIT = 120;
export const TRANSPARENCY_WINDOW_MS = 15 * 60 * 1000;

export interface LedgerRouterOptions {
  now?: () => Date;
  publicStatsPath?: string;
  transparencyLimit?: number;
  transparencyWindowMs?: number;
}

/** V5 (T-110..T-113): seffaflik, makbuz ve KVKK silme uclari. */
export function createLedgerRouter(options: LedgerRouterOptions = {}): Router {
  const router = Router();
  const now = options.now ?? (() => new Date());
  const controllers = createLedgerControllers(now, options.publicStatsPath);

  const transparencyLimiter = ipLimiter(
    options.transparencyWindowMs ?? TRANSPARENCY_WINDOW_MS,
    options.transparencyLimit ?? TRANSPARENCY_LIMIT,
    'Cok fazla seffaflik istegi. Lutfen daha sonra tekrar deneyin.',
  );

  // Girissiz uclar rate-limit korumali.
  router.get('/transparency/days', transparencyLimiter, controllers.getTransparencyDays);
  router.get('/transparency/days/:date', transparencyLimiter, controllers.getTransparencyDayByDate);
  router.get('/transparency/summary', transparencyLimiter, controllers.getTransparencySummaryHandler);
  router.get('/transparency/stats', transparencyLimiter, controllers.getTransparencyStats);

  router.get('/me/receipts', requireAuth, controllers.getMyReceipts);
  router.get('/me/receipts/:eventId', requireAuth, controllers.getMyReceiptById);
  router.post('/me/erase', requireAuth, controllers.postMeErase);

  return router;
}
