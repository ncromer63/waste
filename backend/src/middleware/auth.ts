import { createHash, randomBytes } from 'node:crypto';
import type { RequestHandler } from 'express';
import { prisma } from '../shared/db.ts';
import { Errors } from '../shared/errors.ts';

export const SESSION_COOKIE = 'waste_session';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 saat: hackathon boyunca yeterli

export type Role = 'CITIZEN' | 'OPERATOR' | 'ADMIN';
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/** Ham token sadece cookie'de durur; veritabaninda SHA-256 ozeti tutulur. */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');
export const newToken = (): string => randomBytes(32).toString('base64url');

/** Cookie varsa kullaniciyi req.user'a yukler; yoksa sessizce gecer. */
export const loadSession: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== 'string' || token.length === 0) return next();
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (session && session.expiresAt > new Date() && !session.revokedAt) {
    const { id, name, email, role } = session.user;
    req.user = { id, name, email, role: role as Role };
  }
  next();
};

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(Errors.unauthorized());
  next();
};

/** Rol kontrolu sunucuda yapilir; arayuzde butonu gizlemek yetki degildir. */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(Errors.unauthorized());
    if (!roles.includes(req.user.role)) return next(Errors.forbidden());
    next();
  };

/** Kaydi sadece sahibi veya acikca izin verilen roller okuyabilir. */
export function assertOwnerOrRole(
  resourceOwnerId: string,
  user: AuthUser | undefined,
  ...roles: Role[]
): asserts user is AuthUser {
  if (!user) throw Errors.unauthorized();
  if (resourceOwnerId !== user.id && !roles.includes(user.role)) {
    throw Errors.notFound();
  }
}
