import { createHash, timingSafeEqual } from 'node:crypto';
import { AppError } from '../../shared/errors.ts';
import { parseOutput } from '../../shared/output.ts';
import { hashSubscriberRef } from '../rewards/subscriber.ts';
import {
  findPartnerKeyByHash,
  findVoucherByCode,
  markVoucherUsed,
  type VoucherRow,
} from './repository.ts';
import { partnerVoucherOutSchema, type PartnerVoucherOut } from './schemas.ts';

const notFound = (): AppError => new AppError(404, 'NOT_FOUND', 'Kupon bulunamadi.');

/** Ham anahtar saklanmaz; SHA-256 ozeti DB'dekiyle sabit sureli karsilastirilir. Gecersizse 401. */
export async function authenticatePartnerKey(rawKey: string | undefined): Promise<string> {
  if (!rawKey) throw new AppError(401, 'UNAUTHORIZED', 'Partner kimligi dogrulanamadi.');
  const digest = createHash('sha256').update(rawKey, 'utf8').digest();
  const row = await findPartnerKeyByHash(digest.toString('hex'));
  if (!row) throw new AppError(401, 'UNAUTHORIZED', 'Partner kimligi dogrulanamadi.');
  return row.partnerId;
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

function ownedBy(row: VoucherRow | null, partnerId: string): row is VoucherRow {
  return row !== null && row.faceValueTry !== null && row.partnerId === partnerId;
}

/** Basarisiz kullanimin nedenini siniflar: baska partnerin/bilinmeyen kod 404, kullanilmis 409, suresi dolmus 410. */
function classifyFailure(row: VoucherRow | null, partnerId: string): AppError {
  if (!ownedBy(row, partnerId)) return notFound();
  if (row.usedAt !== null) return new AppError(409, 'VOUCHER_USED', 'Bu kupon daha once kullanilmistir.');
  return new AppError(410, 'VOUCHER_EXPIRED', 'Bu kuponun gecerlilik suresi dolmustur.');
}

function sameHex(a: string | null, b: string): boolean {
  if (a === null) return false;
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * UTILITY_BILL kuponu abone numarasina baglidir: ref yoksa veya HMAC ozeti saklananla uyusmazsa
 * genel 404 (kuponun varligi sizdirilmaz). Diger turlerde ozet gerekmez (undefined).
 */
function requiredSubscriberHash(row: VoucherRow, subscriberRef: string | undefined): string | undefined {
  if (row.offer.type !== 'UTILITY_BILL') return undefined;
  if (subscriberRef === undefined) throw notFound();
  const hash = hashSubscriberRef(subscriberRef);
  if (!sameHex(row.subscriberHash, hash)) throw notFound();
  return hash;
}

export async function redeemVoucher(
  partnerId: string,
  code: string,
  subscriberRef: string | undefined,
  now: Date = new Date(),
): Promise<PartnerVoucherOut> {
  const row = await findVoucherByCode(code);
  if (!ownedBy(row, partnerId)) throw notFound();
  const hash = requiredSubscriberHash(row, subscriberRef);
  if (await markVoucherUsed(code, partnerId, now, hash)) return toVoucherOut(row, now);
  throw classifyFailure(await findVoucherByCode(code), partnerId);
}
