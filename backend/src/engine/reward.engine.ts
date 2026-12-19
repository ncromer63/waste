import { assertCoefficient } from './guards.ts';
import type { Quality } from './types.ts';

/** P = floor(M x Kt x Kq). Ret icin 0. */
export function calculatePoints(
  weightKg: number,
  pointFactor: number,
  quality: Quality,
  multipliers: Record<Quality, number>,
): number {
  if (quality === 'rejected') return 0;
  const kt = assertCoefficient(pointFactor, 'point_factor');
  const kq = assertCoefficient(multipliers[quality], `quality_multipliers.${quality}`);
  // Kayan nokta hatasini onlemek icin kucuk tolerans: 2.8*10*1.2 = 33.599999...
  return Math.floor(weightKg * kt * kq + 1e-9);
}
