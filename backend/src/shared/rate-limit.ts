import { rateLimit } from 'express-rate-limit';
import type { Options } from 'express-rate-limit';
import { AppError } from './errors.ts';

export function ipLimiter(
  windowMs: number,
  limit: number,
  message: string,
  skipSuccessfulRequests = false,
  keyGenerator?: Options['keyGenerator'],
) {
  return rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    keyGenerator,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError(429, 'RATE_LIMITED', message));
    },
  });
}
