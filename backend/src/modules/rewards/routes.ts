import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.ts';
import { getMeSummary, getMyPointTransactions } from './controller.ts';

/** T-41: vatandas ozeti ve puan defteri. */
export const rewardsRouter = Router();

rewardsRouter.get('/me/summary', requireAuth, getMeSummary);
rewardsRouter.get('/rewards/transactions', requireAuth, getMyPointTransactions);
