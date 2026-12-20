import { createHmac, hkdfSync } from 'node:crypto';
import { AppError } from '../../shared/errors.ts';

const MIN_SECRET_LEN = 32;
const HKDF_LABEL = 'subscriber';
const VISIBLE_DIGITS = 4;

/** AUTH_SECRET'tan HKDF ile "subscriber" etiketli ayri bir anahtar turetir; AUTH_SECRET'in kendisi kullanilmaz. */
export function deriveSubscriberKey(authSecret: string | undefined = process.env.AUTH_SECRET): Buffer {
  if (!authSecret || authSecret.length < MIN_SECRET_LEN) {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Abone numarasi islemi su an kullanilamiyor.');
  }
  return Buffer.from(hkdfSync('sha256', authSecret, Buffer.alloc(0), HKDF_LABEL, 32));
}

/** Duz abone numarasi saklanmaz; yalniz HMAC-SHA256 ozeti tutulur. */
export function hashSubscriberRef(ref: string, key: Buffer = deriveSubscriberKey()): string {
  return createHmac('sha256', key).update(ref, 'utf8').digest('hex');
}

/** Son 4 hane disinda her sey maskelenir: "****1234". */
export function maskSubscriberRef(ref: string): string {
  return `****${ref.slice(-VISIBLE_DIGITS)}`;
}
