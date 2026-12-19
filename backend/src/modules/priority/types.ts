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

/** C'nin engine'i gelince: (cap, loads, now) => calculateCollectionPriority(coefficients, cap, loads, now) */
export type CollectionPriorityCalculator = (
  capacityKg: number,
  loads: PendingTypeLoad[],
  now: Date,
) => PriorityResult;
