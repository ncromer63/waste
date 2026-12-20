import type { RequestHandler } from 'express';
import { createDeposit, getDepositFor, listCollectionPoints, listMyDeposits, listWasteTypes } from './service.ts';
import { depositInSchema, depositListQuerySchema } from './schemas.ts';
import { listOperatorDeposits, verifyDeposit, rejectDeposit } from './service.ts';
import { operatorDepositListQuerySchema, verifyInSchema, rejectInSchema } from './schemas.ts';

const operatorValidationOptions = {
  errorMap: () => ({ message: 'Gecersiz veya eksik deger.' }),
};

import { getMyLimits } from './limits.ts';

export const getWasteTypes: RequestHandler = async (_req, res) => {
  res.json(await listWasteTypes());
};

export const getCollectionPoints: RequestHandler = async (_req, res) => {
  res.json(await listCollectionPoints());
};

export function createPostDeposit(
  maxPendingDeposits: number,
  maxDepositsPerDay: number | undefined,
  now: () => Date,
): RequestHandler {
  return async (req, res) => {
    const input = depositInSchema.parse(req.body);
    res.status(201).json(await createDeposit(req.user!, input, maxPendingDeposits, maxDepositsPerDay, now()));
  };
}

export const getMyDeposits: RequestHandler = async (req, res) => {
  const { limit } = depositListQuerySchema.parse(req.query);
  res.json(await listMyDeposits(req.user!, limit));
};

export const getDeposit: RequestHandler = async (req, res) => {
  res.json(await getDepositFor(req.user!, String(req.params.id)));
};

export const getOperatorDeposits: RequestHandler = async (req, res) => {
  const { status } = operatorDepositListQuerySchema.parse(req.query, operatorValidationOptions);
  res.json(await listOperatorDeposits(req.user!, status));
};

export function createPostVerifyDeposit(now: () => Date): RequestHandler {
  return async (req, res) => {
    const input = verifyInSchema.parse(req.body, operatorValidationOptions);
    res.json(await verifyDeposit(req.user!, String(req.params.id), input, now()));
  };
}

export function createPostRejectDeposit(now: () => Date): RequestHandler {
  return async (req, res) => {
    const input = rejectInSchema.parse(req.body, operatorValidationOptions);
    res.json(await rejectDeposit(req.user!, String(req.params.id), input, now()));
  };
}

export function createGetMeLimits(now: () => Date): RequestHandler {
  return async (req, res) => {
    res.json(await getMyLimits(req.user!, now()));
  };
}
