// Birim donusum ve yuvarlama birim testleri
import { describe, expect, it } from 'vitest';
import { gToKg, kgToG, kwhToWh, m3ToL, whToKwh } from '../src/shared/units.ts';

const toMilliConverters: Array<[string, (value: number) => number]> = [
  ['kgToG', kgToG],
  ['m3ToL', m3ToL],
  ['kwhToWh', kwhToWh],
];

describe('units binde bir yuvarlama', () => {
  it.each(toMilliConverters)('%s: yarim birim 0.5005 yukari yuvarlanir -> 501', (_name, fn) => {
    expect(fn(0.5005)).toBe(501);
  });

  it.each(toMilliConverters)('%s: standart ve sinir degerler', (_name, fn) => {
    expect(fn(1.2344)).toBe(1234);
    expect(fn(1.2345)).toBe(1235);
    expect(fn(0)).toBe(0);
    expect(fn(50)).toBe(50_000);
  });

  it.each(toMilliConverters)('%s: negatif degerler bozulmaz', (_name, fn) => {
    expect(fn(-0.5005)).toBe(-501);
    expect(fn(-1.2344)).toBe(-1234);
    expect(fn(-50)).toBe(-50_000);
  });
});

describe('units geri donus', () => {
  it('gToKg gramdan kilograma doner', () => {
    expect(gToKg(0)).toBe(0);
    expect(gToKg(501)).toBe(0.501);
    expect(gToKg(kgToG(1.2345))).toBe(1.235);
    expect(gToKg(kgToG(50))).toBe(50);
  });

  it('whToKwh Wh degerinden kWh degerine doner', () => {
    expect(whToKwh(0)).toBe(0);
    expect(whToKwh(501)).toBe(0.501);
    expect(whToKwh(kwhToWh(1.2345))).toBe(1.235);
    expect(whToKwh(kwhToWh(50))).toBe(50);
  });
});
