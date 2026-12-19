import { EngineError } from './types.ts';

export function assertWeight(weightKg: number, maxKg: number): void {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > maxKg) {
    throw new EngineError('INVALID_WEIGHT', `Agirlik 0'dan buyuk ve en fazla ${maxKg} kg olmali.`);
  }
}

export function assertCoefficient(value: number | undefined, name: string): number {
  if (value === undefined || !Number.isFinite(value)) {
    throw new EngineError('MISSING_COEFFICIENT', `Katsayi eksik veya gecersiz: ${name}`);
  }
  return value;
}
