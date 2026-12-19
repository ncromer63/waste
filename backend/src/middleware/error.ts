import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { EngineError } from '../engine/index.ts';
import { AppError } from '../shared/errors.ts';

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Uc nokta bulunamadi.' } });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (err instanceof ZodError) {
    const message = err.issues.map((i) => `${i.path.join('.') || 'govde'}: ${i.message}`).join('; ');
    res.status(422).json({ error: { code: 'VALIDATION_ERROR', message } });
    return;
  }
  if (err instanceof EngineError) {
    res.status(422).json({ error: { code: err.code, message: err.message } });
    return;
  }
  console.error(err);
  // Uretimde stack trace donulmez.
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Beklenmeyen bir hata olustu.' } });
};
