import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db.ts';
import { AppError } from '../../shared/errors.ts';

const publicUserSelect = { id: true, name: true, email: true, role: true } as const;

export function findUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: { ...publicUserSelect, passwordHash: true },
  });
}

export async function createCitizen(data: { name: string; email: string; passwordHash: string }) {
  try {
    return await prisma.user.create({
      data: { ...data, role: 'CITIZEN' },
      select: publicUserSelect,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Bu e-posta adresi zaten kayıtlı.');
    }
    // Prisma hatalari sorgu girdilerini icerebilir; parola ozetini loga tasima.
    throw new AppError(500, 'INTERNAL_ERROR', 'Kayıt oluşturulurken bir hata oluştu.');
  }
}

export async function createSession(userId: string, tokenHash: string, expiresAt: Date) {
  await prisma.session.create({ data: { userId, tokenHash, expiresAt } });
}

export async function revokeSession(tokenHash: string, revokedAt: Date) {
  await prisma.session.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt },
  });
}
