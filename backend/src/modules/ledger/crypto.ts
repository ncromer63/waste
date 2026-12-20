import { createHash, createHmac, randomBytes, randomFillSync } from 'node:crypto';
import { z } from 'zod';

export const ZERO_HASH = '0'.repeat(64);
export type LedgerEventType = 'EARN' | 'REDEEM' | 'EXPIRE' | 'ADJUST';

export interface CanonicalEventPayload {
  v: 1;
  eventId: string;
  type: LedgerEventType;
  grams: number;
  points: number;
  coefficientVersion: string;
  day: string;
  nonce: string;
}

const canonicalSchema = z.object({
  v: z.literal(1),
  eventId: z.string().min(1),
  type: z.enum(['EARN', 'REDEEM', 'EXPIRE', 'ADJUST']),
  grams: z.number().int(),
  points: z.number().int(),
  coefficientVersion: z.string().min(1),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nonce: z.string().regex(/^[0-9a-f]{32}$/),
});

const ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** UTC gunu (YYYY-MM-DD). */
export function utcDayString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Gecerli YYYY-MM-DD takvim tarihi mi? */
export function isValidIsoDay(day: string): boolean {
  if (!ISO_DAY_RE.test(day)) return false;
  const parsed = new Date(`${day}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
}

/** Kullaniciya ozel 32 bayt rastgele HMAC anahtari (Prisma 6 Bytes ile uyumlu). */
export function generateUserKey() {
  const key = new Uint8Array(new ArrayBuffer(32));
  randomFillSync(key);
  return key;
}

/** 16 bayt rastgele kucuk harf hex nonce. */
export function generateNonce(): string {
  return randomBytes(16).toString('hex');
}

/** Defter olayi icin benzersiz kimlik. */
export function generateEventId(): string {
  return `evt_${randomBytes(12).toString('hex')}`;
}

/**
 * Taahhude giren sabit anahtar sirali JSON.
 * Ad, e-posta, userId, depositId ve nokta bilgisi ASLA yer almaz.
 */
export function canonical(payload: CanonicalEventPayload): string {
  if (!Number.isSafeInteger(payload.grams)) {
    throw new Error('canonical: grams tamsayi olmalidir.');
  }
  if (!Number.isSafeInteger(payload.points)) {
    throw new Error('canonical: points tamsayi olmalidir.');
  }
  return JSON.stringify({
    v: 1,
    eventId: payload.eventId,
    type: payload.type,
    grams: payload.grams,
    points: payload.points,
    coefficientVersion: payload.coefficientVersion,
    day: payload.day,
    nonce: payload.nonce,
  });
}

export function parseCanonical(raw: string): CanonicalEventPayload {
  const parsed: unknown = JSON.parse(raw);
  return canonicalSchema.parse(parsed);
}

/** commitment = hex(HMAC-SHA256(userKey, canonical)) (kucuk harf). */
export function computeCommitment(userKey: Uint8Array, canonicalJson: string): string {
  return createHmac('sha256', userKey).update(canonicalJson, 'utf8').digest('hex');
}

/**
 * Tek dogruluk kaynagi: hash = hex(SHA-256(utf8(prevHash + '|' + seq + '|' + type + '|' + commitment))).
 * Ilk olayin prevHash degeri 64 adet '0'dir. Tum hex kucuk harf.
 */
export function computeEventHash(
  prevHash: string,
  seq: number,
  type: LedgerEventType,
  commitment: string,
): string {
  return createHash('sha256')
    .update(`${prevHash}|${seq}|${type}|${commitment}`, 'utf8')
    .digest('hex');
}

export interface ChainEvent {
  seq: number;
  type: LedgerEventType;
  commitment: string;
  prevHash: string;
  hash: string;
}

export type ChainVerificationResult =
  | { valid: true }
  | { valid: false; brokenSeq: number; reason: string };

/** Defter zincirinin butunlugunu seq artan sirada dogrular; ilk bozuk seq'i raporlar. */
export function verifyChain(events: readonly ChainEvent[]): ChainVerificationResult {
  const sorted = [...events].sort((a, b) => a.seq - b.seq);
  let expectedPrev = ZERO_HASH;

  for (const event of sorted) {
    if (event.prevHash !== expectedPrev) {
      return {
        valid: false,
        brokenSeq: event.seq,
        reason: 'prevHash onceki olayin hash degeriyle eslesmiyor.',
      };
    }
    const recomputed = computeEventHash(event.prevHash, event.seq, event.type, event.commitment);
    if (event.hash !== recomputed) {
      return {
        valid: false,
        brokenSeq: event.seq,
        reason: 'hash yeniden hesaplanan degerle eslesmiyor.',
      };
    }
    expectedPrev = event.hash;
  }

  return { valid: true };
}
