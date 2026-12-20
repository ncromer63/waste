import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-deposit-limit-'));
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
let createApp: typeof import('../src/app.ts').createApp;
let citizenId: string;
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
  ({ createApp } = await import('../src/app.ts'));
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

  const citizen = await prisma.user.findFirstOrThrow({ where: { role: 'CITIZEN' } });
  const operator = await prisma.user.findFirstOrThrow({ where: { role: 'OPERATOR' } });
  const citizen2 = await prisma.user.create({
    data: { name: 'Ikinci Vatandas', email: 'vatandas2@test.waste', passwordHash: 'x-not-a-real-hash', role: 'CITIZEN' },
  });
  citizenId = citizen.id;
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

beforeEach(async () => {
  // Seed demo gecmisi (T-61) EARN kayitlari icerir: once defter, sonra teslimler.
  await prismaClient.pointTransaction.deleteMany({ where: { userId: citizenId } });
  await prismaClient.deposit.deleteMany({ where: { userId: citizenId } });
  app = createApp({ depositLimit: 3, maxDepositsPerDay: 1000 });
});

describe('Teslim sinirlari', () => {
  it('uc istek kabul edilir, dorduncu 429 RATE_LIMITED olur', async () => {
    for (let i = 0; i < 3; i++) expect((await post(citizenCookie, body())).status).toBe(201);
    const blocked = await post(citizenCookie, body());
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(await prismaClient.deposit.count({ where: { userId: citizenId } })).toBe(3);
  });

  it('ayni IP adresindeki baska vatandasin limiti bagimsizdir', async () => {
    for (let i = 0; i < 3; i++) expect((await post(citizenCookie, body())).status).toBe(201);
    expect((await post(citizenCookie, body())).status).toBe(429);
    expect((await post(citizen2Cookie, body())).status).toBe(201);
  });

  it.each(['REJECTED', 'VERIFIED'])('iki PENDING tavani, %s sonrasi tekrar teslim', async (status) => {
    app = createApp({ maxPendingDeposits: 2, maxDepositsPerDay: 1000 });
    const first = await post(citizenCookie, body());
    expect(first.status).toBe(201);
    expect((await post(citizenCookie, body())).status).toBe(201);
    const blocked = await post(citizenCookie, body());
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toEqual({
      code: 'RATE_LIMITED',
      message: 'Cok fazla bekleyen teslim. Gorevli onayini bekleyin.',
    });
    expect(await prismaClient.deposit.count({ where: { userId: citizenId } })).toBe(2);
    await prismaClient.deposit.update({ where: { id: first.body.id }, data: { status } });
    expect((await post(citizenCookie, body())).status).toBe(201);
    expect(await prismaClient.deposit.count({ where: { userId: citizenId, status: 'PENDING' } })).toBe(2);
  });

  it('eszamanli istekler PENDING tavanini asmaz', async () => {
    app = createApp({ maxPendingDeposits: 5, maxDepositsPerDay: 1000 });
    // 10 esZamanli istek: tam 5 kabul, 5 red; 500 (SQLITE_BUSY) olmamali.
    const results = await Promise.all(Array.from({ length: 10 }, () => post(citizenCookie, body())));
    const statuses = results.map((res) => res.status);
    expect(statuses.filter((st) => st === 201)).toHaveLength(5);
    expect(statuses.filter((st) => st === 429)).toHaveLength(5);
    expect(await prismaClient.deposit.count({ where: { userId: citizenId, status: 'PENDING' } })).toBe(5);
  });

  it('eszamanli istekler gunluk teslim sinirini asmaz', async () => {
    app = createApp({ maxPendingDeposits: 50, maxDepositsPerDay: 3 });
    const results = await Promise.all(Array.from({ length: 8 }, () => post(citizenCookie, body())));
    const statuses = results.map((res) => res.status);
    expect(statuses.filter((st) => st === 201)).toHaveLength(3);
    expect(statuses.filter((st) => st === 429)).toHaveLength(5);
    expect(await prismaClient.deposit.count({ where: { userId: citizenId } })).toBe(3);
  });

  it('gunluk sinir enjekte edilen saate gore hesaplanir (clock)', async () => {
    app = createApp({ maxDepositsPerDay: 1 });
    expect((await post(citizenCookie, body())).status).toBe(201);
    expect((await post(citizenCookie, body())).status).toBe(429);
    // Iki gun sonrasinda bugunku teslim yeni gunun sayacina girmez.
    app = createApp({ maxDepositsPerDay: 1, clock: () => new Date(Date.now() + 2 * 86_400_000) });
    expect((await post(citizenCookie, body())).status).toBe(201);
    const limits = await request(app).get(`${API}/me/limits`).set('Cookie', citizenCookie);
    expect(limits.body.day.deposits).toBe(0);
  });

  it('gecersiz istekler sayilir, yetkisiz istekler role gore reddedilir', async () => {
    app = createApp({ depositLimit: 1 });
    expect((await post(undefined, body())).status).toBe(401);
    expect((await post(operatorCookie, body())).status).toBe(403);
    expect((await post(citizenCookie, body({ declaredWeightKg: 0 }))).status).toBe(422);
    expect((await post(citizenCookie, body())).status).toBe(429);
  });
});
