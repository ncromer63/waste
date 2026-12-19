import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db.ts';
import { AppError } from '../../shared/errors.ts';

const publicUserSelect = { id: true, name: true, email: true, role: true } as const;
export const MAX_SESSIONS_PER_USER = 10;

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

export async function revokeSession(tokenHash: string, revokedAt: Date) {
  await prisma.session.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt },
  });
}

/** Onceki oturumu iptal eder ve yeni oturumu ayni islemde acar. */
export async function rotateSession(input: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  previousTokenHash?: string;
  revokedAt: Date;
}) {
  await prisma.$transaction(async (tx) => {
    await tx.session.deleteMany({
      // Suresi gecmis ve daha once iptal edilmis oturumlar tabloda birikmez.
      where: { userId: input.userId, OR: [{ expiresAt: { lte: input.revokedAt } }, { revokedAt: { not: null } }] },
    });
    if (input.previousTokenHash) {
      await tx.session.updateMany({
        where: { tokenHash: input.previousTokenHash, revokedAt: null },
        data: { revokedAt: input.revokedAt },
      });
    }
    // Yeni oturuma yer ac: en yeni dokuz aktif oturum korunur.
    const oldestSessions = await tx.session.findMany({
      where: {
        userId: input.userId,
        revokedAt: null,
        expiresAt: { gt: input.revokedAt },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: MAX_SESSIONS_PER_USER - 1,
      select: { id: true },
    });
    if (oldestSessions.length > 0) {
      await tx.session.deleteMany({
        where: { id: { in: oldestSessions.map((session) => session.id) } },
      });
    }
    await tx.session.create({
      data: { userId: input.userId, tokenHash: input.tokenHash, expiresAt: input.expiresAt },
    });
  });
}
