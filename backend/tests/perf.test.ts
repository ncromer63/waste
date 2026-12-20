import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.ts';
import { hashToken, newToken, SESSION_COOKIE } from '../src/middleware/auth.ts';
import { startSealScheduler } from '../src/modules/ledger/sealer.ts';
import { appendEvent } from '../src/modules/ledger/service.ts';
import { configureDatabase, isSqliteUrl, prisma } from '../src/shared/db.ts';
import { parseTrustProxy } from '../src/shared/trust-proxy.ts';

const API = '/api/v1';
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-perf-'));
const createdUsers: string[] = [];

async function makeCitizen(): Promise<{ id: string; cookie: string }> {
  const id = randomUUID();
  await prisma.user.create({
    data: { id, name: 'Perf', email: `perf-${id}@example.test`, passwordHash: '!', role: 'CITIZEN' },
  });
  createdUsers.push(id);
  const token = newToken();
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId: id, expiresAt: new Date(Date.now() + 3_600_000) },
  });
  return { id, cookie: `${SESSION_COOKIE}=${token}` };
}

afterAll(async () => {
  rmSync(tmpDir, { recursive: true, force: true });
  await prisma.pointTransaction.deleteMany({ where: { userId: { in: createdUsers } } });
  await prisma.deposit.deleteMany({ where: { userId: { in: createdUsers } } });
  await prisma.session.deleteMany({ where: { userId: { in: createdUsers } } });
});

describe('seffaflik onbellegi', () => {
  const app = createApp({ sealOnRequest: false });

  it('summary/days ikinci istekte DB okumaz ve Cache-Control verir', async () => {
    const spy = vi.spyOn(prisma.dailyRoot, 'findMany');
    const first = await request(app).get(`${API}/transparency/summary`);
    expect(first.status).toBe(200);
    expect(first.headers['cache-control']).toBe('public, max-age=30');
    const callsAfterFirst = spy.mock.calls.length;
    expect(callsAfterFirst).toBeGreaterThan(0);

    const second = await request(app).get(`${API}/transparency/summary`);
    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(spy.mock.calls.length).toBe(callsAfterFirst);

    const days1 = await request(app).get(`${API}/transparency/days?limit=5`);
    const callsAfterDays = spy.mock.calls.length;
    const days2 = await request(app).get(`${API}/transparency/days?limit=5`);
    expect(days1.headers['cache-control']).toBe('public, max-age=30');
    expect(days2.body).toEqual(days1.body);
    expect(spy.mock.calls.length).toBe(callsAfterDays);
    spy.mockRestore();
  });

  it('yeni olay eklenince onbellek gecersiz olur', async () => {
    const citizen = await makeCitizen();
    const spy = vi.spyOn(prisma.dailyRoot, 'findMany');
    await request(app).get(`${API}/transparency/summary`);
    const before = spy.mock.calls.length;
    await prisma.$transaction((tx) =>
      appendEvent(tx, { userId: citizen.id, type: 'EARN', points: 1, grams: 100, coefficientVersion: 'test' }),
    );
    await request(app).get(`${API}/transparency/summary`);
    expect(spy.mock.calls.length).toBeGreaterThan(before);
    spy.mockRestore();
  });

  it('gecersiz limit onbellege girmez, 422 doner', async () => {
    const res = await request(app).get(`${API}/transparency/days?limit=0`);
    expect(res.status).toBe(422);
  });

  it('stats 10 dk onbellekli ve max-age=600 doner', async () => {
    const statsPath = join(tmpDir, 'stats.json');
    writeFileSync(statsPath, '[]');
    const statsApp = createApp({ publicStatsPath: statsPath });
    const first = await request(statsApp).get(`${API}/transparency/stats`);
    expect(first.status).toBe(200);
    expect(first.headers['cache-control']).toBe('public, max-age=600');
    writeFileSync(statsPath, '{bozuk');
    const second = await request(statsApp).get(`${API}/transparency/stats`);
    expect(second.status).toBe(200);
    expect(second.body).toEqual([]);
  });

  it('onbellek isabeti rate limit sayacini tuketmez', async () => {
    const limited = createApp({ sealOnRequest: false, transparencyLimit: 2 });
    const statuses: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      statuses.push((await request(limited).get(`${API}/transparency/summary`)).status);
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 200]);
  });
});

describe('cursor sayfalama', () => {
  const app = createApp();

  async function collect(path: string, cookie: string, limit: number): Promise<Array<{ id: string }>> {
    const all: Array<{ id: string }> = [];
    let cursor: string | undefined;
    for (let guard = 0; guard < 20; guard += 1) {
      const query = cursor ? `limit=${limit}&cursor=${encodeURIComponent(cursor)}` : `limit=${limit}`;
      const res = await request(app).get(`${API}${path}?${query}`).set('Cookie', cookie);
      expect(res.status).toBe(200);
      all.push(...(res.body as Array<{ id: string }>));
      const next = res.headers['x-next-cursor'] as string | undefined;
      if (!next) return all;
      cursor = next;
    }
    throw new Error('imlec dongusu bitmedi');
  }

  it('/rewards/transactions ve /deposits/me: sayfalar birlesince tam liste, tekrar yok', async () => {
    const citizen = await makeCitizen();
    const wasteType = await prisma.wasteType.findFirstOrThrow({ where: { active: true } });
    const point = await prisma.collectionPoint.findFirstOrThrow({ where: { active: true } });
    const base = Date.now() - 100_000;
    for (let i = 0; i < 7; i += 1) {
      // Ayni createdAt: id ile ayrim (keyset ikinci anahtar) sinanir.
      const createdAt = new Date(base + Math.floor(i / 2) * 1000);
      await prisma.pointTransaction.create({
        data: { userId: citizen.id, amount: 5, type: 'EARN', idempotencyKey: `perf:${citizen.id}:${i}`, createdAt },
      });
      await prisma.deposit.create({
        data: { userId: citizen.id, wasteTypeId: wasteType.id, pointId: point.id, declaredWeightG: 1000, createdAt },
      });
    }

    const full = await request(app).get(`${API}/rewards/transactions`).set('Cookie', citizen.cookie);
    expect(full.status).toBe(200);
    expect(full.headers['x-next-cursor']).toBeUndefined();
    const paged = await collect('/rewards/transactions', citizen.cookie, 3);
    expect(paged.map((r) => r.id)).toEqual((full.body as Array<{ id: string }>).map((r) => r.id));

    const deposits = await collect('/deposits/me', citizen.cookie, 2);
    expect(new Set(deposits.map((d) => d.id)).size).toBe(7);

    const firstPage = await request(app).get(`${API}/deposits/me?limit=2`).set('Cookie', citizen.cookie);
    expect(firstPage.body).toHaveLength(2);
    expect(firstPage.headers['x-next-cursor']).toBeTruthy();
  });

  it('bozuk cursor 422 doner', async () => {
    const citizen = await makeCitizen();
    const res = await request(app).get(`${API}/rewards/redemptions?cursor=%25%25`).set('Cookie', citizen.cookie);
    expect(res.status).toBe(422);
    const garbage = await request(app).get(`${API}/rewards/transactions?cursor=YWJj`).set('Cookie', citizen.cookie);
    expect(garbage.status).toBe(422);
  });

  it('cursorsuz istek eskisi gibi dizi doner', async () => {
    const citizen = await makeCitizen();
    const res = await request(app).get(`${API}/rewards/redemptions`).set('Cookie', citizen.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('arka plan muhurleyici', () => {
  it('acilista ve aralikla calisir, stop sonrasi durur', async () => {
    const seal = vi.fn(() => Promise.resolve());
    const scheduler = startSealScheduler({ intervalMs: 15, seal });
    expect(seal).toHaveBeenCalledTimes(1); // acilista hemen
    await new Promise((resolve) => setTimeout(resolve, 80));
    await scheduler.stop();
    const calls = seal.mock.calls.length;
    expect(calls).toBeGreaterThanOrEqual(3);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(seal.mock.calls.length).toBe(calls);
  });

  it('hata turu durdurmaz; ust uste binmez', async () => {
    const onError = vi.fn();
    let running = 0;
    let maxRunning = 0;
    const seal = vi.fn(async () => {
      running += 1;
      maxRunning = Math.max(maxRunning, running);
      await new Promise((resolve) => setTimeout(resolve, 30));
      running -= 1;
      throw new Error('gizli-ayrinti');
    });
    const scheduler = startSealScheduler({ intervalMs: 5, seal, onError });
    await new Promise((resolve) => setTimeout(resolve, 100));
    await scheduler.stop();
    expect(maxRunning).toBe(1);
    expect(onError).toHaveBeenCalled();
  });
});

describe('ayarlar', () => {
  it('TRUST_PROXY: varsayilan kapali, true tek atlama, sayi ve liste', () => {
    expect(parseTrustProxy(undefined)).toBe(false);
    expect(parseTrustProxy('')).toBe(false);
    expect(parseTrustProxy('false')).toBe(false);
    expect(parseTrustProxy('true')).toBe(1);
    expect(parseTrustProxy('2')).toBe(2);
    expect(parseTrustProxy('loopback, 10.0.0.0/8')).toBe('loopback, 10.0.0.0/8');
    expect(createApp({}).get('trust proxy')).toBe(false);
    expect(createApp({ trustProxy: '1' }).get('trust proxy')).toBe(1);
  });

  it('PRAGMA yalniz SQLite saglayicisinda calisir', async () => {
    expect(isSqliteUrl('file:./dev.db')).toBe(true);
    expect(isSqliteUrl('postgresql://u@h/db')).toBe(false);
    const spy = vi.spyOn(prisma, '$queryRawUnsafe');
    await configureDatabase('postgresql://u@h/db');
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
