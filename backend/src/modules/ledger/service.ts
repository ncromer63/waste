import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { loadCoefficients } from '../../config/coefficients.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import { AppError, Errors } from '../../shared/errors.ts';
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
  findOrCreateUserKey,
  findOwnedTransactionByLedgerSeq,
  findPointTransactionsByLedgerSeqs,
  findUserReceiptTransactions,
  insertDailyRoot,
  insertLedgerEvent,
  runLedgerTransaction,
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
export const SEAL_GRACE_MS = 5 * 60 * 1000;
const MS_PER_DAY = 86_400_000;
const DEFAULT_PUBLIC_STATS_PATH = fileURLToPath(
  new URL('../../../../config/public-stats.json', import.meta.url),
);

const coefficients = loadCoefficients();

/**
 * Defterin "surumu": olay eklenince ya da gun muhurlenince artar. Girissiz seffaflik onbellekleri
 * bu sayac degisince gecersiz olur (surec ici; cok surecli kurulumda TTL ust sinirdir).
 */
let ledgerGeneration = 0;
export const getLedgerGeneration = (): number => ledgerGeneration;
const bumpLedgerGeneration = (): void => {
  ledgerGeneration += 1;
};

const round3 = (value: number): number => Math.round(value * 1000) / 1000;

export interface AppendLedgerEventInput {
  userId: string;
  type: LedgerEventType;
  points: number;
  grams: number;
  coefficientVersion: string;
  /** Is kurali zamani; defterin gununu ve yazim zamanini belirlemez. */
  occurredAt?: Date;
  co2eAvoidedG?: number;
  energyWh?: number;
  isDemo?: boolean;
  /**
   * YALNIZ seed/bakim: olayi gecmis (UTC) bir gune yazar. Istek yollari (waste verify, rewards redeem)
   * bunu KULLANMAZ; gun her zaman yazim anindan alinir. Muhurlenmis gun ya da uretimde reddedilir.
   */
  backfillDay?: string;
}

export interface AppendLedgerEventResult {
  seq: number;
  eventId: string;
  hash: string;
  day: string;
}

/** Olayin gunu: normalde yazim ani; yalniz seed/bakim icin acik gecmis gun (uretimde kapali). */
function resolveEventDay(input: AppendLedgerEventInput): { writtenAt: Date; day: string } {
  const now = new Date();
  const backfill = input.backfillDay;
  if (backfill === undefined) return { writtenAt: now, day: utcDayString(now) };
  if (process.env.NODE_ENV === 'production') {
    throw new AppError(500, 'LEDGER_BACKFILL_FORBIDDEN', 'Gecmis gune yazim uretimde kapali.');
  }
  if (!isValidIsoDay(backfill) || backfill >= utcDayString(now)) {
    throw new AppError(400, 'LEDGER_BACKFILL_INVALID', 'Gecmis gun gecerli bir gecmis UTC gunu olmali.');
  }
  return { writtenAt: input.occurredAt ?? new Date(`${backfill}T12:00:00.000Z`), day: backfill };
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
  const owner = await tx.user.findUniqueOrThrow({ where: { id: input.userId }, select: { isDemo: true } });
  const last = await findLastLedgerEvent(tx);
  const prevHash = last ? last.hash : ZERO_HASH;
  const nextSeq = last ? last.seq + 1 : 1;

  const { writtenAt, day } = resolveEventDay(input);
  if (await tx.dailyRoot.findUnique({ where: { day }, select: { day: true } })) {
    throw new AppError(409, 'LEDGER_DAY_SEALED', 'Muhurlenmis gune olay eklenemez.');
  }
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

  bumpLedgerGeneration();
  const created = await insertLedgerEvent(tx, {
    seq: nextSeq,
    eventId,
    type: input.type,
    commitment,
    prevHash,
    hash,
    day,
    canonical: canonicalJson,
    co2eAvoidedG: input.type === 'EARN' ? input.co2eAvoidedG ?? 0 : 0,
    energyWh: input.type === 'EARN' ? input.energyWh ?? 0 : 0,
    isDemo: owner.isDemo || (input.isDemo ?? false),
    createdAt: writtenAt,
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
  if (now.getTime() < Date.parse(`${day}T00:00:00.000Z`) + MS_PER_DAY + SEAL_GRACE_MS) return null;

  let createdNow = false;
  const sealed = await runLedgerTransaction(async (tx) => {
    createdNow = false;
    const existing = await findDailyRootByDay(day, tx);
    if (existing) return existing;

    const events = await findLedgerEventsByDay(day, undefined, tx);
    if (events.length === 0) return null;

    const root = merkleRoot(events.map((e) => e.hash));
    const lastEvent = events[events.length - 1];
    if (!lastEvent) return null;

    const seqs = events.map((e) => e.seq);
    const linkedTransactions = await findPointTransactionsByLedgerSeqs(seqs, tx);
    const participantCount = new Set(linkedTransactions.map((t) => t.userId)).size;

    let verifiedWeightG = 0;
    let co2eAvoidedG = 0;
    let energyWh = 0;
    let pointsEarned = 0;
    let pointsRedeemed = 0;
    let lastCoefficientVersion = coefficients.version;
    for (const ev of events) {
      const payload = parseCanonical(ev.canonical);
      lastCoefficientVersion = payload.coefficientVersion;
      if (ev.type === 'EARN') {
        verifiedWeightG += payload.grams;
        co2eAvoidedG += ev.co2eAvoidedG;
        energyWh += ev.energyWh;
        pointsEarned += Math.max(0, payload.points);
      } else if (ev.type === 'REDEEM') {
        pointsRedeemed += Math.abs(payload.points);
      }
    }

    const includesDemoData = events.some((e) => e.isDemo) || linkedTransactions.some((t) => t.user.isDemo);

    createdNow = true;
    return insertDailyRoot({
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
    }, tx);
  });
  if (createdNow) bumpLedgerGeneration();
  return sealed;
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
    lastSeq: suppressed ? null : row.lastSeq,
    lastHash: suppressed ? null : row.lastHash,
    publishedAt: row.publishedAt.toISOString(),
    includesDemoData: row.includesDemoData,
    coefficientVersion: row.coefficientVersion,
  });
}

/**
 * `sealOnRequest`: true ise (varsayilan) okuma yolu bekleyen gunleri muhurler; sunucu arka plan
 * muhurleyiciyle (sealer.ts) calisirken false verilir ve istek yolu yalniz okur.
 */
export interface TransparencyReadOptions {
  sealOnRequest?: boolean;
}

export async function listTransparencyDays(
  limit: number,
  now: Date = new Date(),
  { sealOnRequest = true }: TransparencyReadOptions = {},
): Promise<TransparencyDayOut[]> {
  if (sealOnRequest) await sealUnsealedPastDays(now);
  const rows = await findDailyRootsDesc(limit);
  return rows.map(toTransparencyDayOut);
}

export async function getTransparencyDay(
  date: string,
  now: Date = new Date(),
  { sealOnRequest = true }: TransparencyReadOptions = {},
): Promise<TransparencyDayOut> {
  if (!isValidIsoDay(date)) {
    throw Errors.notFound('Gunluk ozet');
  }
  const row = sealOnRequest ? await sealDay(date, now) : await findDailyRootByDay(date);
  if (!row) {
    throw Errors.notFound('Gunluk ozet');
  }
  return toTransparencyDayOut(row);
}

export async function getTransparencySummary(
  now: Date = new Date(),
  { sealOnRequest = true }: TransparencyReadOptions = {},
): Promise<TransparencySummaryOut> {
  if (sealOnRequest) await sealUnsealedPastDays(now);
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

  const visibleRoots = roots.filter((r) => r.participantCount >= PRIVACY_PARTICIPANT_THRESHOLD);
  // Her acik gun zaten >=5 farkli katilimci icerir; tekrar kisi/olay sorgusu gerekmez.
  const suppressed = visibleRoots.length === 0;

  let eventCount = 0;
  let verifiedKg = 0;
  let co2eAvoidedKg = 0;
  let energyKwh = 0;
  let includesDemoData = false;
  let tipRoot: DailyRootRow | undefined;

  for (const r of visibleRoots) {
    eventCount += r.eventCount;
    verifiedKg += r.verifiedKg;
    co2eAvoidedKg += r.co2eAvoidedKg;
    energyKwh += r.energyKwh;
    if (r.includesDemoData) includesDemoData = true;
    if (!tipRoot || r.lastSeq >= tipRoot.lastSeq) tipRoot = r;
  }

  return parseOutput(transparencySummaryOutSchema, {
    suppressed,
    days: roots.length,
    eventCount: suppressed ? null : eventCount,
    verifiedKg: suppressed ? null : round3(verifiedKg),
    co2eAvoidedKg: suppressed ? null : round3(co2eAvoidedKg),
    energyKwh: suppressed ? null : round3(energyKwh),
    lastSeq: tipRoot?.lastSeq ?? null,
    lastHash: tipRoot?.lastHash ?? null,
    includesDemoData,
    coefficientVersion: tipRoot?.coefficientVersion ?? coefficients.version,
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
    const dayEvents = await findLedgerEventsByDay(event.day, dailyRoot.lastSeq);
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
  await eraseUserAccount({
    userId: user.id,
    anonymizedEmail: `erased-${eraseUuid}@invalid`,
    anonRef: `erase-${eraseUuid}`,
    now,
  });
}
