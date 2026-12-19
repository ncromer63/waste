import { assertCoefficient } from './guards.ts';

/** V(CH4) [m3] = M x TS x VS x BMP. Teorik deger. */
export function calculateMethaneM3(weightKg: number, ts: number, vs: number, bmp: number): number {
  return (
    weightKg *
    assertCoefficient(ts, 'ts') *
    assertCoefficient(vs, 'vs') *
    assertCoefficient(bmp, 'bmp')
  );
}

/** E [kWh] = V(CH4) x H. Brut kimyasal enerji; elektrik degildir. */
export function calculateEnergyKwh(methaneM3: number, lhvKwhPerM3: number): number {
  return methaneM3 * assertCoefficient(lhvKwhPerM3, 'methane_lhv_kwh_per_m3');
}
