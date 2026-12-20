import { Router } from 'express';
import type { RequestHandler } from 'express';
import { AppError } from '../../shared/errors.ts';
import { ipLimiter } from '../../shared/rate-limit.ts';
import { createPartnerControllers } from './controller.ts';
import { authenticatePartnerKey } from './service.ts';

export const PARTNER_REDEEM_LIMIT = 60;
export const PARTNER_REDEEM_WINDOW_MS = 60_000;

export interface PartnerRouterOptions {
  now?: () => Date;
  /** PARTNER_DEMO_KEY tanimli degilse uc kapali (503). Varsayilan: ortam degiskeni. */
  demoKey?: string;
  limit?: number;
}

function requirePartnerKey(demoKey: () => string | undefined): RequestHandler {
  return async (req, res, next) => {
    try {
      if (!demoKey()?.trim()) {
        throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Partner ucu bu ortamda yapilandirilmamistir.');
      }
      res.locals.partnerIds = await authenticatePartnerKey(req.get('X-Partner-Key'));
      next();
    } catch (error) {
      next(error);
    }
  };
}

/** V5 partner kuponu dogrulama: kimlik X-Partner-Key (SHA-256 ozeti), oturum cerezi kullanilmaz. */
export function createPartnerRouter(options: PartnerRouterOptions = {}): Router {
  const router = Router();
  const controllers = createPartnerControllers(options.now ?? (() => new Date()));
  const limiter = ipLimiter(
    PARTNER_REDEEM_WINDOW_MS,
    options.limit ?? PARTNER_REDEEM_LIMIT,
    'Cok fazla kupon dogrulama istegi. Biraz sonra tekrar deneyin.',
  );
  router.post(
    '/partner/vouchers/redeem',
    limiter,
    requirePartnerKey(() => options.demoKey ?? process.env.PARTNER_DEMO_KEY),
    controllers.postRedeemVoucher,
  );
  return router;
}
