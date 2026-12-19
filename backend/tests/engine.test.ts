// WASTE Engine birim testleri (docs/TASKS.md E-01..E-05, C-03)
import { describe, expect, it } from 'vitest';
import { loadCoefficients } from '../src/config/coefficients.ts';
import {
  calculateAvoidedCo2eKg,
  calculateCollectionPriority,
  calculateEnergyKwh,
  calculateMethaneM3,
  calculatePoints,
  estimateDeposit,
  EngineError,
  priorityLevel,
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

const HOURS_MS = 3_600_000;

function expectEngineErrorCode(fn: () => unknown, code: string): void {
  let caught: unknown;
  try {
    fn();
  } catch (err) {
    caught = err;
  }
  expect(caught).toBeInstanceOf(EngineError);
  expect((caught as EngineError).code).toBe(code);
}

describe('toplama onceligi motoru', () => {
  const now = new Date('2026-12-19T12:00:00.000Z');
  const hoursAgo = (hours: number): Date => new Date(now.getTime() - hours * HOURS_MS);

  it('E-06: 100 kg kapasite, 60 kg FRUIT_VEG, 12 sa -> 46 MEDIUM SCORE', () => {
    const r = calculateCollectionPriority(
      c,
      100,
      [{ wasteTypeCode: 'FRUIT_VEG', declaredWeightG: 60_000, oldestCreatedAt: hoursAgo(12) }],
      now,
    );
    expect(r.components).toEqual({ fill: 60, wait: 25, energy: 50.8 });
    expect(r.score).toBe(46);
    expect(r.level).toBe('MEDIUM');
    expect(r.levelReason).toBe('SCORE');
    expect(r.coefficientVersion).toBe(c.version);
  });

  it('E-07: bekleyen teslim yok -> 0 LOW SCORE', () => {
    const r = calculateCollectionPriority(c, 100, [], now);
    expect(r).toEqual({
      score: 0,
      level: 'LOW',
      levelReason: 'SCORE',
      components: { fill: 0, wait: 0, energy: 0 },
      coefficientVersion: c.version,
    });
  });

  it('E-08: 80 kg kapasite, 50 kg FRUIT_VEG (60 sa) + 40 kg COFFEE (10 sa) -> 95 HIGH SCORE', () => {
    const r = calculateCollectionPriority(
      c,
      80,
      [
        { wasteTypeCode: 'FRUIT_VEG', declaredWeightG: 50_000, oldestCreatedAt: hoursAgo(60) },
        { wasteTypeCode: 'COFFEE', declaredWeightG: 40_000, oldestCreatedAt: hoursAgo(10) },
      ],
      now,
    );
    expect(r.components).toEqual({ fill: 100, wait: 100, energy: 76.3 });
    expect(r.score).toBe(95);
    expect(r.level).toBe('HIGH');
    expect(r.levelReason).toBe('SCORE');
    expect(r.coefficientVersion).toBe(c.version);
  });

  it('E-09: priorityLevel yuvarlama sinirlari (F ve T < 100)', () => {
    const thresholds = { high: c.collection_priority.high, medium: c.collection_priority.medium };
    expect(priorityLevel(74.6, 50, 50, thresholds)).toEqual({
      score: 75,
      level: 'HIGH',
      levelReason: 'SCORE',
    });
    expect(priorityLevel(74.4, 50, 50, thresholds)).toEqual({
      score: 74,
      level: 'MEDIUM',
      levelReason: 'SCORE',
    });
    expect(priorityLevel(44.6, 50, 50, thresholds)).toEqual({
      score: 45,
      level: 'MEDIUM',
      levelReason: 'SCORE',
    });
    expect(priorityLevel(44.4, 50, 50, thresholds)).toEqual({
      score: 44,
      level: 'LOW',
      levelReason: 'SCORE',
    });
  });

  it('E-10: hatali girdiler dogru EngineError kodu verir; gelecek tarih T = 0 olur', () => {
    const validLoad = {
      wasteTypeCode: 'FRUIT_VEG',
      declaredWeightG: 1000,
      oldestCreatedAt: hoursAgo(1),
    };

    expectEngineErrorCode(
      () => calculateCollectionPriority(c, 0, [validLoad], now),
      'INVALID_CAPACITY',
    );
    expectEngineErrorCode(
      () => calculateCollectionPriority(c, Number.NaN, [validLoad], now),
      'INVALID_CAPACITY',
    );

    for (const badWeight of [-1, 0, Number.NaN, 1.5]) {
      expectEngineErrorCode(
        () =>
          calculateCollectionPriority(
            c,
            100,
            [{ wasteTypeCode: 'FRUIT_VEG', declaredWeightG: badWeight, oldestCreatedAt: hoursAgo(1) }],
            now,
          ),
        'INVALID_WEIGHT',
      );
    }

    expectEngineErrorCode(
      () => calculateCollectionPriority(c, 100, [validLoad], new Date('invalid')),
      'INVALID_DATE',
    );
    expectEngineErrorCode(
      () =>
        calculateCollectionPriority(
          c,
          100,
          [{ wasteTypeCode: 'FRUIT_VEG', declaredWeightG: 1000, oldestCreatedAt: new Date('invalid') }],
          now,
        ),
      'INVALID_DATE',
    );

    expectEngineErrorCode(
      () =>
        calculateCollectionPriority(
          c,
          100,
          [{ wasteTypeCode: 'PLASTIC', declaredWeightG: 1000, oldestCreatedAt: hoursAgo(1) }],
          now,
        ),
      'UNKNOWN_WASTE_TYPE',
    );

    const missingCp = {
      ...c,
      collection_priority: undefined as unknown as (typeof c)['collection_priority'],
    };
    expectEngineErrorCode(
      () => calculateCollectionPriority(missingCp, 100, [validLoad], now),
      'MISSING_COEFFICIENT',
    );

    const zeroEnergyCap = {
      ...c,
      collection_priority: { ...c.collection_priority, energy_cap_kwh: 0 },
    };
    expectEngineErrorCode(
      () => calculateCollectionPriority(zeroEnergyCap, 100, [validLoad], now),
      'MISSING_COEFFICIENT',
    );

    const futureLoad = {
      wasteTypeCode: 'FRUIT_VEG',
      declaredWeightG: 10_000,
      oldestCreatedAt: new Date(now.getTime() + 5 * HOURS_MS),
    };
    const r = calculateCollectionPriority(c, 100, [futureLoad], now);
    expect(r.components.wait).toBe(0);
  });

  it('E-11: taban kurallari WAIT_CAP ve FULL seviyeyi yukseltir', () => {
    const waitCap = calculateCollectionPriority(
      c,
      200,
      [{ wasteTypeCode: 'FRUIT_VEG', declaredWeightG: 3_000, oldestCreatedAt: hoursAgo(48) }],
      now,
    );
    expect(waitCap.score).toBe(36);
    expect(waitCap.level).toBe('MEDIUM');
    expect(waitCap.levelReason).toBe('WAIT_CAP');
    expect(waitCap.coefficientVersion).toBe(c.version);

    const full = calculateCollectionPriority(
      c,
      80,
      [
        { wasteTypeCode: 'FRUIT_VEG', declaredWeightG: 50_000, oldestCreatedAt: now },
        { wasteTypeCode: 'COFFEE', declaredWeightG: 30_000, oldestCreatedAt: now },
      ],
      now,
    );
    expect(full.components.fill).toBe(100);
    expect(full.components.energy).toBe(67.8);
    expect(full.score).toBe(59);
    expect(full.level).toBe('HIGH');
    expect(full.levelReason).toBe('FULL');
    expect(full.coefficientVersion).toBe(c.version);
  });
});
