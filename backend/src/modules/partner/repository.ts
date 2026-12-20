import { prisma } from '../../shared/db.ts';

export interface VoucherRow {
  id: string;
  code: string;
  partnerId: string | null;
  faceValueTry: number | null;
  expiresAt: Date | null;
  usedAt: Date | null;
  subscriberHash: string | null;
  subscriberMask: string | null;
  offer: { type: string };
}

/** keyHash global tekildir: bir anahtar tek partnere aittir. Iptal edilmisse null. */
export async function findPartnerKeyByHash(keyHash: string): Promise<{ partnerId: string } | null> {
  const row = await prisma.partnerKey.findUnique({
    where: { keyHash },
    select: { partnerId: true, revokedAt: true },
  });
  return row && row.revokedAt === null ? { partnerId: row.partnerId } : null;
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
      subscriberHash: true,
      subscriberMask: true,
      offer: { select: { type: true } },
    },
  });
}

/**
 * Tek kullanimlik: kosullu updateMany; etkilenen satir 1 ise kupon bu istekte kullanilmistir.
 * subscriberHash verilirse (UTILITY_BILL) ayni atomik kosula girer.
 */
export async function markVoucherUsed(
  code: string,
  partnerId: string,
  now: Date,
  subscriberHash?: string,
): Promise<boolean> {
  const result = await prisma.redemption.updateMany({
    where: {
      code,
      partnerId,
      faceValueTry: { not: null },
      usedAt: null,
      expiresAt: { gt: now },
      ...(subscriberHash ? { subscriberHash } : {}),
    },
    data: { usedAt: now },
  });
  return result.count === 1;
}
