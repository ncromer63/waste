import { calculateAvoidedCo2eKg } from './climate.engine.ts';
import { calculateEnergyKwh, calculateMethaneM3 } from './energy.engine.ts';
import { assertWeight } from './guards.ts';
import { calculatePoints } from './reward.engine.ts';
import { EngineError } from './types.ts';
import type { Coefficients, DepositEstimate, Quality } from './types.ts';

export * from './types.ts';
export { calculatePoints, calculateAvoidedCo2eKg, calculateMethaneM3, calculateEnergyKwh };
export { calculateCollectionPriority, priorityLevel } from './priority.engine.ts';
export type {
  PendingTypeLoad,
  PriorityLevel,
  PriorityLevelReason,
  PriorityResult,
} from './priority.engine.ts';
export {
  allocatePointedKg,
  isRepeatVerifyAnomaly,
  isReviewNoteMissing,
  periodStarts,
  remainingKg,
  usedKgByPeriod,
} from './limits.engine.ts';
export type { PeriodStarts, PointAllocation, PointedEntry, UsedKg } from './limits.engine.ts';
export { computeLoyalty, planLoyaltyWindow } from './loyalty.engine.ts';
export type {
  DateRange,
  LoyaltyInput,
  LoyaltySettled,
  LoyaltyWindow,
  LoyaltyPointEntry,
  LoyaltyResult,
  NextLoyaltyLevel,
} from './loyalty.engine.ts';

/** Dogrulanmis bir teslim icin tum hesaplari tek yerde yapar. */
export function estimateDeposit(
  coefficients: Coefficients,
  wasteTypeCode: string,
  verifiedWeightKg: number,
  quality: Quality,
  pointedKg: number = verifiedWeightKg,
): DepositEstimate {
  assertWeight(verifiedWeightKg, coefficients.limits.max_weight_kg);
  if (!Number.isFinite(pointedKg) || pointedKg < 0 || pointedKg > verifiedWeightKg) {
    throw new EngineError('INVALID_WEIGHT', 'Puanlanan agirlik 0 ile dogrulanan agirlik arasinda olmali.');
  }
  const type = coefficients.waste_types.find((t) => t.code === wasteTypeCode);
  if (!type) throw new EngineError('UNKNOWN_WASTE_TYPE', `Bilinmeyen atik turu: ${wasteTypeCode}`);

  const methaneM3 = calculateMethaneM3(verifiedWeightKg, type.ts, type.vs, type.bmp);
  return {
    points: calculatePoints(pointedKg, type.point_factor, quality, coefficients.quality_multipliers),
    co2eAvoidedKg: calculateAvoidedCo2eKg(
      verifiedWeightKg,
      coefficients.climate.factors[type.climate_factor_key],
      coefficients.climate.short_ton_kg,
    ),
    methaneM3,
    energyKwh: calculateEnergyKwh(methaneM3, coefficients.energy.methane_lhv_kwh_per_m3),
    coefficientVersion: coefficients.version,
    pointedKg,
  };
}
