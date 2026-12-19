import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCoefficients } from '../src/config/coefficients.ts';

describe('katsayi dosyasi', () => {
  it('repo dosyasi gecerli ve kaynakli', () => {
    const c = loadCoefficients();
    expect(c.climate.source_url).toMatch(/^https:\/\/www\.epa\.gov\//);
    expect(c.waste_types.length).toBeGreaterThan(0);
  });

  it('iklim faktoru eksik tur varsa baslamaz', () => {
    const c = loadCoefficients();
    const broken = { ...c, waste_types: [{ ...c.waste_types[0]!, climate_factor_key: 'yok' }] };
    const dir = mkdtempSync(join(tmpdir(), 'waste-'));
    const file = join(dir, 'c.json');
    writeFileSync(file, JSON.stringify(broken));
    expect(() => loadCoefficients(file)).toThrow(/iklim faktoru yok/);
  });
});
