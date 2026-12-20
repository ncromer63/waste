import type { LimitsCoefficients, PerUserLimits } from './types.ts';

// Kotuye kullanim sinirlari (ADR-0010). Saf fonksiyonlar: DB ve HTTP yok.
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;
const KG_DECIMALS = 1000;

export interface PeriodStarts {
  day: Date;
  week: Date;
  month: Date;
}

export interface UsedKg {
  day: number;
  week: number;
  month: number;
}

export interface PointedEntry {
  at: Date;
  pointedKg: number;
}

export interface PointAllocation {
  pointedKg: number;
  capped: boolean;
}

const roundKg = (kg: number): number => Math.round(kg * KG_DECIMALS) / KG_DECIMALS;

/** Yerel (sabit ofsetli) takvimin gun, ISO haftasi (pazartesi) ve ay baslangic anlari. */
export function periodStarts(now: Date, utcOffsetMinutes: number): PeriodStarts {
  const offsetMs = utcOffsetMinutes * MS_PER_MINUTE;
  const local = new Date(now.getTime() + offsetMs);
  const dayLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const sinceMonday = (local.getUTCDay() + 6) % 7;
  const monthLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1);
  return {
    day: new Date(dayLocal - offsetMs),
    week: new Date(dayLocal - sinceMonday * MS_PER_DAY - offsetMs),
    month: new Date(monthLocal - offsetMs),
  };
}

/** Donem baslangicindan beri puanlanan kg toplamlari. */
export function usedKgByPeriod(entries: readonly PointedEntry[], starts: PeriodStarts): UsedKg {
  const sumSince = (from: Date): number =>
    roundKg(entries.filter((e) => e.at >= from).reduce((acc, e) => acc + e.pointedKg, 0));
  return { day: sumSince(starts.day), week: sumSince(starts.week), month: sumSince(starts.month) };
}

export function remainingKg(used: UsedKg, limits: PerUserLimits): number {
  const left = Math.min(
    limits.maxPointKgPerDay - used.day,
    limits.maxPointKgPerWeek - used.week,
    limits.maxPointKgPerMonth - used.month,
  );
  return Math.max(0, roundKg(left));
}

/** puanlanan kg = min(dogrulanan, gunluk kalan, haftalik kalan, aylik kalan). */
export function allocatePointedKg(
  verifiedKg: number,
  used: UsedKg,
  limits: PerUserLimits,
): PointAllocation {
  const pointedKg = Math.min(verifiedKg, remainingKg(used, limits));
  return { pointedKg, capped: pointedKg < verifiedKg };
}

/** Tek teslim esigin ustundeyse ve gecerli not yoksa true. */
export function isReviewNoteMissing(
  verifiedKg: number,
  note: string | undefined,
  limits: LimitsCoefficients,
): boolean {
  if (verifiedKg <= limits.singleDepositReviewKg) return false;
  return (note?.trim().length ?? 0) < limits.reviewNoteMinChars;
}

/** Ayni gorevli ayni kullanicinin teslimini gunde esikten cok dogruladiysa true. */
export function isRepeatVerifyAnomaly(verifiedTodayCount: number, limits: LimitsCoefficients): boolean {
  return verifiedTodayCount > limits.operatorSameUserVerifyPerDay;
}
