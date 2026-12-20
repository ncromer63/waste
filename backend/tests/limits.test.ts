import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadCoefficients } from '../src/config/coefficients.ts';
import {
  allocatePointedKg,
  estimateDeposit,
  isRepeatVerifyAnomaly,
  isReviewNoteMissing,
  periodStarts,
  usedKgByPeriod,
} from '../src/engine/index.ts';

const coefficients = loadCoefficients();
const { limits } = coefficients;

describe('limits engine (saf fonksiyonlar)', () => {
  it('periodStarts: Istanbul gunu, ISO haftasi (pazartesi) ve ay baslangici', () => {
    // 2026-12-20 Pazar 22:30 UTC = 2026-12-21 Pazartesi 01:30 (+03)
    const s = periodStarts(new Date('2026-12-20T22:30:00Z'), limits.utcOffsetMinutes);
    expect(s.day.toISOString()).toBe('2026-12-20T21:00:00.000Z');
    expect(s.week.toISOString()).toBe('2026-12-20T21:00:00.000Z');
    expect(s.month.toISOString()).toBe('2026-11-30T21:00:00.000Z');
    // 2026-12-20 Pazar 10:00 UTC: hafta bir onceki pazartesi basladi
    const sun = periodStarts(new Date('2026-12-20T10:00:00Z'), limits.utcOffsetMinutes);
    expect(sun.week.toISOString()).toBe('2026-12-13T21:00:00.000Z');
  });

  it('usedKgByPeriod yalniz donem icindeki kayitlari toplar', () => {
    const starts = periodStarts(new Date('2026-12-17T09:00:00Z'), limits.utcOffsetMinutes);
    const used = usedKgByPeriod(
      [
        { at: new Date('2026-12-17T05:00:00Z'), pointedKg: 2 },
        { at: new Date('2026-12-15T05:00:00Z'), pointedKg: 3 },
        { at: new Date('2026-12-02T05:00:00Z'), pointedKg: 4 },
        { at: new Date('2026-11-20T05:00:00Z'), pointedKg: 99 },
      ],
      starts,
    );
    expect(used).toEqual({ day: 2, week: 5, month: 9 });
  });

  it('allocatePointedKg: min(dogrulanan, gunluk, haftalik, aylik kalan)', () => {
    const lim = limits.perUser;
    expect(allocatePointedKg(12, { day: 0, week: 0, month: 0 }, lim)).toEqual({ pointedKg: 10, capped: true });
    expect(allocatePointedKg(4, { day: 0, week: 0, month: 0 }, lim)).toEqual({ pointedKg: 4, capped: false });
    expect(allocatePointedKg(8, { day: 0, week: 30, month: 30 }, lim)).toEqual({ pointedKg: 5, capped: true });
    expect(allocatePointedKg(8, { day: 0, week: 0, month: 98 }, lim)).toEqual({ pointedKg: 2, capped: true });
    expect(allocatePointedKg(3, { day: 10, week: 10, month: 10 }, lim)).toEqual({ pointedKg: 0, capped: true });
  });

  it('esik ustu not ve tekrar dogrulama anomalisi', () => {
    expect(isReviewNoteMissing(8, undefined, limits)).toBe(false);
    expect(isReviewNoteMissing(8.1, undefined, limits)).toBe(true);
    expect(isReviewNoteMissing(8.1, '   kisa  ', limits)).toBe(true);
    expect(isReviewNoteMissing(8.1, 'yeterince uzun not', limits)).toBe(false);
    expect(isRepeatVerifyAnomaly(5, limits)).toBe(false);
    expect(isRepeatVerifyAnomaly(6, limits)).toBe(true);
  });

  it('estimateDeposit: puan pointedKg ile, CO2e ve enerji gercek agirlikla', () => {
    const full = estimateDeposit(coefficients, 'FRUIT_VEG', 12, 'normal');
    const capped = estimateDeposit(coefficients, 'FRUIT_VEG', 12, 'normal', 10);
    expect(full.points).toBe(120);
    expect(capped.points).toBe(100);
    expect(capped.co2eAvoidedKg).toBe(full.co2eAvoidedKg);
    expect(capped.energyKwh).toBe(full.energyKwh);
    expect(() => estimateDeposit(coefficients, 'FRUIT_VEG', 12, 'normal', 13)).toThrow();
  });
});

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-limits-'));
const dbUrl = `file:${join(tmpDir, 'test.db').replace(/\\/g, '/')}`;
process.env.DATABASE_URL = dbUrl;
const backendDir = join(import.meta.dirname, '..');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function run(args: string[]): void {
  execFileSync(npx, args, {
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: dbUrl },
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });
}

const API = '/api/v1';
let app: import('express').Express;
let prismaClient: typeof import('../src/shared/db.ts').prisma;
let sessionFor: (userId: string) => Promise<string>;
let operatorId: string;
let operatorCookie: string;
let wasteTypeId: string;
let pointId: string;
let counter = 0;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);
  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  prismaClient = prisma;
  app = createApp({ depositLimit: 1000 });
  sessionFor = async (userId) => {
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId, expiresAt: new Date('2027-01-01T00:00:00Z') },
    });
    return `${SESSION_COOKIE}=${token}`;
  };
  const operator = await prisma.user.findFirstOrThrow({ where: { role: 'OPERATOR' } });
  operatorId = operator.id;
  operatorCookie = await sessionFor(operator.id);
  wasteTypeId = (await prisma.wasteType.findFirstOrThrow({ where: { code: 'FRUIT_VEG' } })).id;
  pointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { operatorId, active: true } })).id;
}, 120_000);

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

async function newCitizen(): Promise<{ id: string; cookie: string }> {
  counter += 1;
  const user = await prismaClient.user.create({
    data: { name: `Limit Vatandasi ${counter}`, email: `limit${counter}@test.waste`, passwordHash: 'x-not-a-real-hash', role: 'CITIZEN' },
  });
  return { id: user.id, cookie: await sessionFor(user.id) };
}

function pendingDeposit(userId: string, declaredWeightG = 5_000): Promise<{ id: string }> {
  return prismaClient.deposit.create({ data: { userId, wasteTypeId, pointId, declaredWeightG } });
}

/** Gecmis dogrulanmis teslim: kota kullanimi olarak sayilir. */
function pastVerified(userId: string, verifiedAt: Date, kg: number) {
  return prismaClient.deposit.create({
    data: {
      userId, wasteTypeId, pointId, status: 'VERIFIED', declaredWeightG: kg * 1000,
      verifiedWeightG: kg * 1000, pointedWeightG: kg * 1000, verifiedAt, createdAt: verifiedAt,
    },
  });
}

const verify = (id: string, payload: object) =>
  request(app).post(`${API}/operator/deposits/${id}/verify`).set('Cookie', operatorCookie).send(payload);
const body = (over: Record<string, unknown> = {}) => ({ verifiedWeightKg: 4, quality: 'normal', weightSource: 'MANUAL', ...over });
const NOTE = 'Tartiyla teyit edildi, esik ustu teslim.';

describe('teslim olusturma: gunluk sayi siniri', () => {
  it('3 teslimden sonra 4. teslim 429 DAILY_DEPOSIT_LIMIT ile reddedilir', async () => {
    const c = await newCitizen();
    const post = () =>
      request(app).post(`${API}/deposits`).set('Cookie', c.cookie)
        .send({ wasteTypeId, collectionPointId: pointId, declaredWeightKg: 1 });
    for (let i = 0; i < limits.perUser.maxDepositsPerDay; i += 1) expect((await post()).status).toBe(201);
    const blocked = await post();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('DAILY_DEPOSIT_LIMIT');
    expect(await prismaClient.deposit.count({ where: { userId: c.id } })).toBe(3);
  });

  it('reddedilen teslim gunluk sayiya girmez', async () => {
    const c = await newCitizen();
    for (let i = 0; i < 3; i += 1) await prismaClient.deposit.create({ data: { userId: c.id, wasteTypeId, pointId, declaredWeightG: 1000, status: 'REJECTED' } });
    const res = await request(app).post(`${API}/deposits`).set('Cookie', c.cookie)
      .send({ wasteTypeId, collectionPointId: pointId, declaredWeightKg: 1 });
    expect(res.status).toBe(201);
  });
});

describe('dogrulama: puan siniri', () => {
  it('12 kg dogrulamada puan 10 kg, CO2e/enerji 12 kg uzerinden; capped=true', async () => {
    const c = await newCitizen();
    const dep = await pendingDeposit(c.id, 12_000);
    const res = await verify(dep.id, body({ verifiedWeightKg: 12, reviewNote: NOTE }));
    expect(res.status).toBe(200);
    const expected = estimateDeposit(coefficients, 'FRUIT_VEG', 12, 'normal', 10);
    const real = estimateDeposit(coefficients, 'FRUIT_VEG', 12, 'normal');
    expect(res.body.status).toBe('VERIFIED');
    expect(res.body.verifiedWeightKg).toBe(12);
    expect(res.body.pointedKg).toBe(10);
    expect(res.body.capped).toBe(true);
    expect(res.body.points).toBe(expected.points);
    expect(res.body.points).toBeLessThan(real.points);
    expect(res.body.co2eAvoidedKg).toBeCloseTo(real.co2eAvoidedKg, 2);
    expect(res.body.energyKwh).toBeCloseTo(real.energyKwh, 2);
  });

  it('haftalik sinir: onceki gunlerde 30 kg varsa 4+4 kg dogrulamada ikinci teslim 1 kg puanlanir', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-17T09:00:00Z') }); // Persembe
    const c = await newCitizen();
    for (const day of ['14', '15', '16']) await pastVerified(c.id, new Date(`2026-12-${day}T10:00:00Z`), 10);
    const first = await verify((await pendingDeposit(c.id)).id, body());
    expect(first.body.pointedKg).toBe(4);
    expect(first.body.capped).toBe(false);
    const second = await verify((await pendingDeposit(c.id)).id, body());
    expect(second.status).toBe(200);
    expect(second.body.pointedKg).toBe(1);
    expect(second.body.capped).toBe(true);
    expect(second.body.points).toBe(estimateDeposit(coefficients, 'FRUIT_VEG', 4, 'normal', 1).points);
  });

  it('aylik sinir dolunca puan 0 ama teslim VERIFIED ve CO2e hesaplanir', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-17T09:00:00Z') });
    const c = await newCitizen();
    for (let d = 1; d <= 10; d += 1) await pastVerified(c.id, new Date(`2026-12-${String(d).padStart(2, '0')}T10:00:00Z`), 10);
    const res = await verify((await pendingDeposit(c.id)).id, body());
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('VERIFIED');
    expect(res.body.points).toBe(0);
    expect(res.body.pointedKg).toBe(0);
    expect(res.body.capped).toBe(true);
    expect(res.body.co2eAvoidedKg).toBeGreaterThan(0);
    const row = await prismaClient.deposit.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(row.status).toBe('VERIFIED');
    expect(row.verifiedWeightG).toBe(4000);
  });
});

describe('tek teslim anomalisi ve gorevli anomalisi', () => {
  it('8 kg ustu notsuz 422 REVIEW_NOTE_REQUIRED (teslim PENDING kalir); kisa not da reddedilir', async () => {
    const c = await newCitizen();
    const dep = await pendingDeposit(c.id, 9_000);
    const none = await verify(dep.id, body({ verifiedWeightKg: 9 }));
    expect(none.status).toBe(422);
    expect(none.body.error.code).toBe('REVIEW_NOTE_REQUIRED');
    const short = await verify(dep.id, body({ verifiedWeightKg: 9, reviewNote: 'kisa' }));
    expect(short.status).toBe(422);
    expect(short.body.error.code).toBe('REVIEW_NOTE_REQUIRED');
    expect((await prismaClient.deposit.findUniqueOrThrow({ where: { id: dep.id } })).status).toBe('PENDING');
  });

  it('8 kg ustu notlu 200; not saklanir ve AuditLog kaydi olusur; 8 kg notsuz 200', async () => {
    const c = await newCitizen();
    const dep = await pendingDeposit(c.id, 9_000);
    const ok = await verify(dep.id, body({ verifiedWeightKg: 9, reviewNote: NOTE }));
    expect(ok.status).toBe(200);
    expect((await prismaClient.deposit.findUniqueOrThrow({ where: { id: dep.id } })).reviewNote).toBe(NOTE);
    expect(await prismaClient.auditLog.count({ where: { entityId: dep.id, action: 'DEPOSIT_REVIEW_NOTE' } })).toBe(1);
    const edge = await verify((await pendingDeposit(c.id, 8_000)).id, body({ verifiedWeightKg: 8 }));
    expect(edge.status).toBe(200);
  });

  it('ayni gorevli ayni kullanicinin 6. teslimini dogrulayinca ANOMALY kaydi (engelleme yok)', async () => {
    const c = await newCitizen();
    for (let i = 1; i <= 6; i += 1) {
      const res = await verify((await pendingDeposit(c.id, 1_000)).id, body({ verifiedWeightKg: 1 }));
      expect(res.status).toBe(200);
      const anomalies = await prismaClient.auditLog.count({ where: { entityId: c.id, action: 'ANOMALY' } });
      expect(anomalies).toBe(i === 6 ? 1 : 0);
    }
  });
});

describe('GET /me/limits', () => {
  it('kullanilan kg, teslim sayisi ve ust sinirlari dondurur', async () => {
    const c = await newCitizen();
    await verify((await pendingDeposit(c.id)).id, body());
    await pendingDeposit(c.id);
    const res = await request(app).get(`${API}/me/limits`).set('Cookie', c.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      day: { usedKg: 4, maxKg: 10, deposits: 2, maxDeposits: 3 },
      week: { usedKg: 4, maxKg: 35 },
      month: { usedKg: 4, maxKg: 100 },
      coefficientVersion: coefficients.version,
    });
  });

  it('oturumsuz 401', async () => {
    expect((await request(app).get(`${API}/me/limits`)).status).toBe(401);
  });
});
