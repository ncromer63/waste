import type { RequestHandler } from 'express';
import { listCollectionPoints, listWasteTypes } from './service.ts';

export const getWasteTypes: RequestHandler = async (_req, res) => {
  res.json(await listWasteTypes());
};

export const getCollectionPoints: RequestHandler = async (_req, res) => {
  res.json(await listCollectionPoints());
};
