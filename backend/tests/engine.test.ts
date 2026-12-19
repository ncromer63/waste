// WASTE Engine birim testleri (docs/TASKS.md E-01..E-05, C-03)
import { describe, expect, it } from 'vitest';
import { loadCoefficients } from '../src/config/coefficients.ts';
import {
  calculateAvoidedCo2eKg,
  calculateEnergyKwh,
  calculateMethaneM3,
  calculatePoints,
  estimateDeposit,
  EngineError,
} from '../src/engine/index.ts';

const c = loadCoefficients();
const mixed = c.climate.factors.food_waste_mixed;

describe('puan motoru', () => {
  it('E-01: 5 kg x 10 x iyi(1,2) = 60', () => {
    expect(calculatePoints(5, 10, 'good', c.quality_multipliers)).toBe(60);
  });
  it('E-02: ret = 0', () => {
    expect(calculatePoints(5, 10, 'rejected', c.quality_multipliers)).toBe(0);
  });
  it('kayan nokta: 2,8 kg x 10 x 1,2 = 33 (33,6 asagi yuvarlanir)', () => {
    expect(calculatePoints(2.8, 10, 'good', c.quality_multipliers)).toBe(33);
  });
});

describe('iklim motoru', () => {
  it('E-03: 100 kg karma gida atigi -> ~59,5 kg CO2e', () => {
    expect(calculateAvoidedCo2eKg(100, mixed, c.climate.short_ton_kg)).toBeCloseTo(59.52, 1);
  });
  it('E-05: faktor yoksa hata, sessiz varsayilan yok', () => {
    expect(() => calculateAvoidedCo2eKg(1, undefined, c.climate.short_ton_kg)).toThrow(EngineError);
  });
});

describe('enerji motoru', () => {
  it('E-04: 100 kg x 0,25 x 0,85 x 0,40 = 8,5 m3 -> 84,75 kWh', () => {
    const v = calculateMethaneM3(100, 0.25, 0.85, 0.4);
    expect(v).toBeCloseTo(8.5, 6);
    expect(calculateEnergyKwh(v, 9.97)).toBeCloseTo(84.745, 3);
  });
});

describe('estimateDeposit', () => {
  it('tum hesaplari ve katsayi surumunu dondurur', () => {
    const r = estimateDeposit(c, 'FRUIT_VEG', 2.8, 'good');
    expect(r.points).toBe(33);
    expect(r.co2eAvoidedKg).toBeCloseTo(1.667, 2);
    expect(r.coefficientVersion).toBe(c.version);
  });
  it('A-01: 0 veya 50 kg ustu reddedilir', () => {
    expect(() => estimateDeposit(c, 'FRUIT_VEG', 0, 'good')).toThrow(EngineError);
    expect(() => estimateDeposit(c, 'FRUIT_VEG', 50.1, 'good')).toThrow(EngineError);
  });
  it('bilinmeyen tur reddedilir', () => {
    expect(() => estimateDeposit(c, 'PLASTIC', 1, 'good')).toThrow(EngineError);
  });
});
