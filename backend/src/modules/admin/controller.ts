import type { RequestHandler } from 'express';
import { getAdminDashboard } from './service.ts';

export const getDashboard: RequestHandler = async (_req, res) => {
  res.json(await getAdminDashboard());
};
