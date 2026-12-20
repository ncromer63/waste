import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-summary-'));
const dbUrl = `file:${join(tmpDir, 'test.db').replace(/\\/g, '/')}`;
process.env.DATABASE_URL = dbUrl;

const backendDir = join(import.meta.dirname, '..');
const coefficients = JSON.parse(
  readFileSync(join(backendDir, '..', 'config', 'coefficients.json'), 'utf8'),
) as { version: string; climate: { source: string } };
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function run(args: string[]): void {
  execFileSync(npx, args, {
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: dbUrl },
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });
}

type App = import('express').Express;
let app: App;
let prismaClient: typeof import('../src/shared/db.ts').prisma;
let emptyCookie: string;
let fullCookie: string;
let fullUserId: string;
let otherUserId: string;
let wasteTypeId: string;
let pointId: string;
const ownTxIds: string[] = [];
const otherTxIds: string[] = [];

const API = '/api/v1';

// Bilinen degerler (tamsayi g / Wh)
const V1 = { verifiedWeightG: 12_000, co2eAvoidedG: 3_400, energyWh: 5_500 };
const V2 = { verifiedWeightG: 7_500, co2eAvoidedG: 2_100, energyWh: 3_250 };
const OTHER = { verifiedWeightG: 40_000, co2eAvoidedG: 11_000, energyWh: 17_000 };
const OWN_EARNS = [120, 75] as const;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);
  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  prismaClient = prisma;
  app = createApp();

  async function sessionFor(userId: string): Promise<string> {
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    return `${SESSION_COOKIE}=${token}`;
  }
  const newCitizen = (email: string) =>
    prisma.user.create({
      data: { name: 'Sentetik Vatandas', email, passwordHash: 'x-not-a-real-hash', role: 'CITIZEN' },
    });

  const emptyUser = await newCitizen('bos@test.waste');
  const fullUser = await newCitizen('dolu@test.waste');
  const otherUser = await newCitizen('baska@test.waste');
  fullUserId = fullUser.id;
  otherUserId = otherUser.id;
  emptyCookie = await sessionFor(emptyUser.id);
  fullCookie = await sessionFor(fullUser.id);

  wasteTypeId = (await prisma.wasteType.findFirstOrThrow({ where: { active: true } })).id;
  pointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { active: true } })).id;

  const mk = (userId: string, over: Record<string, unknown>) =>
    prisma.deposit.create({
      data: { userId, wasteTypeId, pointId, declaredWeightG: 10_000, ...over },
    });
  const verified = (extra: Record<string, unknown>) => ({
    status: 'VERIFIED',
    quality: 'normal',
    weightSource: 'MANUAL',
    coefficientVersion: coefficients.version,
    verifiedAt: new Date(),
    ...extra,
  });

  const d1 = await mk(fullUserId, verified({ ...V1, points: OWN_EARNS[0] }));
  const d2 = await mk(fullUserId, verified({ ...V2, points: OWN_EARNS[1] }));
  await mk(fullUserId, {
    status: 'REJECTED',
    rejectReason: 'uygunsuz atik',
    verifiedWeightG: 99_000,
    co2eAvoidedG: 99_000,
    energyWh: 99_000,
  });
  await mk(fullUserId, { status: 'PENDING' });
  const dOther = await mk(otherUserId, verified({ ...OTHER, points: 500 }));

  // createdAt acik verilir: siralama (yeniden eskiye) deterministik olsun.
  const t = Date.now();
  const tx1 = await prisma.pointTransaction.create({
    data: {
      userId: fullUserId, depositId: d1.id, amount: OWN_EARNS[0], type: 'EARN',
      idempotencyKey: `deposit:${d1.id}:earn`, createdAt: new Date(t - 60_000),
    },
  });
  const tx2 = await prisma.pointTransaction.create({
    data: {
      userId: fullUserId, depositId: d2.id, amount: OWN_EARNS[1], type: 'EARN',
      idempotencyKey: `deposit:${d2.id}:earn`, createdAt: new Date(t - 10_000),
    },
  });
  const txO = await prisma.pointTransaction.create({
    data: {
      userId: otherUserId, depositId: dOther.id, amount: 500, type: 'EARN',
      idempotencyKey: `deposit:${dOther.id}:earn`, createdAt: new Date(t - 30_000),
    },
  });
  ownTxIds.push(tx1.id, tx2.id);
  otherTxIds.push(txO.id);
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

const get = (path: string, cookie?: string) => {
  const r = request(app).get(`${API}${path}`);
  return cookie ? r.set('Cookie', cookie) : r;
};

describe('GET /me/summary', () => {
  it('oturumsuz -> 401', async () => {
    const res = await get('/me/summary');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('bos kullanici: sifirlar, methodology dolu', async () => {
    const res = await get('/me/summary', emptyCookie);
    expect(res.status).toBe(200);
    expect(res.body.pointsBalance).toBe(0);
    expect(res.body.verifiedKg).toBe(0);
    expect(res.body.co2eAvoidedKg).toBe(0);
    expect(res.body.energyKwh).toBe(0);
    expect(res.body.pendingCount).toBe(0);
    const m = res.body.methodology;
    expect(m.coefficientVersion).toBe(coefficients.version);
    expect(m.climateSource).toEqual(expect.any(String));
    expect(m.climateSource.length).toBeGreaterThan(0);
    expect(m.note).toEqual(expect.any(String));
    expect(m.note.length).toBeGreaterThan(0);
  });

  it('A-08: toplamlar yalniz 2 VERIFIED teslimden; REJECTED/PENDING girmez', async () => {
    const res = await get('/me/summary', fullCookie);
    expect(res.status).toBe(200);
    expect(res.body.verifiedKg).toBeCloseTo((V1.verifiedWeightG + V2.verifiedWeightG) / 1000, 3);
    expect(res.body.co2eAvoidedKg).toBeCloseTo((V1.co2eAvoidedG + V2.co2eAvoidedG) / 1000, 3);
    expect(res.body.energyKwh).toBeCloseTo((V1.energyWh + V2.energyWh) / 1000, 3);
    expect(res.body.pendingCount).toBe(1);
  });

  it('pointsBalance kendi EARN toplami; baska vatandasin verisi girmez', async () => {
    const res = await get('/me/summary', fullCookie);
    expect(res.status).toBe(200);
    expect(res.body.pointsBalance).toBe(OWN_EARNS[0] + OWN_EARNS[1]);
    // Baska vatandasin teslimi (40 kg) / puani (500) karismamali.
    expect(res.body.verifiedKg).toBeLessThan(OTHER.verifiedWeightG / 1000);
    expect(res.body.methodology.coefficientVersion).toBe(coefficients.version);
    expect(res.body.methodology.climateSource).toContain('WARM');
    expect(res.body.methodology.climateSource).toBe(coefficients.climate.source);
  });
});

describe('GET /rewards/transactions', () => {
  it('oturumsuz -> 401', async () => {
    const res = await get('/rewards/transactions');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('bos kullanici -> bos dizi', async () => {
    const res = await get('/rewards/transactions', emptyCookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('yalniz kendi kayitlari, yeniden eskiye, sozlesme alanlari', async () => {
    const res = await get('/rewards/transactions', fullCookie);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const ids = res.body.map((x: { id: string }) => x.id);
    expect(ids).toHaveLength(2);
    expect(ids).toEqual([ownTxIds[1], ownTxIds[0]]); // yeniden eskiye
    for (const id of otherTxIds) expect(ids).not.toContain(id);
    for (const row of res.body) {
      expect(row).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          depositId: expect.any(String),
          amount: expect.any(Number),
          type: 'EARN',
          createdAt: expect.any(String),
        }),
      );
      expect(Number.isNaN(Date.parse(row.createdAt))).toBe(false);
    }
    expect(res.body.map((x: { amount: number }) => x.amount)).toEqual([OWN_EARNS[1], OWN_EARNS[0]]);
  });
});
