import { assertCoefficient } from './guards.ts';
import { EngineError } from './types.ts';
import type { Coefficients, LoyaltyCoefficients, LoyaltyLevel } from './types.ts';

export type NextLoyaltyLevel = Exclude<LoyaltyLevel, 'FIDAN'>;

export interface LoyaltyPointEntry {
  points: number;
  at: Date;
}

/**
 * Hicbir harcamanin dokunamadigi, kesin canli kazanc toplamlari (veritabani toplamindan gelir).
 * `expiringFirstAt`: dolacak grubun en eski kazanc zamani (dolum tarihi motorda hesaplanir).
 */
export interface LoyaltySettled {
  expiringPoints: number;
  expiringFirstAt: Date | null;
  steadyPoints: number;
}

export interface DateRange {
  from: Date;
  to: Date;
}

/** Veritabani sorgusunun hangi kazanc kumelerini tek tek, hangilerini toplamla alacagini soyler. */
export interface LoyaltyWindow {
  /** Bu tarihten eski kazanclar ne bakiyeye girer ne de harcama emer; sorgudan cikarilir. */
  deadBefore: Date;
  /** Dolum sinirina yakin kazanclar (ay sonu kirpmasi payi): tek tek okunur. */
  grayLive: DateRange;
  grayExpiring: DateRange;
  /** Kesin "30 gun icinde dolacak" bolge (iki uc dahil degil). */
  expiringRegion: { after: Date; before: Date };
  /** Bu tarihten yeni kazanclar kesin canli ve 30 gunden uzun omurlu (dahil degil). */
  steadyAfter: Date;
}

export interface LoyaltyInput {
  earns: readonly LoyaltyPointEntry[];
  spends: readonly LoyaltyPointEntry[];
  /** Verilirse bakiyeye eklenir; bu kazanclar earns icinde TEKRAR verilmemelidir. */
  settled?: LoyaltySettled;
  verifiedKg: number;
  now: Date;
  cfg: Coefficients;
}

export interface LoyaltyResult {
  balance: number;
  level: LoyaltyLevel;
  nextLevel: NextLoyaltyLevel | null;
  nextLevelKg: number | null;
  verifiedKg: number;
  expiringPoints: number;
  expiringAt: string | null;
  coefficientVersion: string;
}

const MS_PER_DAY = 86_400_000;
const EXPIRING_WINDOW_DAYS = 30;
// Ay sonu kirpmasi (31 -> 28 gun) dolum tarihini en fazla 3 gun oynatir; sinir bandi bunun iki katindan genis.
const BOUNDARY_SLACK_MS = 7 * MS_PER_DAY;

function assertValidDate(value: Date, name: string): number {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new EngineError('INVALID_DATE', `Gecersiz tarih: ${name}`);
  }
  return value.getTime();
}

function assertNonNegativeInt(value: number, name: string): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new EngineError('INVALID_POINTS', `Gecersiz puan degeri: ${name}`);
  }
  return value;
}

function assertLoyaltyCoefficients(loyalty: LoyaltyCoefficients | undefined): LoyaltyCoefficients {
  if (!loyalty) {
    throw new EngineError('MISSING_COEFFICIENT', 'Katsayi eksik veya gecersiz: loyalty');
  }
  const expiryMonths = assertCoefficient(loyalty.expiryMonths, 'loyalty.expiryMonths');
  if (!Number.isInteger(expiryMonths) || expiryMonths <= 0) {
    throw new EngineError('MISSING_COEFFICIENT', 'Katsayi eksik veya gecersiz: loyalty.expiryMonths');
  }
  const fidan = assertCoefficient(loyalty.levels?.FIDAN, 'loyalty.levels.FIDAN');
  const filiz = assertCoefficient(loyalty.levels?.FILIZ, 'loyalty.levels.FILIZ');
  const agac = assertCoefficient(loyalty.levels?.AGAC, 'loyalty.levels.AGAC');
  const orman = assertCoefficient(loyalty.levels?.ORMAN, 'loyalty.levels.ORMAN');
  if (fidan < 0 || fidan > filiz || filiz >= agac || agac >= orman) {
    throw new EngineError('MISSING_COEFFICIENT', 'Sadakat seviye esikleri artan sirada olmali.');
  }
  return {
    expiryMonths,
    levels: { FIDAN: fidan, FILIZ: filiz, AGAC: agac, ORMAN: orman },
    note: loyalty.note,
  };
}

function addMonthsUtc(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const day = date.getUTCDate();
  const targetYear = year + Math.floor(month / 12);
  const targetMonth = ((month % 12) + 12) % 12;
  const lastDayOfMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfMonth);
  return new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      clampedDay,
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds(),
    ),
  );
}

function resolveLevel(
  verifiedKg: number,
  levels: Record<LoyaltyLevel, number>,
): { level: LoyaltyLevel; nextLevel: NextLoyaltyLevel | null; nextLevelKg: number | null } {
  if (verifiedKg >= levels.ORMAN) {
    return { level: 'ORMAN', nextLevel: null, nextLevelKg: null };
  }
  if (verifiedKg >= levels.AGAC) {
    return { level: 'AGAC', nextLevel: 'ORMAN', nextLevelKg: levels.ORMAN };
  }
  if (verifiedKg >= levels.FILIZ) {
    return { level: 'FILIZ', nextLevel: 'AGAC', nextLevelKg: levels.AGAC };
  }
  return { level: 'FIDAN', nextLevel: 'FILIZ', nextLevelKg: levels.FILIZ };
}


/**
 * Sorgu penceresini planlar: eski olu kazanclari atar, harcamanin dokunamayacagi kazanclari toplama birakir.
 * `firstSpendAt`: kullanicinin en eski harcamasi (yoksa null). Sinir bantlari tek tek okunan guvenli paydir.
 */
export function planLoyaltyWindow(
  cfg: Coefficients,
  now: Date,
  firstSpendAt: Date | null,
): LoyaltyWindow {
  const { expiryMonths } = assertLoyaltyCoefficients(cfg.loyalty as LoyaltyCoefficients | undefined);
  const nowMs = assertValidDate(now, 'now');
  const back = (at: Date): number => addMonthsUtc(at, -expiryMonths).getTime();
  const live = back(now);
  const expiring = back(new Date(nowMs + EXPIRING_WINDOW_DAYS * MS_PER_DAY));
  const at = (ms: number): Date => new Date(ms);
  return {
    deadBefore: at(back(firstSpendAt ?? now) - BOUNDARY_SLACK_MS),
    grayLive: { from: at(live - BOUNDARY_SLACK_MS), to: at(live + BOUNDARY_SLACK_MS) },
    grayExpiring: { from: at(expiring - BOUNDARY_SLACK_MS), to: at(expiring + BOUNDARY_SLACK_MS) },
    expiringRegion: { after: at(live + BOUNDARY_SLACK_MS), before: at(expiring - BOUNDARY_SLACK_MS) },
    steadyAfter: at(expiring + BOUNDARY_SLACK_MS),
  };
}

function applySettled(
  settled: LoyaltySettled,
  loyaltyCfg: LoyaltyCoefficients,
): { points: number; expiringPoints: number; firstExpiryMs: number } {
  const expiringPoints = assertNonNegativeInt(settled.expiringPoints, 'settled.expiringPoints');
  const steady = assertNonNegativeInt(settled.steadyPoints, 'settled.steadyPoints');
  const firstAt = settled.expiringFirstAt;
  const firstExpiryMs =
    expiringPoints > 0 && firstAt
      ? addMonthsUtc(new Date(assertValidDate(firstAt, 'settled.expiringFirstAt')), loyaltyCfg.expiryMonths).getTime()
      : Number.POSITIVE_INFINITY;
  return { points: expiringPoints + steady, expiringPoints, firstExpiryMs };
}

/**
 * Sadakat bakiyesi (12 ay dolum + FIFO harcama), seviye rozeti ve 30 gun icinde dolacak puanlari hesaplar.
 * Saf fonksiyondur; HTTP ve veritabanini bilmez.
 */
export function computeLoyalty(input: LoyaltyInput): LoyaltyResult {
  const { earns, spends, verifiedKg, now, cfg } = input;
  const loyaltyCfg = assertLoyaltyCoefficients(cfg.loyalty as LoyaltyCoefficients | undefined);

  if (!Number.isFinite(verifiedKg) || verifiedKg < 0) {
    throw new EngineError('INVALID_WEIGHT', 'Dogrulanmis agirlik 0 veya daha buyuk sonlu bir sayi olmali.');
  }
  const nowMs = assertValidDate(now, 'now');

  const lots: Array<{ atMs: number; expiresAtMs: number; remaining: number }> = [];
  for (const earn of earns) {
    const points = assertNonNegativeInt(earn.points, 'earns.points');
    const atMs = assertValidDate(earn.at, 'earns.at');
    if (points === 0 || atMs > nowMs) continue;
    lots.push({
      atMs,
      expiresAtMs: addMonthsUtc(earn.at, loyaltyCfg.expiryMonths).getTime(),
      remaining: points,
    });
  }
  lots.sort((a, b) => a.atMs - b.atMs);

  const normalizedSpends: Array<{ atMs: number; points: number }> = [];
  for (const spend of spends) {
    const points = assertNonNegativeInt(spend.points, 'spends.points');
    const atMs = assertValidDate(spend.at, 'spends.at');
    if (points === 0 || atMs > nowMs) continue;
    normalizedSpends.push({ atMs, points });
  }
  normalizedSpends.sort((a, b) => a.atMs - b.atMs);

  for (const spend of normalizedSpends) {
    let toDeduct = spend.points;
    for (const lot of lots) {
      if (toDeduct <= 0) break;
      if (lot.remaining <= 0) continue;
      if (lot.atMs > spend.atMs) continue;
      if (lot.expiresAtMs <= spend.atMs) continue;
      const take = Math.min(lot.remaining, toDeduct);
      lot.remaining -= take;
      toDeduct -= take;
    }
  }

  let balance = 0;
  let expiringPoints = 0;
  let earliestExpiringMs = Number.POSITIVE_INFINITY;
  const expiringCutoffMs = nowMs + EXPIRING_WINDOW_DAYS * MS_PER_DAY;

  for (const lot of lots) {
    if (lot.remaining <= 0 || lot.expiresAtMs <= nowMs) continue;
    balance += lot.remaining;
    if (lot.expiresAtMs <= expiringCutoffMs) {
      expiringPoints += lot.remaining;
      if (lot.expiresAtMs < earliestExpiringMs) {
        earliestExpiringMs = lot.expiresAtMs;
      }
    }
  }

  if (input.settled) {
    const extra = applySettled(input.settled, loyaltyCfg);
    balance += extra.points;
    expiringPoints += extra.expiringPoints;
    earliestExpiringMs = Math.min(earliestExpiringMs, extra.firstExpiryMs);
  }

  const expiringAt =
    expiringPoints > 0 && Number.isFinite(earliestExpiringMs)
      ? new Date(earliestExpiringMs).toISOString()
      : null;

  const { level, nextLevel, nextLevelKg } = resolveLevel(verifiedKg, loyaltyCfg.levels);

  return {
    balance,
    level,
    nextLevel,
    nextLevelKg,
    verifiedKg,
    expiringPoints,
    expiringAt,
    coefficientVersion: cfg.version,
  };
}
