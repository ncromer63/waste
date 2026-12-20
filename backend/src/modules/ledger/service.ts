import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { loadCoefficients } from '../../config/coefficients.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import { Errors } from '../../shared/errors.ts';
import { parseOutput } from '../../shared/output.ts';
import { gToKg, whToKwh } from '../../shared/units.ts';
import {
  canonical,
  computeCommitment,
  computeEventHash,
  generateEventId,
  generateNonce,
  isValidIsoDay,
  parseCanonical,
  utcDayString,
  ZERO_HASH,
  type LedgerEventType,
} from './crypto.ts';
import { merkleProof, merkleRoot } from './merkle.ts';
import {
  eraseUserAccount,
  findAllDailyRootDays,
  findAllDailyRootsAsc,
  findDailyRootByDay,
  findDailyRootsByDays,
  findDailyRootsDesc,
  findDistinctPastLedgerDays,
  findLastLedgerEvent,
  findLedgerEventByEventId,
  findLedgerEventsByDay,
  findLedgerEventsBySeqs,
  findLedgerSeqsByDays,
  findOrCreateUserKey,
  findOwnedTransactionByLedgerSeq,
  findPointTransactionsByLedgerSeqs,
  findUserReceiptTransactions,
  findVerifiedDepositsInRange,
  insertDailyRoot,
  insertLedgerEvent,
  type DailyRootRow,
} from './repository.ts';
import {
  publicStatOutSchema,
  receiptOutSchema,
  receiptPageOutSchema,
  transparencyDayOutSchema,
  transparencySummaryOutSchema,
  type PublicStatOut,
  type ReceiptOut,
  type ReceiptPageOut,
  type ReceiptSummaryOut,
  type TransparencyDayOut,
  type TransparencySummaryOut,
} from './schemas.ts';

const PRIVACY_PARTICIPANT_THRESHOLD = 5;
const MS_PER_DAY = 86_400_000;
const DEFAULT_PUBLIC_STATS_PATH = fileURLToPath(
  new URL('../../../../config/public-stats.json', import.meta.url),
);

const coefficients = loadCoefficients();

const round3 = (value: number): number => Math.round(value * 1000) / 1000;

export interface AppendLedgerEventInput {
  userId: string;
  type: LedgerEventType;
  points: number;
  grams: number;
  coefficientVersion: string;
  occurredAt?: Date;
}

export interface AppendLedgerEventResult {
  seq: number;
  eventId: string;
  hash: string;
  day: string;
}

/**
 * Ayni Prisma transaction icinde kullanicinin anahtarini olusturur/okur,
 * son seq'i okuyup zincire yeni LedgerEvent ekler ve seq/eventId dondurur.
 */
export async function appendEvent(
  tx: Prisma.TransactionClient,
  input: AppendLedgerEventInput,
): Promise<AppendLedgerEventResult> {
  const userKey = await findOrCreateUserKey(tx, input.userId);
  const last = await findLastLedgerEvent(tx);
  const prevHash = last ? last.hash : ZERO_HASH;
  const nextSeq = last ? last.seq + 1 : 1;

  const occurredAt = input.occurredAt ?? new Date();
  const day = utcDayString(occurredAt);
  const eventId = generateEventId();
  const nonce = generateNonce();
  const canonicalJson = canonical({
    v: 1,
    eventId,
    type: input.type,
    grams: input.grams,
    points: input.points,
    coefficientVersion: input.coefficientVersion,
    day,
    nonce,
  });

  const commitment = computeCommitment(userKey, canonicalJson);
  const hash = computeEventHash(prevHash, nextSeq, input.type, commitment);

  const created = await insertLedgerEvent(tx, {
    seq: nextSeq,
    eventId,
    type: input.type,
    commitment,
    prevHash,
    hash,
    day,
    canonical: canonicalJson,
    createdAt: occurredAt,
  });

  return {
    seq: created.seq,
    eventId: created.eventId,
    hash: created.hash,
    day: created.day,
  };
}

/**
 * Gecmis bir UTC gununu idempotent olarak muhurler ve DailyRoot dondurur.
 * Bugun (UTC) ve olay olmayan gunler muhurlenmez (null doner).
 */
export async function sealDay(day: string, now: Date = new Date()): Promise<DailyRootRow | null> {
  if (!isValidIsoDay(day)) return null;
  if (day >= utcDayString(now)) return null;

  const existing = await findDailyRootByDay(day);
  if (existing) return existing;

  const events = await findLedgerEventsByDay(day);
  if (events.length === 0) return null;

  const root = merkleRoot(events.map((e) => e.hash));
  const lastEvent = events[events.length - 1];
  if (!lastEvent) return null;

  const seqs = events.map((e) => e.seq);
  const linkedTransactions = await findPointTransactionsByLedgerSeqs(seqs);
  const participantCount = new Set(linkedTransactions.map((t) => t.userId)).size;

  let pointsEarned = 0;
  let pointsRedeemed = 0;
  let lastCoefficientVersion = coefficients.version;
  for (const ev of events) {
    const payload = parseCanonical(ev.canonical);
    lastCoefficientVersion = payload.coefficientVersion;
    if (ev.type === 'EARN') {
      pointsEarned += Math.max(0, payload.points);
    } else if (ev.type === 'REDEEM') {
      pointsRedeemed += Math.abs(payload.points);
    }
  }

  const dayStartUtc = new Date(`${day}T00:00:00.000Z`);
  const dayEndUtc = new Date(dayStartUtc.getTime() + MS_PER_DAY);
  const verifiedDeposits = await findVerifiedDepositsInRange(dayStartUtc, dayEndUtc);

  let verifiedWeightG = 0;
  let co2eAvoidedG = 0;
  let energyWh = 0;
  let includesDemoData = linkedTransactions.some((t) => t.user.isDemo);

  for (const dep of verifiedDeposits) {
    verifiedWeightG += dep.verifiedWeightG ?? 0;
    co2eAvoidedG += dep.co2eAvoidedG ?? 0;
    energyWh += dep.energyWh ?? 0;
    if (dep.isDemo) includesDemoData = true;
  }

  try {
    return await insertDailyRoot({
      day,
      root,
      eventCount: events.length,
      participantCount,
      verifiedKg: gToKg(verifiedWeightG),
      co2eAvoidedKg: gToKg(co2eAvoidedG),
      energyKwh: whToKwh(energyWh),
      pointsEarned,
      pointsRedeemed,
      lastSeq: lastEvent.seq,
      lastHash: lastEvent.hash,
      includesDemoData,
      coefficientVersion: lastCoefficientVersion,
      publishedAt: now,
    });
  } catch (error) {
    // Eszamanli iki istek ayni gunu muhurlerse mevcut kaydi dondur.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return findDailyRootByDay(day);
    }
    throw error;
  }
}

export async function sealUnsealedPastDays(now: Date = new Date()): Promise<void> {
  const today = utcDayString(now);
  const [eventDays, sealedDays] = await Promise.all([
    findDistinctPastLedgerDays(today),
    findAllDailyRootDays(),
  ]);
  const sealedSet = new Set(sealedDays.map((d) => d.day));
  for (const row of eventDays) {
    if (!sealedSet.has(row.day)) {
      await sealDay(row.day, now);
    }
  }
}

function toTransparencyDayOut(row: DailyRootRow): TransparencyDayOut {
  const suppressed = row.participantCount < PRIVACY_PARTICIPANT_THRESHOLD;
  return parseOutput(transparencyDayOutSchema, {
    date: row.day,
    suppressed,
    eventCount: suppressed ? null : row.eventCount,
    verifiedKg: suppressed ? null : round3(row.verifiedKg),
    co2eAvoidedKg: suppressed ? null : round3(row.co2eAvoidedKg),
    energyKwh: suppressed ? null : round3(row.energyKwh),
    pointsEarned: suppressed ? null : row.pointsEarned,
    pointsRedeemed: suppressed ? null : row.pointsRedeemed,
    merkleRoot: row.root,
    lastSeq: row.lastSeq,
    lastHash: row.lastHash,
    publishedAt: row.publishedAt.toISOString(),
    includesDemoData: row.includesDemoData,
    coefficientVersion: row.coefficientVersion,
  });
}

export async function listTransparencyDays(
  limit: number,
  now: Date = new Date(),
): Promise<TransparencyDayOut[]> {
  await sealUnsealedPastDays(now);
  const rows = await findDailyRootsDesc(limit);
  return rows.map(toTransparencyDayOut);
}

export async function getTransparencyDay(
  date: string,
  now: Date = new Date(),
): Promise<TransparencyDayOut> {
  if (!isValidIsoDay(date)) {
    throw Errors.notFound('Gunluk ozet');
  }
  const row = await sealDay(date, now);
  if (!row) {
    throw Errors.notFound('Gunluk ozet');
  }
  return toTransparencyDayOut(row);
}

export async function getTransparencySummary(
  now: Date = new Date(),
): Promise<TransparencySummaryOut> {
  await sealUnsealedPastDays(now);
  const roots = await findAllDailyRootsAsc();

  if (roots.length === 0) {
    return parseOutput(transparencySummaryOutSchema, {
      suppressed: true,
      days: 0,
      eventCount: null,
      verifiedKg: null,
      co2eAvoidedKg: null,
      energyKwh: null,
      lastSeq: null,
      lastHash: null,
      includesDemoData: false,
      coefficientVersion: coefficients.version,
    });
  }

  const seqRows = await findLedgerSeqsByDays(roots.map((r) => r.day));
  const linkedTransactions = await findPointTransactionsByLedgerSeqs(seqRows.map((s) => s.seq));
  const distinctLinkedUsers = new Set(linkedTransactions.map((t) => t.userId)).size;
  const maxDayParticipants = roots.reduce((max, r) => Math.max(max, r.participantCount), 0);
  // Silme sonrasinda muhurlu toplamlarin korunmasi icin en yuksek gunluk katilimci taban alinir.
  const effectiveParticipants = Math.max(distinctLinkedUsers, maxDayParticipants);
  const suppressed = effectiveParticipants < PRIVACY_PARTICIPANT_THRESHOLD;

  let eventCount = 0;
  let verifiedKg = 0;
  let co2eAvoidedKg = 0;
  let energyKwh = 0;
  let includesDemoData = false;
  let tipRoot = roots[0]!;

  for (const r of roots) {
    eventCount += r.eventCount;
    verifiedKg += r.verifiedKg;
    co2eAvoidedKg += r.co2eAvoidedKg;
    energyKwh += r.energyKwh;
    if (r.includesDemoData) includesDemoData = true;
    if (r.lastSeq >= tipRoot.lastSeq) tipRoot = r;
  }

  return parseOutput(transparencySummaryOutSchema, {
    suppressed,
    days: roots.length,
    eventCount: suppressed ? null : eventCount,
    verifiedKg: suppressed ? null : round3(verifiedKg),
    co2eAvoidedKg: suppressed ? null : round3(co2eAvoidedKg),
    energyKwh: suppressed ? null : round3(energyKwh),
    lastSeq: tipRoot.lastSeq,
    lastHash: tipRoot.lastHash,
    includesDemoData,
    coefficientVersion: tipRoot.coefficientVersion,
  });
}

export function listPublicStats(statsPath: string = DEFAULT_PUBLIC_STATS_PATH): PublicStatOut[] {
  let rawText: string;
  try {
    rawText = readFileSync(statsPath, 'utf8');
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return [];
    }
    throw error;
  }
  const parsed: unknown = JSON.parse(rawText);
  return parseOutput(z.array(publicStatOutSchema), parsed);
}

export async function listMyReceipts(
  user: AuthUser,
  cursor: string | undefined,
  limit: number,
): Promise<ReceiptPageOut> {
  const cursorSeq = cursor !== undefined ? Number.parseInt(cursor, 10) : undefined;
  const rows = await findUserReceiptTransactions(user.id, cursorSeq, limit + 1);
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;

  const seqs = pageRows
    .map((r) => r.ledgerSeq)
    .filter((seq): seq is number => seq !== null);
  const events = await findLedgerEventsBySeqs(seqs);
  const eventsBySeq = new Map(events.map((e) => [e.seq, e]));

  const days = [...new Set(events.map((e) => e.day))];
  const closedRoots = await findDailyRootsByDays(days);
  const closedDays = new Set(closedRoots.map((r) => r.day));

  const items: ReceiptSummaryOut[] = [];
  for (const row of pageRows) {
    if (row.ledgerSeq === null) continue;
    const ev = eventsBySeq.get(row.ledgerSeq);
    if (!ev) continue;
    items.push({
      eventId: ev.eventId,
      seq: ev.seq,
      type: ev.type as ReceiptSummaryOut['type'],
      points: row.amount,
      createdAt: ev.createdAt.toISOString(),
      day: ev.day,
      closed: closedDays.has(ev.day),
    });
  }

  const lastItem = items[items.length - 1];
  const nextCursor = hasMore && lastItem ? String(lastItem.seq) : null;
  return parseOutput(receiptPageOutSchema, { items, nextCursor });
}

export async function getMyReceipt(user: AuthUser, eventId: string): Promise<ReceiptOut> {
  const event = await findLedgerEventByEventId(eventId);
  if (!event) {
    throw Errors.notFound('Makbuz');
  }
  const owned = await findOwnedTransactionByLedgerSeq(user.id, event.seq);
  if (!owned) {
    // Baskasinin olayi varlik sizdirmadan 404 doner.
    throw Errors.notFound('Makbuz');
  }

  const dailyRoot = await findDailyRootByDay(event.day);
  let rootHex: string | null = null;
  let proof: Array<{ position: 'L' | 'R'; hash: string }> | null = null;

  if (dailyRoot) {
    const dayEvents = await findLedgerEventsByDay(event.day);
    const index = dayEvents.findIndex((e) => e.seq === event.seq);
    if (index >= 0) {
      rootHex = dailyRoot.root;
      proof = merkleProof(
        dayEvents.map((e) => e.hash),
        index,
      );
    }
  }

  return parseOutput(receiptOutSchema, {
    eventId: event.eventId,
    seq: event.seq,
    type: event.type,
    canonical: event.canonical,
    commitment: event.commitment,
    hash: event.hash,
    prevHash: event.prevHash,
    day: event.day,
    merkleRoot: rootHex,
    proof,
  });
}

export async function eraseMyAccount(user: AuthUser, now: Date = new Date()): Promise<void> {
  const eraseUuid = randomUUID();
  const randomPasswordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
  await eraseUserAccount({
    userId: user.id,
    anonymizedEmail: `erased-${eraseUuid}@invalid`,
    randomPasswordHash,
    anonRef: `erase-${eraseUuid}`,
    now,
  });
}
