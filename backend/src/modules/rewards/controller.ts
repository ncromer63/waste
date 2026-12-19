import type { RequestHandler } from 'express';
import { getCitizenSummary, listMyPointTransactions } from './service.ts';

export const getMeSummary: RequestHandler = async (req, res) => {
  res.json(await getCitizenSummary(req.user!));
};

export const getMyPointTransactions: RequestHandler = async (req, res) => {
  res.json(await listMyPointTransactions(req.user!));
};
