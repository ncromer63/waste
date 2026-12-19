import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.ts';
import { getDashboard } from './controller.ts';

/** T-70: yonetim ozeti. */
export const adminRouter = Router();

adminRouter.get('/admin/dashboard', requireAuth, requireRole('ADMIN'), getDashboard);
