import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.ts';
import {
  createRewardsControllers,
  getMeSummary,
  getMyPointTransactions,
} from './controller.ts';

export interface RewardsRouterOptions {
  now?: () => Date;
}

/** T-41 ve V5 (T-115, T-116): vatandas ozeti, sadakat, puan defteri ve odul harcama. */
export function createRewardsRouter(options: RewardsRouterOptions = {}): Router {
  const router = Router();
  const now = options.now ?? (() => new Date());
  const controllers = createRewardsControllers(now);

  router.get('/me/summary', requireAuth, getMeSummary);
  router.get('/me/loyalty', requireAuth, controllers.getLoyalty);
  router.get('/rewards/transactions', requireAuth, getMyPointTransactions);
  router.get('/rewards/offers', requireAuth, controllers.getRewardOffers);
  router.post('/rewards/offers/:offerId/redeem', requireAuth, controllers.postRedeemOffer);
  router.get('/rewards/redemptions', requireAuth, controllers.getMyRedemptions);

  return router;
}

export const rewardsRouter = createRewardsRouter();
