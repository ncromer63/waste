import { prisma } from '../../shared/db.ts';

export interface VoucherRow {
  id: string;
  code: string;
  partnerId: string | null;
  faceValueTry: number | null;
  expiresAt: Date | null;
  usedAt: Date | null;
  subscriberMask: string | null;
  offer: { type: string };
}

/** Iptal edilmemis anahtarlarin ozetine gore partner kimliklerini dondurur. */
export async function findPartnerKeysByHash(keyHash: string): Promise<Array<{ partnerId: string; keyHash: string }>> {
  return prisma.partnerKey.findMany({
    where: { keyHash, revokedAt: null },
    select: { partnerId: true, keyHash: true },
  });
}

export function findVoucherByCode(code: string): Promise<VoucherRow | null> {
  return prisma.redemption.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      partnerId: true,
      faceValueTry: true,
      expiresAt: true,
      usedAt: true,
      subscriberMask: true,
      offer: { select: { type: true } },
    },
  });
}

/** Tek kullanimlik: kosullu updateMany; etkilenen satir 1 ise kupon bu istekte kullanilmistir. */
export async function markVoucherUsed(
  code: string,
  partnerIds: readonly string[],
  now: Date,
): Promise<boolean> {
  const result = await prisma.redemption.updateMany({
    where: {
      code,
      partnerId: { in: [...partnerIds] },
      faceValueTry: { not: null },
      usedAt: null,
      expiresAt: { gt: now },
    },
    data: { usedAt: now },
  });
  return result.count === 1;
}
