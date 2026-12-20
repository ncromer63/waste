import type { CookieOptions, RequestHandler } from 'express';
import { SESSION_COOKIE, SESSION_TTL_MS } from '../../middleware/auth.ts';
import { LoginInSchema, RegisterInSchema } from './schemas.ts';
import * as service from './service.ts';

function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  };
}

export const register: RequestHandler = async (req, res) => {
  const user = await service.register(RegisterInSchema.parse(req.body));
  res.status(201).json(user);
};

export const login: RequestHandler = async (req, res) => {
  const { user, token } = await service.login(
    LoginInSchema.parse(req.body),
    req.cookies?.[SESSION_COOKIE],
  );
  res.cookie(SESSION_COOKIE, token, { ...sessionCookieOptions(), maxAge: SESSION_TTL_MS });
  res.status(200).json(user);
};

export const logout: RequestHandler = async (req, res) => {
  await service.logout(req.cookies?.[SESSION_COOKIE]);
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
  res.status(204).end();
};

export const me: RequestHandler = (req, res) => {
  res.status(200).json(req.user);
};
