import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError, Errors } from '../../shared/errors.ts';
import { scaleLatestQuerySchema, scaleReadingInSchema } from './schemas.ts';
import { createReading, getLatestReading } from './service.ts';

function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Gecersiz veya eksik deger.');
  }
  return result.data;
}

export const postReading: RequestHandler = async (req, res) => {
  const input = parseInput(scaleReadingInSchema, req.body);
  res.status(201).json(await createReading(input));
};

export const getLatest: RequestHandler = async (req, res) => {
  if (!req.user) throw Errors.unauthorized();
  const { pointId } = parseInput(scaleLatestQuerySchema, req.query);
  res.json(await getLatestReading(pointId, req.user.id));
};
