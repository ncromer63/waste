import type { RequestHandler } from 'express';
import { createDeposit, getDepositFor, listCollectionPoints, listMyDeposits, listWasteTypes } from './service.ts';
import { depositInSchema, depositListQuerySchema } from './schemas.ts';

export const getWasteTypes: RequestHandler = async (_req, res) => {
  res.json(await listWasteTypes());
};

export const getCollectionPoints: RequestHandler = async (_req, res) => {
  res.json(await listCollectionPoints());
};

export const postDeposit: RequestHandler = async (req, res) => {
  const input = depositInSchema.parse(req.body);
  res.status(201).json(await createDeposit(req.user!, input));
};

export const getMyDeposits: RequestHandler = async (req, res) => {
  const { limit } = depositListQuerySchema.parse(req.query);
  res.json(await listMyDeposits(req.user!, limit));
};

export const getDeposit: RequestHandler = async (req, res) => {
  res.json(await getDepositFor(req.user!, String(req.params.id)));
};
