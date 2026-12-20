import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-operator-'));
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
let operatorCookie: string;
let adminCookie: string;
let citizenId: string;
let wasteTypeId: string;
let ownPointId: string;
let otherPointId: string;

const API = '/api/v1';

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

  const citizen = await prisma.user.findFirstOrThrow({ where: { role: 'CITIZEN' } });
  const operator = await prisma.user.findFirstOrThrow({ where: { role: 'OPERATOR' } });
  const admin = await prisma.user.findFirstOrThrow({ where: { role: 'ADMIN' } });
  const operator2 = await prisma.user.create({
    data: { name: 'Ikinci Gorevli', email: 'gorevli2@test.waste', passwordHash: 'x-not-a-real-hash', role: 'OPERATOR' },
  });
  citizenId = citizen.id;
  citizenCookie = await sessionFor(citizen.id);
  operatorCookie = await sessionFor(operator.id);
  adminCookie = await sessionFor(admin.id);

  wasteTypeId = (await prisma.wasteType.findFirstOrThrow({ where: { active: true } })).id;
  ownPointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { operatorId: operator.id, active: true } })).id;
  otherPointId = (
    await prisma.collectionPoint.create({
      data: { name: 'Baska Gorevlinin Noktasi', capacityKg: 50, operatorId: operator2.id },
    })
  ).id;
}, 120_000);

beforeEach(async () => {
  // Gunluk/haftalik puan siniri tests/limits.test.ts icinde sinanir; bu dosya her teste temiz kota ile baslar.
  await prismaClient.deposit.updateMany({ data: { pointedWeightG: null } });
});

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

async function makeDeposit(pointId: string, over: Record<string, unknown> = {}): Promise<string> {
  const d = await prismaClient.deposit.create({
    data: { userId: citizenId, wasteTypeId, pointId, declaredWeightG: 12_500, ...over },
  });
  return d.id;
}

const verifyBody = (over: Record<string, unknown> = {}) => ({
  verifiedWeightKg: 12,
  quality: 'good',
  weightSource: 'MANUAL',
  reviewNote: 'Tartiyla teyit edildi, esik ustu teslim.',
  ...over,
});

const withCookie = (r: request.Test, cookie?: string) => (cookie ? r.set('Cookie', cookie) : r);
const verify = (id: string, cookie: string | undefined, payload: unknown) =>
  withCookie(request(app).post(`${API}/operator/deposits/${id}/verify`), cookie).send(payload as object);
const reject = (id: string, cookie: string | undefined, payload: unknown) =>
  withCookie(request(app).post(`${API}/operator/deposits/${id}/reject`), cookie).send(payload as object);
const list = (cookie: string | undefined, query = '') =>
  withCookie(request(app).get(`${API}/operator/deposits${query}`), cookie);
const statusOf = async (id: string) =>
  (await prismaClient.deposit.findUniqueOrThrow({ where: { id } })).status;

describe('GET /operator/deposits', () => {
  it('gorevli kendi noktasindaki PENDING teslimi gorur, baska noktadakini gormez', async () => {
    const own = await makeDeposit(ownPointId);
    const other = await makeDeposit(otherPointId);
    const res = await list(operatorCookie);
    expect(res.status).toBe(200);
    const ids = res.body.map((d: { id: string }) => d.id);
    expect(ids).toContain(own);
    expect(ids).not.toContain(other);
    const row = res.body.find((d: { id: string }) => d.id === own);
    expect(row.status).toBe('PENDING');
    expect(row.collectionPoint.id).toBe(ownPointId);
  });

  it('?status=PENDING filtresi yalniz PENDING dondurur', async () => {
    const pending = await makeDeposit(ownPointId);
    const rejected = await makeDeposit(ownPointId, { status: 'REJECTED', rejectReason: 'test' });
    const res = await list(operatorCookie, '?status=PENDING');
    expect(res.status).toBe(200);
    const ids = res.body.map((d: { id: string }) => d.id);
    expect(ids).toContain(pending);
    expect(ids).not.toContain(rejected);
    expect(res.body.every((d: { status: string }) => d.status === 'PENDING')).toBe(true);
  });

  it('?status=XYZ -> 422', async () => {
    const res = await list(operatorCookie, '?status=XYZ');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toEqual(expect.any(String));
  });

  it('vatandas -> 403; oturumsuz -> 401', async () => {
    const c = await list(citizenCookie);
    expect(c.status).toBe(403);
    expect(c.body.error.code).toEqual(expect.any(String));
    const a = await list(undefined);
    expect(a.status).toBe(401);
    expect(a.body.error.code).toBe('UNAUTHORIZED');
  });

  it('ADMIN tum noktalardaki teslimleri gorur', async () => {
    const own = await makeDeposit(ownPointId);
    const other = await makeDeposit(otherPointId);
    const res = await list(adminCookie);
    expect(res.status).toBe(200);
    const ids = res.body.map((d: { id: string }) => d.id);
    expect(ids).toContain(own);
    expect(ids).toContain(other);
  });
});

describe('POST /operator/deposits/{id}/verify', () => {
  it('olumlu: 200, VERIFIED, V2 hesabi dolu (T-40)', async () => {
    const id = await makeDeposit(ownPointId);
    const res = await verify(id, operatorCookie, verifyBody({ verifiedWeightKg: 11.5, quality: 'normal', weightSource: 'SCALE' }));
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.status).toBe('VERIFIED');
    expect(res.body.verifiedWeightKg).toBe(11.5);
    expect(res.body.quality).toBe('normal');
    expect(res.body.weightSource).toBe('SCALE');
    expect(res.body.points).toBeGreaterThan(0);
    expect(res.body.co2eAvoidedKg).toBeGreaterThan(0);
    expect(res.body.energyKwh).toBeGreaterThan(0);
    expect(typeof res.body.coefficientVersion).toBe('string');
    expect(await statusOf(id)).toBe('VERIFIED');
  });

  it('ADMIN baska noktadaki teslimi dogrulayabilir', async () => {
    const id = await makeDeposit(otherPointId);
    const res = await verify(id, adminCookie, verifyBody());
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('VERIFIED');
  });

  it('gecersiz govde -> 422, durum PENDING kalir', async () => {
    const id = await makeDeposit(ownPointId);
    const bad: Array<[string, Record<string, unknown>]> = [
      ['kg 0', verifyBody({ verifiedWeightKg: 0 })],
      ['kg 50.01', verifyBody({ verifiedWeightKg: 50.01 })],
      ['quality x', verifyBody({ quality: 'x' })],
    ];
    for (const [label, payload] of bad) {
      const res = await verify(id, operatorCookie, payload);
      expect(res.status, label).toBe(422);
      expect(res.body.error.code).toEqual(expect.any(String));
    }
    const noSource = verifyBody();
    delete (noSource as Record<string, unknown>).weightSource;
    expect((await verify(id, operatorCookie, noSource)).status, 'weightSource eksik').toBe(422);
    expect(await statusOf(id)).toBe('PENDING');
  });

  it('A-02: vatandas -> 403, oturumsuz -> 401, durum degismez', async () => {
    const id = await makeDeposit(ownPointId);
    expect((await verify(id, citizenCookie, verifyBody())).status).toBe(403);
    expect((await verify(id, undefined, verifyBody())).status).toBe(401);
    expect(await statusOf(id)).toBe('PENDING');
  });

  it('gorevli baska noktadaki teslimi dogrulayamaz -> 404, durum degismez', async () => {
    const id = await makeDeposit(otherPointId);
    const res = await verify(id, operatorCookie, verifyBody());
    expect(res.status).toBe(404);
    expect(res.body.error.code).toEqual(expect.any(String));
    expect(await statusOf(id)).toBe('PENDING');
  });

  it('olmayan id -> 404', async () => {
    const res = await verify('yok-boyle-id', operatorCookie, verifyBody());
    expect(res.status).toBe(404);
  });

  it('AuditLog: dogrulama sonrasi teslim icin en az bir kayit', async () => {
    const id = await makeDeposit(ownPointId);
    expect(await prismaClient.auditLog.count({ where: { entityId: id } })).toBe(0);
    expect((await verify(id, operatorCookie, verifyBody())).status).toBe(200);
    expect(await prismaClient.auditLog.count({ where: { entityId: id } })).toBeGreaterThanOrEqual(1);
  });
});

describe('T-15: yalniz PENDING degisir', () => {
  it('ikinci verify -> 409 DEPOSIT_ALREADY_VERIFIED', async () => {
    const id = await makeDeposit(ownPointId);
    expect((await verify(id, operatorCookie, verifyBody())).status).toBe(200);
    const again = await verify(id, operatorCookie, verifyBody({ verifiedWeightKg: 5 }));
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('DEPOSIT_ALREADY_VERIFIED');
    const row = await prismaClient.deposit.findUniqueOrThrow({ where: { id } });
    expect(row.verifiedWeightG).toBe(12_000);
  });

  it('dogrulanmis teslimi reject -> 409', async () => {
    const id = await makeDeposit(ownPointId);
    expect((await verify(id, operatorCookie, verifyBody())).status).toBe(200);
    const res = await reject(id, operatorCookie, { reason: 'gecerli gerekce' });
    expect(res.status).toBe(409);
    expect(await statusOf(id)).toBe('VERIFIED');
  });

  it('reddedilmis teslimi verify -> 409 DEPOSIT_ALREADY_REJECTED', async () => {
    const id = await makeDeposit(ownPointId);
    expect((await reject(id, operatorCookie, { reason: 'uygunsuz atik' })).status).toBe(200);
    const res = await verify(id, operatorCookie, verifyBody());
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DEPOSIT_ALREADY_REJECTED');
    expect(await statusOf(id)).toBe('REJECTED');
  });

  it('yaris: ayni anda iki verify -> biri 200, digeri 409', async () => {
    const id = await makeDeposit(ownPointId);
    const results = await Promise.all([
      verify(id, operatorCookie, verifyBody()),
      verify(id, operatorCookie, verifyBody()),
    ]);
    const codes = results.map((r) => r.status).sort();
    expect(codes).toEqual([200, 409]);
    expect(await statusOf(id)).toBe('VERIFIED');
  });
});

describe('POST /operator/deposits/{id}/reject', () => {
  it('A-04: govdesiz / bos / kisa gerekce -> 422, durum PENDING kalir', async () => {
    const id = await makeDeposit(ownPointId);
    for (const payload of [{}, { reason: '' }, { reason: 'ab' }]) {
      const res = await reject(id, operatorCookie, payload);
      expect(res.status, JSON.stringify(payload)).toBe(422);
      expect(res.body.error.code).toEqual(expect.any(String));
    }
    expect(await statusOf(id)).toBe('PENDING');
  });

  it("reason '   ' -> 422, durum PENDING", async () => {
    const id = await makeDeposit(ownPointId);
    const res = await reject(id, operatorCookie, { reason: '   ' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toEqual(expect.any(String));
    expect(await statusOf(id)).toBe('PENDING');
  });

  it('gecerli gerekce -> 200 REJECTED, rejectReason ayni', async () => {
    const id = await makeDeposit(ownPointId);
    const res = await reject(id, operatorCookie, { reason: 'Atik uygun degil' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('REJECTED');
    expect(res.body.rejectReason).toBe('Atik uygun degil');
    expect(res.body.points ?? 0).toBe(0); // sozlesme: ret puan 0
    expect(await statusOf(id)).toBe('REJECTED');
  });

  it('vatandas -> 403, oturumsuz -> 401', async () => {
    const id = await makeDeposit(ownPointId);
    expect((await reject(id, citizenCookie, { reason: 'gecerli gerekce' })).status).toBe(403);
    expect((await reject(id, undefined, { reason: 'gecerli gerekce' })).status).toBe(401);
    expect(await statusOf(id)).toBe('PENDING');
  });

  it('baska noktadaki teslim -> 404; olmayan id -> 404', async () => {
    const id = await makeDeposit(otherPointId);
    expect((await reject(id, operatorCookie, { reason: 'gecerli gerekce' })).status).toBe(404);
    expect(await statusOf(id)).toBe('PENDING');
    expect((await reject('yok-boyle-id', operatorCookie, { reason: 'gecerli gerekce' })).status).toBe(404);
  });
});
