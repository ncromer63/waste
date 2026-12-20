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
  /** false: istek yolu muhurleme yapmaz; sunucu startSealScheduler calistirir. Varsayilan true. */
  sealOnRequest?: boolean;
}

/** V5 (T-110..T-113): seffaflik, makbuz ve KVKK silme uclari. */
export function createLedgerRouter(options: LedgerRouterOptions = {}): Router {
  const router = Router();
  const now = options.now ?? (() => new Date());
  const controllers = createLedgerControllers(now, {
    statsPath: options.publicStatsPath,
    sealOnRequest: options.sealOnRequest,
  });

  const transparencyLimiter = ipLimiter(
    options.transparencyWindowMs ?? TRANSPARENCY_WINDOW_MS,
    options.transparencyLimit ?? TRANSPARENCY_LIMIT,
    'Cok fazla seffaflik istegi. Lutfen daha sonra tekrar deneyin.',
  );

  // Girissiz uclar rate-limit korumali. Onbellek isabeti limitten ONCE yanitlanir (DB'ye gitmez,
  // sayaci tuketmez); limit yalniz onbellek kacirmalarini ve onbelleksiz uclari sinirlar.
  router.get('/transparency/days', controllers.days.hit, transparencyLimiter, controllers.days.handler);
  router.get('/transparency/days/:date', transparencyLimiter, controllers.getTransparencyDayByDate);
  router.get('/transparency/summary', controllers.summary.hit, transparencyLimiter, controllers.summary.handler);
  router.get('/transparency/stats', controllers.stats.hit, transparencyLimiter, controllers.stats.handler);

  router.get('/me/receipts', requireAuth, controllers.getMyReceipts);
  router.get('/me/receipts/:eventId', requireAuth, controllers.getMyReceiptById);
  router.post('/me/erase', requireAuth, controllers.postMeErase);

  return router;
}
