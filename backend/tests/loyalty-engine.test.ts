import { describe, expect, it } from 'vitest';
import { loadCoefficients } from '../src/config/coefficients.ts';
import { computeLoyalty, EngineError } from '../src/engine/index.ts';

const cfg = loadCoefficients();

describe('T-115: sadakat motoru (loyalty.engine.ts)', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');

  it('seviye esikleri (FIDAN / FILIZ / AGAC / ORMAN) dogrulanmis kg degerine gore belirlenir', () => {
    const fidan = computeLoyalty({ earns: [], spends: [], verifiedKg: 0, now, cfg });
    expect(fidan.level).toBe('FIDAN');
    expect(fidan.nextLevel).toBe('FILIZ');
    expect(fidan.nextLevelKg).toBe(25);
    expect(fidan.coefficientVersion).toBe(cfg.version);

    const belowFiliz = computeLoyalty({ earns: [], spends: [], verifiedKg: 24.99, now, cfg });
    expect(belowFiliz.level).toBe('FIDAN');
    expect(belowFiliz.nextLevel).toBe('FILIZ');

    const filiz = computeLoyalty({ earns: [], spends: [], verifiedKg: 25, now, cfg });
    expect(filiz.level).toBe('FILIZ');
    expect(filiz.nextLevel).toBe('AGAC');
    expect(filiz.nextLevelKg).toBe(100);

    const agac = computeLoyalty({ earns: [], spends: [], verifiedKg: 100, now, cfg });
    expect(agac.level).toBe('AGAC');
    expect(agac.nextLevel).toBe('ORMAN');
    expect(agac.nextLevelKg).toBe(500);

    const orman = computeLoyalty({ earns: [], spends: [], verifiedKg: 500, now, cfg });
    expect(orman.level).toBe('ORMAN');
    expect(orman.nextLevel).toBeNull();
    expect(orman.nextLevelKg).toBeNull();
  });

  it('12 ay dolum: 12 aydan eski kazanilan puanlar bakiyeye girmez', () => {
    const expiredEarn = { points: 200, at: new Date('2025-12-19T12:00:00.000Z') };
    const exactBoundary = { points: 100, at: new Date('2025-12-20T12:00:00.000Z') };
    const activeEarn = { points: 150, at: new Date('2026-06-01T12:00:00.000Z') };

    const result = computeLoyalty({
      earns: [expiredEarn, exactBoundary, activeEarn],
      spends: [],
      verifiedKg: 10,
      now,
      cfg,
    });

    expect(result.balance).toBe(150);
    expect(result.expiringPoints).toBe(0);
    expect(result.expiringAt).toBeNull();
  });

  it('FIFO harcama: once en eski gecerli puandan duser; dolmus puandan dusmez', () => {
    const veryOldExpired = { points: 100, at: new Date('2025-01-01T00:00:00.000Z') }; // 2026-01-01'de doldu
    const expiringSoon = { points: 120, at: new Date('2026-01-05T00:00:00.000Z') }; // 2027-01-05'te dolacak (16 gun)
    const newer = { points: 300, at: new Date('2026-08-01T00:00:00.000Z') }; // 2027-08-01'de dolacak

    // 2026-09-01 harcamasi: veryOldExpired zaten dolmus -> expiringSoon'dan 80 duser (40 kalir)
    const result = computeLoyalty({
      earns: [newer, veryOldExpired, expiringSoon],
      spends: [{ points: 80, at: new Date('2026-09-01T00:00:00.000Z') }],
      verifiedKg: 30,
      now,
      cfg,
    });

    expect(result.balance).toBe(340);
    expect(result.expiringPoints).toBe(40);
    expect(result.expiringAt).toBe('2027-01-05T00:00:00.000Z');
  });

  it('30 gun icinde birden fazla dolacak lot toplami ve en yakin expiringAt doner', () => {
    const lot1 = { points: 50, at: new Date('2025-12-25T10:00:00.000Z') }; // 2026-12-25 (5 gun)
    const lot2 = { points: 75, at: new Date('2026-01-10T10:00:00.000Z') }; // 2027-01-10 (21 gun)
    const lot3 = { points: 200, at: new Date('2026-02-01T10:00:00.000Z') }; // 2027-02-01 (43 gun)

    const result = computeLoyalty({
      earns: [lot3, lot2, lot1],
      spends: [],
      verifiedKg: 5,
      now,
      cfg,
    });

    expect(result.balance).toBe(325);
    expect(result.expiringPoints).toBe(125);
    expect(result.expiringAt).toBe('2026-12-25T10:00:00.000Z');
  });

  it('gecersiz girdiler EngineError firlatir', () => {
    expect(() =>
      computeLoyalty({ earns: [], spends: [], verifiedKg: -1, now, cfg }),
    ).toThrow(EngineError);
    expect(() =>
      computeLoyalty({ earns: [], spends: [], verifiedKg: 1, now: new Date('invalid'), cfg }),
    ).toThrow(EngineError);
    expect(() =>
      computeLoyalty({
        earns: [{ points: -10, at: now }],
        spends: [],
        verifiedKg: 1,
        now,
        cfg,
      }),
    ).toThrow(EngineError);
  });
});
