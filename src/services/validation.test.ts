import { describe, expect, it } from 'vitest';
import { estimatePoints } from '../features/deposits/estimate.ts';
import { parseWeight, validateAuth, validateReason } from './validation.ts';

describe('agirlik (A-01)', () => {
  it.each([
    ['2,8', 2.8],
    ['2.8', 2.8],
    [' 3 ', 3],
    ['0,001', 0.001],
    ['50', 50],
  ])('%s kabul edilir', (input, value) => {
    expect(parseWeight(input)).toEqual({ ok: true, value });
  });
  it.each(['', '0', '0,0', '-1', '50,001', '51', 'abc', '2,8kg', '1,2345', '1e1', ',5', 'NaN'])('"%s" reddedilir', (input) => {
    expect(parseWeight(input).ok).toBe(false);
  });
});

describe('ret gerekcesi (A-04)', () => {
  it('bosluk gerekce sayilmaz, sinirlar sozlesmeyle ayni', () => {
    expect(validateReason('     ')).not.toBeNull();
    expect(validateReason('ab')).not.toBeNull();
    expect(validateReason('abc')).toBeNull();
    expect(validateReason('a'.repeat(300))).toBeNull();
    expect(validateReason('a'.repeat(301))).not.toBeNull();
  });
});

describe('giris ve kayit', () => {
  const valid = { name: 'Ada', email: 'ada@ornek.com', password: 'Demo1234!' };
  it('gecerli kayit', () => expect(validateAuth('register', valid)).toEqual({}));
  it('kayitta kisa ad, parola ve bozuk e-posta', () => {
    expect(Object.keys(validateAuth('register', { name: ' A ', email: 'ada@', password: '1234567' })).sort()).toEqual([
      'email',
      'name',
      'password',
    ]);
  });
  it('giriste ad ve parola uzunlugu istenmez', () => {
    expect(validateAuth('login', { ...valid, name: '', password: 'x' })).toEqual({});
  });
});

describe('tahmini puan (T-51)', () => {
  it('sunucu katsayisiyla asagi yuvarlar', () => {
    expect(estimatePoints(3, 10)).toBe(30);
    expect(estimatePoints(2.85, 10)).toBe(28);
    expect(estimatePoints(0.05, 10)).toBe(0);
  });
  it('kayan nokta hatasi puan kaybettirmez', () => {
    expect(1.15 * 100).toBeLessThan(115);
    expect(estimatePoints(1.15, 100)).toBe(115);
  });
});
