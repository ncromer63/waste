import { createHash, timingSafeEqual } from 'node:crypto';
import { AppError } from '../../shared/errors.ts';
import { parseOutput } from '../../shared/output.ts';
import {
  findPartnerKeysByHash,
  findVoucherByCode,
  markVoucherUsed,
  type VoucherRow,
} from './repository.ts';
import { partnerVoucherOutSchema, type PartnerVoucherOut } from './schemas.ts';

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/** Ham anahtar saklanmaz; SHA-256 ozeti DB'dekiyle sabit sureli karsilastirilir. Gecersizse 401. */
export async function authenticatePartnerKey(rawKey: string | undefined): Promise<string[]> {
  if (!rawKey) throw new AppError(401, 'UNAUTHORIZED', 'Partner kimligi dogrulanamadi.');
  const digest = sha256(rawKey);
  const rows = await findPartnerKeysByHash(digest.toString('hex'));
  const matches = rows.filter((row) => {
    const stored = Buffer.from(row.keyHash, 'hex');
    return stored.length === digest.length && timingSafeEqual(stored, digest);
  });
  if (matches.length === 0) throw new AppError(401, 'UNAUTHORIZED', 'Partner kimligi dogrulanamadi.');
  return matches.map((row) => row.partnerId);
}

function toVoucherOut(row: VoucherRow, usedAt: Date): PartnerVoucherOut {
  return parseOutput(partnerVoucherOutSchema, {
    code: row.code,
    type: row.offer.type,
    faceValueTry: row.faceValueTry,
    ...(row.subscriberMask ? { subscriberMask: row.subscriberMask } : {}),
    usedAt: usedAt.toISOString(),
  });
}

function ownedBy(row: VoucherRow | null, partnerIds: readonly string[]): row is VoucherRow {
  return row !== null && row.faceValueTry !== null && row.partnerId !== null && partnerIds.includes(row.partnerId);
}

/** Basarisiz kullanimin nedenini siniflar: baska partnerin/bilinmeyen kod 404, kullanilmis 409, suresi dolmus 410. */
function classifyFailure(row: VoucherRow | null, partnerIds: readonly string[]): AppError {
  if (!ownedBy(row, partnerIds)) return new AppError(404, 'NOT_FOUND', 'Kupon bulunamadi.');
  if (row.usedAt !== null) return new AppError(409, 'VOUCHER_USED', 'Bu kupon daha once kullanilmistir.');
  return new AppError(410, 'VOUCHER_EXPIRED', 'Bu kuponun gecerlilik suresi dolmustur.');
}

export async function redeemVoucher(
  partnerIds: readonly string[],
  code: string,
  now: Date = new Date(),
): Promise<PartnerVoucherOut> {
  const used = await markVoucherUsed(code, partnerIds, now);
  const row = await findVoucherByCode(code);
  if (!used || !ownedBy(row, partnerIds)) throw classifyFailure(row, partnerIds);
  return toVoucherOut(row, now);
}
