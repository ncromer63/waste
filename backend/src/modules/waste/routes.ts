import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import {
  getCollectionPoints,
  getDeposit,
  getMyDeposits,
  getWasteTypes,
  postDeposit,
  getOperatorDeposits,
  postVerifyDeposit,
  postRejectDeposit,
} from './controller.ts';

/** T-12: katalog; T-13: teslim; T-14/T-15: gorevli ve durum gecisleri. */
export const wasteRouter = Router();

wasteRouter.get('/waste-types', requireAuth, getWasteTypes);
wasteRouter.get('/collection-points', requireAuth, getCollectionPoints);

wasteRouter.post('/deposits', requireRole('CITIZEN'), postDeposit);
// /deposits/me, /deposits/:id'den once tanimlanmali.
wasteRouter.get('/deposits/me', requireAuth, getMyDeposits);
wasteRouter.get('/deposits/:id', requireAuth, getDeposit);

wasteRouter.get('/operator/deposits', requireRole('OPERATOR', 'ADMIN'), getOperatorDeposits);
wasteRouter.post('/operator/deposits/:id/verify', requireRole('OPERATOR', 'ADMIN'), postVerifyDeposit);
wasteRouter.post('/operator/deposits/:id/reject', requireRole('OPERATOR', 'ADMIN'), postRejectDeposit);
