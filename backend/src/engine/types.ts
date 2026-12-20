// WASTE Engine tipleri. Engine saf fonksiyonlardan olusur: HTTP ve veritabanini bilmez.

export type Quality = 'good' | 'normal' | 'low' | 'rejected';

export interface ClimateFactor {
  landfill: number;
  anaerobic_digestion_dry_curing: number;
}

export interface WasteTypeCoefficients {
  code: string;
  name: string;
  point_factor: number;
  ts: number;
  vs: number;
  bmp: number;
  climate_factor_key: string;
}

export interface CollectionPriorityCoefficients {
  w_fill: number;
  w_wait: number;
  w_energy: number;
  high: number;
  medium: number;
  wait_cap_hours: number;
  energy_cap_kwh: number;
}

export type LoyaltyLevel = 'FIDAN' | 'FILIZ' | 'AGAC' | 'ORMAN';

export interface LoyaltyCoefficients {
  expiryMonths: number;
  levels: Record<LoyaltyLevel, number>;
  note: string;
}

export interface PerUserLimits {
  maxDepositsPerDay: number;
  maxPointKgPerDay: number;
  maxPointKgPerWeek: number;
  maxPointKgPerMonth: number;
}

export interface LimitsCoefficients {
  max_weight_kg: number;
  utcOffsetMinutes: number;
  singleDepositReviewKg: number;
  reviewNoteMinChars: number;
  operatorSameUserVerifyPerDay: number;
  perUser: PerUserLimits;
  note: string;
}

export interface Coefficients {
  version: string;
  climate: {
    short_ton_kg: number;
    source: string;
    source_url: string;
    factors: Record<string, ClimateFactor>;
    note: string;
  };
  energy: { methane_lhv_kwh_per_m3: number; note: string };
  quality_multipliers: Record<Quality, number>;
  waste_types: WasteTypeCoefficients[];
  limits: LimitsCoefficients;
  collection_priority: CollectionPriorityCoefficients;
  loyalty: LoyaltyCoefficients;
}

export interface DepositEstimate {
  points: number;
  co2eAvoidedKg: number;
  methaneM3: number;
  energyKwh: number;
  coefficientVersion: string;
  /** Puana esas alinan kg (gunluk/haftalik/aylik sinirdan sonra). */
  pointedKg: number;
}

export class EngineError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'EngineError';
  }
}
