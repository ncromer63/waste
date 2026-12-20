import bcrypt from 'bcryptjs';
import { hashToken, newToken, SESSION_TTL_MS } from '../../middleware/auth.ts';
import type { AuthUser, Role } from '../../middleware/auth.ts';
import { AppError } from '../../shared/errors.ts';
import * as repository from './repository.ts';
import type { LoginIn, RegisterIn } from './schemas.ts';

export const PASSWORD_HASH_COST = 12;
// Olmayan kullanici icin sahte ozet modul yuklenirken bir kez uretilir (ilk istekte zamanlama farki olmasin).
const dummyPasswordHash = bcrypt.hashSync(newToken(), PASSWORD_HASH_COST);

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

export async function login(
  input: LoginIn,
  previousToken?: unknown,
): Promise<{ user: AuthUser; token: string }> {
  const user = await repository.findUserByEmail(input.email.toLowerCase());
  // Olmayan hesap icin de parola karsilastirmasi yapilir.
  const passwordHash = user?.passwordHash ?? dummyPasswordHash;
  const passwordMatches = await bcrypt.compare(input.password, passwordHash);
  if (!user || !passwordMatches) {
    throw new AppError(401, 'UNAUTHORIZED', 'E-posta veya parola hatalı.');
  }
  const token = newToken();
  const now = new Date();
  await repository.rotateSession({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    previousTokenHash:
      typeof previousToken === 'string' && previousToken.length > 0
        ? hashToken(previousToken)
        : undefined,
    revokedAt: now,
  });
  return { user: publicUser(user), token };
}

export async function logout(token: unknown): Promise<void> {
  if (typeof token === 'string' && token.length > 0) {
    await repository.revokeSession(hashToken(token), new Date());
  }
}
