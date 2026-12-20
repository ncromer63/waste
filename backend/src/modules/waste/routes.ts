import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { ipLimiter } from '../../shared/rate-limit.ts';
import { MAX_PENDING_DEPOSITS } from './service.ts';
import {
  getCollectionPoints,
  getDeposit,
  getMyDeposits,
  getWasteTypes,
  getMeLimits,
  createPostDeposit,
  getOperatorDeposits,
  postVerifyDeposit,
  postRejectDeposit,
} from './controller.ts';

/** T-12: katalog; T-13: teslim; T-14/T-15: gorevli ve durum gecisleri. */
export const DEPOSIT_LIMIT = 60;
export const DEPOSIT_WINDOW_MS = 15 * 60 * 1000;
export { MAX_PENDING_DEPOSITS };

export interface WasteRouterOptions {
  depositLimit?: number;
  depositWindowMs?: number;
  maxPendingDeposits?: number;
  /** Varsayilan config/coefficients.json limits.perUser.maxDepositsPerDay; testler gecersiz kilabilir. */
  maxDepositsPerDay?: number;
}

export function createWasteRouter(options: WasteRouterOptions = {}): Router {
  const wasteRouter = Router();
  const depositLimiter = ipLimiter(
    options.depositWindowMs ?? DEPOSIT_WINDOW_MS,
    options.depositLimit ?? DEPOSIT_LIMIT,
    'Cok fazla teslim istegi. Lutfen daha sonra tekrar deneyin.',
    false,
    (req) => req.user!.id,
  );

  wasteRouter.get('/waste-types', requireAuth, getWasteTypes);
  wasteRouter.get('/collection-points', requireAuth, getCollectionPoints);

  wasteRouter.post(
    '/deposits',
    requireRole('CITIZEN'),
    depositLimiter,
    createPostDeposit(options.maxPendingDeposits ?? MAX_PENDING_DEPOSITS, options.maxDepositsPerDay),
  );
  // /deposits/me, /deposits/:id'den once tanimlanmali.
  wasteRouter.get('/me/limits', requireAuth, getMeLimits);
  wasteRouter.get('/deposits/me', requireAuth, getMyDeposits);
  wasteRouter.get('/deposits/:id', requireAuth, getDeposit);

  wasteRouter.get('/operator/deposits', requireRole('OPERATOR', 'ADMIN'), getOperatorDeposits);
  wasteRouter.post('/operator/deposits/:id/verify', requireRole('OPERATOR', 'ADMIN'), postVerifyDeposit);
  wasteRouter.post('/operator/deposits/:id/reject', requireRole('OPERATOR', 'ADMIN'), postRejectDeposit);
  return wasteRouter;
}
