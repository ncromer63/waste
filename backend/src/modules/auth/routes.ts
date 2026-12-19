import { Router } from 'express';
import type { Request } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.ts';
import { ipLimiter } from '../../shared/rate-limit.ts';
import * as controller from './controller.ts';

export const AUTH_LOGIN_LIMIT = 10;
export const AUTH_LOGIN_IP_LIMIT = 100;
export const AUTH_LOGIN_ACCOUNT_LIMIT = 30;
export const AUTH_LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const AUTH_REGISTER_LIMIT = 60;
export const AUTH_REGISTER_WINDOW_MS = 15 * 60 * 1000;

export interface AuthRouterOptions {
  authLoginLimit?: number;
  authLoginIpLimit?: number;
  authLoginAccountLimit?: number;
  authLoginWindowMs?: number;
  authRegisterLimit?: number;
  authRegisterWindowMs?: number;
}

/** Ortam degiskeni (pozitif tamsayi) varsayilan limiti ezer; gecersiz deger baslangicta hata verir. */
const limitFromEnv = (value: string | undefined): number | undefined =>
  z.coerce.number().int().positive().optional().parse(value || undefined);
const loginLimitFromEnv = (): number | undefined => limitFromEnv(process.env.AUTH_LOGIN_LIMIT);
const loginIpLimitFromEnv = (): number | undefined => limitFromEnv(process.env.AUTH_LOGIN_IP_LIMIT);
const registerLimitFromEnv = (): number | undefined => limitFromEnv(process.env.AUTH_REGISTER_LIMIT);

const EMAIL_KEY_MAX = 254;

function loginEmail(req: Request): string | undefined {
  const body: unknown = req.body;
  if (typeof body !== 'object' || body === null || !('email' in body) || typeof body.email !== 'string') {
    return undefined;
  }
  const email = body.email.trim().toLowerCase();
  // Gecerli e-posta en fazla 254 karakter; daha uzunu anahtara alinmaz (limit bellegini sisirmesin).
  return email && email.length <= EMAIL_KEY_MAX ? email : undefined;
}

function loginKey(req: Request): string {
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
  const email = loginEmail(req);
  return email ? JSON.stringify([ip, email]) : ip;
}

function loginAccountKey(req: Request): string {
  const email = loginEmail(req);
  return email
    ? JSON.stringify(['email', email])
    : JSON.stringify(['ip', req.ip ?? req.socket.remoteAddress ?? 'unknown']);
}

export function createAuthRouter(options: AuthRouterOptions = {}): Router {
  const router = Router();
  const loginMessage = 'Çok fazla giriş denemesi. Lütfen daha sonra tekrar deneyin.';
  const loginIpLimiter = ipLimiter(
    options.authLoginWindowMs ?? AUTH_LOGIN_WINDOW_MS,
    options.authLoginIpLimit ?? loginIpLimitFromEnv() ?? AUTH_LOGIN_IP_LIMIT,
    loginMessage,
    true,
  );
  const loginLimiter = ipLimiter(
    options.authLoginWindowMs ?? AUTH_LOGIN_WINDOW_MS,
    options.authLoginLimit ?? loginLimitFromEnv() ?? AUTH_LOGIN_LIMIT,
    loginMessage,
    true,
    loginKey,
  );
  const registerLimiter = ipLimiter(
    options.authRegisterWindowMs ?? AUTH_REGISTER_WINDOW_MS,
    options.authRegisterLimit ?? registerLimitFromEnv() ?? AUTH_REGISTER_LIMIT,
    'Çok fazla kayıt denemesi. Lütfen daha sonra tekrar deneyin.',
  );
  const loginAccountLimiter = ipLimiter(
    options.authLoginWindowMs ?? AUTH_LOGIN_WINDOW_MS,
    options.authLoginAccountLimit ?? AUTH_LOGIN_ACCOUNT_LIMIT,
    loginMessage,
    false,
    loginAccountKey,
    // Yalniz basarili girisler sayilir: baskasinin e-postasiyla yanlis deneme hesabi kilitleyemez.
    true,
  );
  router.post('/register', registerLimiter, controller.register);
  router.post('/login', loginIpLimiter, loginLimiter, loginAccountLimiter, controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth, controller.me);
  return router;
}
