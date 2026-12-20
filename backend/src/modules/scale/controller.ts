import type { RequestHandler } from 'express';
import { Errors } from '../../shared/errors.ts';
import { scaleLatestQuerySchema, scaleReadingInSchema } from './schemas.ts';
import { createReading, getLatestReading } from './service.ts';

// Gecersiz girdi ZodError firlatir; middleware/error.ts diger uclarla ayni 422 VALIDATION_ERROR doner.

export const postReading: RequestHandler = async (req, res) => {
  const input = scaleReadingInSchema.parse(req.body);
  res.status(201).json(await createReading(input));
};

export const getLatest: RequestHandler = async (req, res) => {
  if (!req.user) throw Errors.unauthorized();
  const { pointId } = scaleLatestQuerySchema.parse(req.query);
  res.json(await getLatestReading(pointId, req.user.id));
};
