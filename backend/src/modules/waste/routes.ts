import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.ts';
import { getCollectionPoints, getWasteTypes } from './controller.ts';

/** T-12: katalog uclari. T-13/T-14 ayni router'a /deposits uclarini ekler. */
export const wasteRouter = Router();

wasteRouter.get('/waste-types', requireAuth, getWasteTypes);
wasteRouter.get('/collection-points', requireAuth, getCollectionPoints);
