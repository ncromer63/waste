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

  it('K-01: gercek loadCoefficients collection_priority 7 alanini yukler', () => {
    const c = loadCoefficients();
    expect(c.collection_priority).toEqual({
      w_fill: 0.45,
      w_wait: 0.35,
      w_energy: 0.2,
      high: 75,
      medium: 45,
      wait_cap_hours: 48,
      energy_cap_kwh: 100,
    });
  });

  it('K-02: hatali collection_priority JSON dosyalari yuklenmez', () => {
    const c = loadCoefficients();
    const writeTemp = (payload: unknown): string => {
      const dir = mkdtempSync(join(tmpdir(), 'waste-'));
      const file = join(dir, 'c.json');
      writeFileSync(file, JSON.stringify(payload));
      return file;
    };

    const withoutPriority: Record<string, unknown> = { ...c };
    delete withoutPriority.collection_priority;
    expect(() => loadCoefficients(writeTemp(withoutPriority))).toThrow();

    const badWeightSum = {
      ...c,
      collection_priority: { ...c.collection_priority, w_fill: 0.5 },
    };
    expect(() => loadCoefficients(writeTemp(badWeightSum))).toThrow();

    const zeroWaitCap = {
      ...c,
      collection_priority: { ...c.collection_priority, wait_cap_hours: 0 },
    };
    expect(() => loadCoefficients(writeTemp(zeroWaitCap))).toThrow();
  });
});
