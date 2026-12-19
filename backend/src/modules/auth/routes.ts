import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.ts';
import { AppError } from '../../shared/errors.ts';
import * as controller from './controller.ts';

export const AUTH_LOGIN_LIMIT = 10;
export const AUTH_LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const AUTH_REGISTER_LIMIT = 20;
export const AUTH_REGISTER_WINDOW_MS = 15 * 60 * 1000;

export interface AuthRouterOptions {
  authLoginLimit?: number;
  authLoginWindowMs?: number;
  authRegisterLimit?: number;
  authRegisterWindowMs?: number;
}

/** Ortam degiskeni (pozitif tamsayi) varsayilan limiti ezer; gecersiz deger baslangicta hata verir. */
const limitFromEnv = (value: string | undefined): number | undefined =>
  z.coerce.number().int().positive().optional().parse(value || undefined);
const loginLimitFromEnv = (): number | undefined => limitFromEnv(process.env.AUTH_LOGIN_LIMIT);
const registerLimitFromEnv = (): number | undefined => limitFromEnv(process.env.AUTH_REGISTER_LIMIT);

function ipLimiter(windowMs: number, limit: number, message: string, skipSuccessfulRequests = false) {
  return rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError(429, 'RATE_LIMITED', message));
    },
  });
}

export function createAuthRouter(options: AuthRouterOptions = {}): Router {
  const router = Router();
  const loginLimiter = ipLimiter(
    options.authLoginWindowMs ?? AUTH_LOGIN_WINDOW_MS,
    options.authLoginLimit ?? loginLimitFromEnv() ?? AUTH_LOGIN_LIMIT,
    'Çok fazla giriş denemesi. Lütfen daha sonra tekrar deneyin.',
    true,
  );
  const registerLimiter = ipLimiter(
    options.authRegisterWindowMs ?? AUTH_REGISTER_WINDOW_MS,
    options.authRegisterLimit ?? registerLimitFromEnv() ?? AUTH_REGISTER_LIMIT,
    'Çok fazla kayıt denemesi. Lütfen daha sonra tekrar deneyin.',
  );
  router.post('/register', registerLimiter, controller.register);
  router.post('/login', loginLimiter, controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth, controller.me);
  return router;
}
