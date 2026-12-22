import { describe, expect, it } from 'vitest';
import { toApiError } from './api.ts';
import { formatCo2e, formatDateTime, formatKg, formatKwh, formatPoints } from './format.ts';

describe('bicimlendirme', () => {
  it('Turkce ondalik ayirac', () => {
    expect(formatKg(2.8)).toBe('2,8 kg');
    expect(formatKg(2.345)).toBe('2,345 kg');
    expect(formatCo2e(1.6667)).toBe('1,67 kg CO₂e');
    expect(formatKwh(84.75)).toBe('84,8 kWh');
    expect(formatPoints(33)).toBe('33 WP');
  });

  it('gecersiz tarih dizgesini guvenli dondurur', () => {
    expect(formatDateTime('gecersiz')).toBe('gecersiz');
    expect(formatDateTime('2026-12-19T15:30:00.000Z').length).toBeGreaterThan(0);
  });
});

describe('API hata cevirisi', () => {
  it('tek tip hata govdesi', () => {
    const e = toApiError(409, { error: { code: 'DEPOSIT_ALREADY_VERIFIED', message: 'x' } });
    expect(e.code).toBe('DEPOSIT_ALREADY_VERIFIED');
    expect(e.status).toBe(409);
  });
  it('bozuk govde guvenli varsayilan', () => {
    expect(toApiError(500, null).code).toBe('HTTP_500');
  });
});
