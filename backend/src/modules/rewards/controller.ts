import type { RequestHandler } from 'express';
import { redeemInSchema } from './schemas.ts';
import {
  getCitizenSummary,
  getMyLoyalty,
  listMyPointTransactions,
  listMyRedemptions,
  listRewardOffers,
  redeemRewardOffer,
} from './service.ts';

export const getMeSummary: RequestHandler = async (req, res) => {
  res.json(await getCitizenSummary(req.user!));
};

export const getMyPointTransactions: RequestHandler = async (req, res) => {
  res.json(await listMyPointTransactions(req.user!));
};

export function createRewardsControllers(now: () => Date) {
  const getLoyalty: RequestHandler = async (req, res) => {
    res.json(await getMyLoyalty(req.user!, now()));
  };

  const getRewardOffers: RequestHandler = async (_req, res) => {
    res.json(await listRewardOffers());
  };

  const postRedeemOffer: RequestHandler = async (req, res) => {
    const input = redeemInSchema.parse(req.body);
    const result = await redeemRewardOffer(req.user!, String(req.params.offerId), input, now());
    res.status(result.status).json(result.redemption);
  };

  const getMyRedemptions: RequestHandler = async (req, res) => {
    res.json(await listMyRedemptions(req.user!));
  };

  return {
    getLoyalty,
    getRewardOffers,
    postRedeemOffer,
    getMyRedemptions,
  };
}
