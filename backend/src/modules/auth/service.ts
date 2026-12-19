import bcrypt from 'bcryptjs';
import { hashToken, newToken, SESSION_TTL_MS } from '../../middleware/auth.ts';
import type { AuthUser, Role } from '../../middleware/auth.ts';
import { AppError } from '../../shared/errors.ts';
import * as repository from './repository.ts';
import type { LoginIn, RegisterIn } from './schemas.ts';

export const PASSWORD_HASH_COST = 12;
let dummyPasswordHash: Promise<string> | undefined;

function publicUser(user: { id: string; name: string; email: string; role: string }): AuthUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role as Role };
}

export async function register(input: RegisterIn): Promise<AuthUser> {
  const passwordHash = await bcrypt.hash(input.password, PASSWORD_HASH_COST);
  const user = await repository.createCitizen({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
  });
  return publicUser(user);
}

export async function login(input: LoginIn): Promise<{ user: AuthUser; token: string }> {
  const user = await repository.findUserByEmail(input.email.toLowerCase());
  // Olmayan hesap icin de parola karsilastirmasi yapilir.
  const passwordHash =
    user?.passwordHash ??
    (await (dummyPasswordHash ??= bcrypt.hash(newToken(), PASSWORD_HASH_COST)));
  const passwordMatches = await bcrypt.compare(input.password, passwordHash);
  if (!user || !passwordMatches) {
    throw new AppError(401, 'UNAUTHORIZED', 'E-posta veya parola hatalı.');
  }
  const token = newToken();
  await repository.createSession(user.id, hashToken(token), new Date(Date.now() + SESSION_TTL_MS));
  return { user: publicUser(user), token };
}

export async function logout(token: unknown): Promise<void> {
  if (typeof token === 'string' && token.length > 0) {
    await repository.revokeSession(hashToken(token), new Date());
  }
}
