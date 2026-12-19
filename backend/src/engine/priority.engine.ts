import { calculateEnergyKwh, calculateMethaneM3 } from './energy.engine.ts';
import { assertCoefficient } from './guards.ts';
import { EngineError } from './types.ts';
import type { Coefficients, CollectionPriorityCoefficients } from './types.ts';

export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type PriorityLevelReason = 'SCORE' | 'FULL' | 'WAIT_CAP';

export interface PendingTypeLoad {
  wasteTypeCode: string;
  declaredWeightG: number;
  oldestCreatedAt: Date;
}

export interface PriorityResult {
  score: number;
  level: PriorityLevel;
  levelReason: PriorityLevelReason;
  components: { fill: number; wait: number; energy: number };
  coefficientVersion: string;
}

const MS_PER_HOUR = 3_600_000;

function clamp(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function assertDate(value: Date, name: string): number {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new EngineError('INVALID_DATE', `Gecersiz tarih: ${name}`);
  }
  return value.getTime();
}

function assertPositiveCap(value: number | undefined, name: string): number {
  const checked = assertCoefficient(value, name);
  if (checked <= 0) {
    throw new EngineError('MISSING_COEFFICIENT', `Katsayi eksik veya gecersiz: ${name}`);
  }
  return checked;
}

function assertPriorityCoefficients(
  cp: CollectionPriorityCoefficients | undefined,
): CollectionPriorityCoefficients {
  if (!cp) {
    throw new EngineError('MISSING_COEFFICIENT', 'Katsayi eksik veya gecersiz: collection_priority');
  }
  return {
    w_fill: assertCoefficient(cp.w_fill, 'collection_priority.w_fill'),
    w_wait: assertCoefficient(cp.w_wait, 'collection_priority.w_wait'),
    w_energy: assertCoefficient(cp.w_energy, 'collection_priority.w_energy'),
    high: assertCoefficient(cp.high, 'collection_priority.high'),
    medium: assertCoefficient(cp.medium, 'collection_priority.medium'),
    wait_cap_hours: assertPositiveCap(cp.wait_cap_hours, 'collection_priority.wait_cap_hours'),
    energy_cap_kwh: assertPositiveCap(cp.energy_cap_kwh, 'collection_priority.energy_cap_kwh'),
  };
}

/** Yuvarlama ve taban kurali tek yerde; E-09 bunu dogrudan sinar. */
export function priorityLevel(
  rawScore: number,
  fill: number,
  wait: number,
  t: { high: number; medium: number },
): { score: number; level: PriorityLevel; levelReason: PriorityLevelReason } {
  const score = Math.round(clamp(rawScore));
  const scoreLevel: PriorityLevel =
    score >= t.high ? 'HIGH' : score >= t.medium ? 'MEDIUM' : 'LOW';

  if (fill >= 100 && scoreLevel !== 'HIGH') {
    return { score, level: 'HIGH', levelReason: 'FULL' };
  }
  if (wait >= 100 && scoreLevel === 'LOW') {
    return { score, level: 'MEDIUM', levelReason: 'WAIT_CAP' };
  }
  return { score, level: scoreLevel, levelReason: 'SCORE' };
}

/**
 * Bir toplama noktasindaki bekleyen (PENDING) beyan yukune gore oncelik skorunu hesaplar.
 * S = w_fill * F + w_wait * T + w_energy * E (0-100); taban kurali skoru degistirmez, seviyeyi yukseltir.
 */
export function calculateCollectionPriority(
  coefficients: Coefficients,
  capacityKg: number,
  loads: PendingTypeLoad[],
  now: Date,
): PriorityResult {
  const cp = assertPriorityCoefficients(
    coefficients.collection_priority as CollectionPriorityCoefficients | undefined,
  );
  if (!Number.isFinite(capacityKg) || capacityKg <= 0) {
    throw new EngineError('INVALID_CAPACITY', "Kapasite 0'dan buyuk sonlu bir sayi olmali.");
  }
  const nowMs = assertDate(now, 'now');

  if (loads.length === 0) {
    return {
      score: 0,
      level: 'LOW',
      levelReason: 'SCORE',
      components: { fill: 0, wait: 0, energy: 0 },
      coefficientVersion: coefficients.version,
    };
  }

  let totalWeightG = 0;
  let totalEnergyKwh = 0;
  let oldestMs = Number.POSITIVE_INFINITY;

  for (const load of loads) {
    if (!Number.isSafeInteger(load.declaredWeightG) || load.declaredWeightG <= 0) {
      throw new EngineError(
        'INVALID_WEIGHT',
        "Beyan agirligi 0'dan buyuk guvenli bir tamsayi (gram) olmali.",
      );
    }
    const createdMs = assertDate(load.oldestCreatedAt, 'oldestCreatedAt');
    const wasteType = coefficients.waste_types.find((t) => t.code === load.wasteTypeCode);
    if (!wasteType) {
      throw new EngineError('UNKNOWN_WASTE_TYPE', `Bilinmeyen atik turu: ${load.wasteTypeCode}`);
    }

    totalWeightG += load.declaredWeightG;
    if (createdMs < oldestMs) oldestMs = createdMs;

    const methaneM3 = calculateMethaneM3(
      load.declaredWeightG / 1000,
      wasteType.ts,
      wasteType.vs,
      wasteType.bmp,
    );
    totalEnergyKwh += calculateEnergyKwh(methaneM3, coefficients.energy.methane_lhv_kwh_per_m3);
  }

  const pendingKg = totalWeightG / 1000;
  const fill = clamp((100 * pendingKg) / capacityKg);
  const waitHours = (nowMs - oldestMs) / MS_PER_HOUR;
  const wait = clamp((100 * waitHours) / cp.wait_cap_hours);
  const energy = clamp((100 * totalEnergyKwh) / cp.energy_cap_kwh);

  const rawScore = cp.w_fill * fill + cp.w_wait * wait + cp.w_energy * energy;
  const { score, level, levelReason } = priorityLevel(rawScore, fill, wait, {
    high: cp.high,
    medium: cp.medium,
  });

  return {
    score,
    level,
    levelReason,
    components: {
      fill: round1(fill),
      wait: round1(wait),
      energy: round1(energy),
    },
    coefficientVersion: coefficients.version,
  };
}
