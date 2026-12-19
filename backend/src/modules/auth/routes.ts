import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.ts';
import { AppError } from '../../shared/errors.ts';
import * as controller from './controller.ts';

export const AUTH_LOGIN_LIMIT = 10;
export const AUTH_LOGIN_WINDOW_MS = 15 * 60 * 1000;

export interface AuthRouterOptions {
  authLoginLimit?: number;
  authLoginWindowMs?: number;
}

/** AUTH_LOGIN_LIMIT ortam degiskeni (pozitif tamsayi) varsayilan limiti ezer; gecersiz deger baslangicta hata verir. */
const loginLimitFromEnv = (): number | undefined =>
  z.coerce.number().int().positive().optional().parse(process.env.AUTH_LOGIN_LIMIT || undefined);

export function createAuthRouter(options: AuthRouterOptions = {}): Router {
  const router = Router();
  const loginLimiter = rateLimit({
    windowMs: options.authLoginWindowMs ?? AUTH_LOGIN_WINDOW_MS,
    limit: options.authLoginLimit ?? loginLimitFromEnv() ?? AUTH_LOGIN_LIMIT,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new AppError(429, 'RATE_LIMITED', 'Çok fazla giriş denemesi. Lütfen daha sonra tekrar deneyin.'),
      );
    },
  });
  router.post('/register', controller.register);
  router.post('/login', loginLimiter, controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth, controller.me);
  return router;
}
