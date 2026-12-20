import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-deposits-'));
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

type App = import('express').Express;
let app: App;
let prismaClient: typeof import('../src/shared/db.ts').prisma;
let citizenCookie: string;
let citizen2Cookie: string;
let operatorCookie: string;
let wasteTypeId: string;
let pointId: string;

const API = '/api/v1';

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);
  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  prismaClient = prisma;
  // Gunluk teslim siniri tests/limits.test.ts icinde sinanir.
  app = createApp({ maxDepositsPerDay: 1000 });

  async function sessionFor(userId: string): Promise<string> {
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    return `${SESSION_COOKIE}=${token}`;
  }

  const citizen = await prisma.user.findFirstOrThrow({ where: { role: 'CITIZEN' } });
  const operator = await prisma.user.findFirstOrThrow({ where: { role: 'OPERATOR' } });
  const citizen2 = await prisma.user.create({
    data: { name: 'Ikinci Vatandas', email: 'vatandas2@test.waste', passwordHash: 'x-not-a-real-hash', role: 'CITIZEN' },
  });
  citizenCookie = await sessionFor(citizen.id);
  citizen2Cookie = await sessionFor(citizen2.id);
  operatorCookie = await sessionFor(operator.id);

  wasteTypeId = (await prisma.wasteType.findFirstOrThrow({ where: { active: true } })).id;
  pointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { active: true } })).id;
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

const body = (over: Record<string, unknown> = {}) => ({
  wasteTypeId,
  collectionPointId: pointId,
  declaredWeightKg: 12.5,
  ...over,
});

const post = (cookie: string | undefined, payload: unknown) => {
  const r = request(app).post(`${API}/deposits`);
  return (cookie ? r.set('Cookie', cookie) : r).send(payload as object);
};

describe('POST /deposits', () => {
  it('vatandas gecerli govde -> 201 PENDING, sozlesme sekli', async () => {
    const res = await post(citizenCookie, body());
    expect(res.status).toBe(201);
    expect(res.body.id).toEqual(expect.any(String));
    expect(res.body.status).toBe('PENDING');
    expect(res.body.declaredWeightKg).toBe(12.5);
    expect(res.body.wasteType.id).toBe(wasteTypeId);
    expect(res.body.collectionPoint.id).toBe(pointId);
    expect(typeof res.body.isDemo).toBe('boolean');
    expect(new Date(res.body.createdAt).toString()).not.toBe('Invalid Date');
    expect(res.body.points ?? null).toBeNull();
    expect(res.body.verifiedWeightKg ?? null).toBeNull();
  });

  it('A-01: gecersiz agirlik -> 422 ve kayit olusmaz', async () => {
    const before = await prismaClient.deposit.count();
    for (const w of [0, -1, 50.01, 'abc', null]) {
      const res = await post(citizenCookie, body({ declaredWeightKg: w }));
      expect(res.status, `declaredWeightKg=${String(w)}`).toBe(422);
      expect(res.body.error.code).toEqual(expect.any(String));
    }
    expect(await prismaClient.deposit.count()).toBe(before);
  });

  it('declaredWeightKg 0.0004 -> 422 ve kayit olusmaz', async () => {
    const before = await prismaClient.deposit.count();
    const res = await post(citizenCookie, body({ declaredWeightKg: 0.0004 }));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toEqual(expect.any(String));
    expect(await prismaClient.deposit.count()).toBe(before);
  });

  it('A-01: eksik alan -> 422 ve kayit olusmaz', async () => {
    const before = await prismaClient.deposit.count();
    for (const missing of ['wasteTypeId', 'collectionPointId', 'declaredWeightKg']) {
      const payload = body();
      delete (payload as Record<string, unknown>)[missing];
      const res = await post(citizenCookie, payload);
      expect(res.status, `eksik ${missing}`).toBe(422);
    }
    expect(await prismaClient.deposit.count()).toBe(before);
  });

  it('sinir degerler: 50 ve 0.01 kabul edilir', async () => {
    expect((await post(citizenCookie, body({ declaredWeightKg: 50 }))).status).toBe(201);
    expect((await post(citizenCookie, body({ declaredWeightKg: 0.01 }))).status).toBe(201);
  });

  it('gecersiz wasteTypeId / collectionPointId -> 422, kayit yok', async () => {
    const before = await prismaClient.deposit.count();
    expect((await post(citizenCookie, body({ wasteTypeId: 'yok-boyle-tur' }))).status).toBe(422);
    expect((await post(citizenCookie, body({ collectionPointId: 'yok-boyle-nokta' }))).status).toBe(422);
    expect(await prismaClient.deposit.count()).toBe(before);
  });

  it('govdedeki userId/status yok sayilir', async () => {
    const other = await prismaClient.user.findFirstOrThrow({ where: { role: 'OPERATOR' } });
    const res = await post(citizenCookie, body({ userId: other.id, status: 'VERIFIED', points: 999 }));
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PENDING');
    const row = await prismaClient.deposit.findUniqueOrThrow({ where: { id: res.body.id } });
    const citizen = await prismaClient.user.findFirstOrThrow({ where: { email: 'vatandas@demo.waste' } });
    expect(row.userId).toBe(citizen.id);
    expect(row.userId).not.toBe(other.id);
  });

  it('OPERATOR -> 403', async () => {
    const before = await prismaClient.deposit.count();
    const res = await post(operatorCookie, body());
    expect(res.status).toBe(403);
    expect(res.body.error.code).toEqual(expect.any(String));
    expect(await prismaClient.deposit.count()).toBe(before);
  });

  it('oturumsuz -> 401', async () => {
    const before = await prismaClient.deposit.count();
    const res = await post(undefined, body());
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(await prismaClient.deposit.count()).toBe(before);
  });
});

describe('GET /deposits/me', () => {
  it('oturumsuz -> 401', async () => {
    expect((await request(app).get(`${API}/deposits/me`)).status).toBe(401);
  });

  it('kendi teslimleri yeniden eskiye; baskasininki yok', async () => {
    const a = await post(citizen2Cookie, body({ declaredWeightKg: 1 }));
    await new Promise((r) => setTimeout(r, 15));
    const b = await post(citizen2Cookie, body({ declaredWeightKg: 2 }));
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);

    const res = await request(app).get(`${API}/deposits/me`).set('Cookie', citizen2Cookie);
    expect(res.status).toBe(200);
    const ids = res.body.map((d: { id: string }) => d.id);
    expect(ids).toEqual([b.body.id, a.body.id]);

    const mine = await request(app).get(`${API}/deposits/me`).set('Cookie', citizenCookie);
    const mineIds = mine.body.map((d: { id: string }) => d.id);
    expect(mineIds).not.toContain(a.body.id);
    expect(mineIds.length).toBeGreaterThan(0);
  });

  it('limit sinirlari: 1 ve 100 kabul, 0 ve 101 -> 422', async () => {
    for (const [limit, status] of [[1, 200], [100, 200], [0, 422], [101, 422]] as const) {
      const res = await request(app).get(`${API}/deposits/me?limit=${limit}`).set('Cookie', citizenCookie);
      expect(res.status, `limit=${limit}`).toBe(status);
    }
    const one = await request(app).get(`${API}/deposits/me?limit=1`).set('Cookie', citizenCookie);
    expect(one.body).toHaveLength(1);
  });
});

describe('GET /deposits/{id}', () => {
  it('sahibi -> 200, ayni teslim', async () => {
    const created = await post(citizenCookie, body({ declaredWeightKg: 7 }));
    const res = await request(app).get(`${API}/deposits/${created.body.id}`).set('Cookie', citizenCookie);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
    expect(res.body.declaredWeightKg).toBe(7);
    expect(res.body.wasteType.id).toBe(wasteTypeId);
  });

  it('A-03: baskasinin teslimi -> 404 (sozlesme)', async () => {
    const created = await post(citizenCookie, body());
    const res = await request(app).get(`${API}/deposits/${created.body.id}`).set('Cookie', citizen2Cookie);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toEqual(expect.any(String));
  });

  it('OPERATOR baskasinin teslimini gorur -> 200', async () => {
    const created = await post(citizenCookie, body());
    const res = await request(app).get(`${API}/deposits/${created.body.id}`).set('Cookie', operatorCookie);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
  });

  it('gorevli baska noktadaki teslimi GET /deposits/{id} -> 404', async () => {
    const citizen = await prismaClient.user.findFirstOrThrow({ where: { role: 'CITIZEN' } });
    const operator2 = await prismaClient.user.create({
      data: { name: 'Ikinci Gorevli', email: 'gorevli2@test.waste', passwordHash: 'x-not-a-real-hash', role: 'OPERATOR' },
    });
    const otherPoint = await prismaClient.collectionPoint.create({
      data: { name: 'Baska Gorevlinin Noktasi', capacityKg: 50, operatorId: operator2.id },
    });
    const otherDeposit = await prismaClient.deposit.create({
      data: { userId: citizen.id, wasteTypeId, pointId: otherPoint.id, declaredWeightG: 5_000 },
    });

    const res = await request(app).get(`${API}/deposits/${otherDeposit.id}`).set('Cookie', operatorCookie);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toEqual(expect.any(String));
  });

  it('olmayan id -> 404; oturumsuz -> 401', async () => {
    const res = await request(app).get(`${API}/deposits/yok-boyle-id`).set('Cookie', citizenCookie);
    expect(res.status).toBe(404);
    const anon = await request(app).get(`${API}/deposits/yok-boyle-id`);
    expect(anon.status).toBe(401);
  });
});
