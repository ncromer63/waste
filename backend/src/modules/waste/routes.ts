import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import {
  getCollectionPoints,
  getDeposit,
  getMyDeposits,
  getWasteTypes,
  postDeposit,
} from './controller.ts';

/** T-12: katalog uclari; T-13: teslim uclari. T-14 operator uclarini ekler. */
export const wasteRouter = Router();

wasteRouter.get('/waste-types', requireAuth, getWasteTypes);
wasteRouter.get('/collection-points', requireAuth, getCollectionPoints);

wasteRouter.post('/deposits', requireRole('CITIZEN'), postDeposit);
// /deposits/me, /deposits/:id'den once tanimlanmali.
wasteRouter.get('/deposits/me', requireAuth, getMyDeposits);
wasteRouter.get('/deposits/:id', requireAuth, getDeposit);
