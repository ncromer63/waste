import { assertCoefficient } from './guards.ts';
import { EngineError } from './types.ts';
import type { ClimateFactor } from './types.ts';

/**
 * Onlenen emisyon (kg CO2e) = M_kg / shortTonKg x (F_depolama - F_biyogaz) x 1000
 * Faktorler MTCO2E / US short ton (EPA WARM v16). Sonuc tahmini potansiyeldir.
 */
export function calculateAvoidedCo2eKg(
  weightKg: number,
  factor: ClimateFactor | undefined,
  shortTonKg: number,
): number {
  if (!factor) {
    throw new EngineError('MISSING_COEFFICIENT', 'Iklim faktoru bulunamadi.');
  }
  const baseline = assertCoefficient(factor.landfill, 'climate.landfill');
  const alternative = assertCoefficient(
    factor.anaerobic_digestion_dry_curing,
    'climate.anaerobic_digestion_dry_curing',
  );
  const tonKg = assertCoefficient(shortTonKg, 'climate.short_ton_kg');
  return (weightKg / tonKg) * (baseline - alternative) * 1000;
}
