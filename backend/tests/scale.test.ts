import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-scale-'));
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

const KEY = 'test-cihaz-anahtari-sentetik-0123456789'; // gitleaks:allow (sentetik test anahtari)
const WRONG_SAME_LEN = 'x'.repeat(KEY.length);

type App = import('express').Express;
type Prisma = typeof import('../src/shared/db.ts').prisma;
let app: App;
let appNoKey: App;
let prisma: Prisma;
let citizenCookie: string;
let operatorCookie: string;
let adminCookie: string;
let ownPointId: string;
let otherPointId: string;
let inactivePointId: string;
let seq = 0;

const API = '/api/v1';
const nextEvent = (): string => `evt-${Date.now()}-${++seq}`;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);
  const { createApp } = await import('../src/app.ts');
  const db = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  prisma = db.prisma;
  app = createApp({ scaleDeviceKey: KEY });
  appNoKey = createApp({ scaleDeviceKey: '' });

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
  citizenCookie = await sessionFor(citizen.id);
  operatorCookie = await sessionFor(operator.id);
  adminCookie = await sessionFor(admin.id);

  ownPointId = (
    await prisma.collectionPoint.findFirstOrThrow({ where: { operatorId: operator.id, active: true } })
  ).id;
  // Baska gorevliye ait nokta (seed'de iki nokta da ayni gorevlide).
  otherPointId = (
    await prisma.collectionPoint.create({
      data: { name: 'Test Baska Nokta', address: 'Sentetik', capacityKg: 50, operatorId: admin.id },
    })
  ).id;
  inactivePointId = (
    await prisma.collectionPoint.create({
      data: { name: 'Test Pasif Nokta', address: 'Sentetik', capacityKg: 50, operatorId: operator.id, active: false },
    })
  ).id;
}, 120_000);

afterAll(async () => {
  await prisma?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

const post = (body: unknown, key: string | null = KEY, target: App = app) => {
  const r = request(target).post(`${API}/scale/readings`);
  if (key !== null) r.set('X-Device-Key', key);
  return r.send(body as object);
};

const validBody = (over: Record<string, unknown> = {}) => ({
  pointId: ownPointId,
  weightKg: 1.5,
  eventId: nextEvent(),
  ...over,
});

const latest = (query: string, cookie?: string) => {
  const r = request(app).get(`${API}/scale/latest${query}`);
  return cookie ? r.set('Cookie', cookie) : r;
};

describe('POST /scale/readings kimlik (cihaz anahtari)', () => {
  it('dogru anahtar 201 ve yanit alanlari', async () => {
    const body = validBody({ weightKg: 2.5 });
    const res = await post(body);
    expect(res.status).toBe(201);
    expect(Object.keys(res.body as object).sort()).toEqual(
      ['eventId', 'id', 'pointId', 'receivedAt', 'weightKg'].sort(),
    );
    expect(typeof res.body.id).toBe('string');
    expect(res.body.pointId).toBe(ownPointId);
    expect(res.body.weightKg).toBe(2.5);
    expect(res.body.eventId).toBe(body.eventId);
    expect(new Date(res.body.receivedAt as string).toISOString()).toBe(res.body.receivedAt);
    expect(JSON.stringify(res.body)).not.toContain(KEY);
  });

  it('baslik yok 401', async () => {
    const res = await post(validBody(), null);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('yanlis anahtar 401', async () => {
    const res = await post(validBody(), 'yanlis');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('ayni uzunlukta yanlis anahtar 401', async () => {
    const res = await post(validBody(), WRONG_SAME_LEN);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('yetkisiz istek kayit olusturmaz', async () => {
    const eventId = nextEvent();
    await post(validBody({ eventId }), 'yanlis');
    expect(await prisma.scaleReading.count({ where: { eventId } })).toBe(0);
  });

  it('sunucu anahtari bos: dogru gorunen baslikla bile 401 (kapali basarisizlik)', async () => {
    for (const key of [KEY, '', ' ']) {
      const res = await post(validBody(), key, appNoKey);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  });
});

describe('POST /scale/readings govde dogrulama', () => {
  it.each([
    ['weightKg 0', { weightKg: 0 }],
    ['weightKg negatif', { weightKg: -1 }],
    ['weightKg 50.001', { weightKg: 50.001 }],
    ['weightKg string', { weightKg: 'abc' }],
    ['weightKg sayi-string', { weightKg: '5' }],
    ['weightKg null', { weightKg: null }],
    ['fazla alan', { extra: 1 }],
    ['eventId bos', { eventId: '' }],
    ['eventId 101 karakter', { eventId: 'e'.repeat(101) }],
    ['pointId bos', { pointId: '' }],
    ['pointId 65 karakter', { pointId: 'p'.repeat(65) }],
  ])('%s -> 422 VALIDATION_ERROR', async (_name, over) => {
    const res = await post(validBody(over));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('weightKg NaN/Infinity (JSON null olarak gider) -> 422', async () => {
    for (const w of [Number.NaN, Number.POSITIVE_INFINITY]) {
      const res = await post(validBody({ weightKg: w }));
      expect(res.status).toBe(422);
    }
  });

  it('eventId eksik -> 422', async () => {
    const res = await post({ pointId: ownPointId, weightKg: 1 });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('pointId eksik -> 422', async () => {
    const res = await post({ eventId: nextEvent(), weightKg: 1 });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('bos govde -> 422', async () => {
    const res = await post({});
    expect(res.status).toBe(422);
  });

  it('weightKg 50 (sinir) -> 201', async () => {
    const res = await post(validBody({ weightKg: 50 }));
    expect(res.status).toBe(201);
    expect(res.body.weightKg).toBe(50);
  });

  it('bilinmeyen pointId -> 422 VALIDATION_ERROR', async () => {
    const eventId = nextEvent();
    const res = await post(validBody({ pointId: 'yok-boyle-nokta', eventId }));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await prisma.scaleReading.count({ where: { eventId } })).toBe(0);
  });

  it('aktif olmayan nokta -> 422', async () => {
    const res = await post(validBody({ pointId: inactivePointId }));
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /scale/readings idempotentlik ve gram', () => {
  it('ayni eventId ikinci kez 201, tek kayit, agirlik ilk degerde kalir', async () => {
    const eventId = nextEvent();
    const first = await post(validBody({ eventId, weightKg: 3 }));
    const second = await post(validBody({ eventId, weightKg: 7 }));
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(await prisma.scaleReading.count({ where: { eventId } })).toBe(1);
    const row = await prisma.scaleReading.findUniqueOrThrow({ where: { pointId_eventId: { pointId: ownPointId, eventId } } });
    expect(row.weightG).toBe(3000);
    expect(second.body.id).toBe(first.body.id);
  });

  it('eszamanli ayni eventId (5 istek) hepsi 201, tek kayit', async () => {
    const eventId = nextEvent();
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) => post(validBody({ eventId, weightKg: 1 + i }))),
    );
    for (const r of results) expect(r.status).toBe(201);
    expect(await prisma.scaleReading.count({ where: { eventId } })).toBe(1);
  });

  it('1.2345 kg -> 1235 g saklanir, yanit 1.235', async () => {
    const eventId = nextEvent();
    const res = await post(validBody({ eventId, weightKg: 1.2345 }));
    expect(res.status).toBe(201);
    expect(res.body.weightKg).toBe(1.235);
    const row = await prisma.scaleReading.findUniqueOrThrow({ where: { pointId_eventId: { pointId: ownPointId, eventId } } });
    expect(row.weightG).toBe(1235);
  });
});

describe('GET /scale/latest', () => {
  it('oturumsuz 401', async () => {
    expect((await latest(`?pointId=${ownPointId}`)).status).toBe(401);
  });

  it('CITIZEN 403, ADMIN 403', async () => {
    expect((await latest(`?pointId=${ownPointId}`, citizenCookie)).status).toBe(403);
    expect((await latest(`?pointId=${ownPointId}`, adminCookie)).status).toBe(403);
  });

  it('pointId yok veya bos -> 422 VALIDATION_ERROR', async () => {
    for (const q of ['', '?pointId=']) {
      const res = await latest(q, operatorCookie);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('gorevli kendi noktasinda en yeni okumayi gorur, baska alan yok', async () => {
    const point = await prisma.collectionPoint.create({
      data: {
        name: 'Test Latest Nokta',
        address: 'Sentetik',
        capacityKg: 50,
        operator: { connect: { id: (await prisma.user.findFirstOrThrow({ where: { role: 'OPERATOR' } })).id } },
      },
    });
    const base = Date.now();
    await prisma.scaleReading.createMany({
      data: [
        { pointId: point.id, weightG: 1000, eventId: nextEvent(), receivedAt: new Date(base - 20_000) },
        { pointId: point.id, weightG: 4200, eventId: nextEvent(), receivedAt: new Date(base - 5_000) },
        { pointId: point.id, weightG: 2000, eventId: nextEvent(), receivedAt: new Date(base - 10_000) },
      ],
    });
    const res = await latest(`?pointId=${point.id}`, operatorCookie);
    expect(res.status).toBe(200);
    expect(Object.keys(res.body as object).sort()).toEqual(['receivedAt', 'weightKg']);
    expect(res.body.weightKg).toBe(4.2);
    expect(res.body.receivedAt).toBe(new Date(base - 5_000).toISOString());
  });

  it('POST ile gelen okuma latest ile okunur (uctan uca)', async () => {
    const eventId = nextEvent();
    const created = await post(validBody({ eventId, weightKg: 6.789 }));
    expect(created.status).toBe(201);
    const res = await latest(`?pointId=${ownPointId}`, operatorCookie);
    expect(res.status).toBe(200);
    expect(res.body.weightKg).toBe(6.789);
  });

  it('okuma yoksa 404 NOT_FOUND', async () => {
    const point = await prisma.collectionPoint.create({
      data: {
        name: 'Test Bos Nokta',
        address: 'Sentetik',
        capacityKg: 50,
        operator: { connect: { id: (await prisma.user.findFirstOrThrow({ where: { role: 'OPERATOR' } })).id } },
      },
    });
    const res = await latest(`?pointId=${point.id}`, operatorCookie);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('baska gorevlinin noktasi 404 (okuma olsa bile)', async () => {
    await prisma.scaleReading.create({
      data: { pointId: otherPointId, weightG: 900, eventId: nextEvent() },
    });
    const res = await latest(`?pointId=${otherPointId}`, operatorCookie);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('bilinmeyen nokta 404, baska noktayla ayni govde (sizdirmaz)', async () => {
    const unknown = await latest('?pointId=yok-boyle-nokta', operatorCookie);
    const other = await latest(`?pointId=${otherPointId}`, operatorCookie);
    expect(unknown.status).toBe(404);
    expect(unknown.body).toEqual(other.body);
  });
});

describe('denetim sonrasi sertlestirme (T-72 security-auditor)', () => {
  it('ayni eventId farkli noktada ayri kayit olur (nokta basina tekil)', async () => {
    const eventId = nextEvent();
    const a = await post(validBody({ eventId, weightKg: 2 }));
    const b = await post(validBody({ eventId, weightKg: 4, pointId: otherPointId }));
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect(b.body.pointId).toBe(otherPointId);
    expect(b.body.weightKg).toBe(4);
    expect(await prisma.scaleReading.count({ where: { eventId } })).toBe(2);
  });

  it('0.0004 kg (0 grama yuvarlanir) -> 422', async () => {
    const res = await post(validBody({ weightKg: 0.0004 }));
    expect(res.status).toBe(422);
  });

  it('secenek ve env anahtari yoksa (uretim yolu) 401', async () => {
    const saved = process.env.SCALE_DEVICE_KEY;
    delete process.env.SCALE_DEVICE_KEY;
    try {
      const { createApp } = await import('../src/app.ts');
      const res = await post(validBody(), KEY, createApp());
      expect(res.status).toBe(401);
    } finally {
      if (saved !== undefined) process.env.SCALE_DEVICE_KEY = saved;
    }
  });

  it('dizi pointId sorgusu -> 422', async () => {
    const res = await latest('?pointId=a&pointId=b', operatorCookie);
    expect(res.status).toBe(422);
  });

  it('env: kisa anahtar reddedilir, bos anahtar tanimsiz sayilir, bosluk kirpilir', async () => {
    const { loadEnv } = await import('../src/config/env.ts');
    const base = { AUTH_SECRET: 'x'.repeat(32) };
    expect(() => loadEnv({ ...base, SCALE_DEVICE_KEY: '1234' })).toThrow(/SCALE_DEVICE_KEY/);
    expect(loadEnv({ ...base, SCALE_DEVICE_KEY: '' }).SCALE_DEVICE_KEY).toBeUndefined();
    expect(loadEnv({ ...base, SCALE_DEVICE_KEY: ` ${KEY}\r` }).SCALE_DEVICE_KEY).toBe(KEY);
  });
});

describe('POST /scale/readings hiz limiti (N-3)', () => {
  it('limit anahtar kontrolunden once: yanlis anahtarlar sayilir, sonra dogru anahtar da 429', async () => {
    const limited = (await import('../src/app.ts')).createApp({ scaleDeviceKey: KEY, scaleReadingLimit: 3 });
    for (let i = 0; i < 3; i++) {
      const res = await post(validBody(), WRONG_SAME_LEN, limited);
      expect(res.status).toBe(401);
    }
    const blocked = await post(validBody(), KEY, limited);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(JSON.stringify(blocked.body)).not.toContain(KEY);
  });

  it('sayac uygulama ornegine ozel: dolan ornek digerini etkilemez', async () => {
    const { createApp } = await import('../src/app.ts');
    const first = createApp({ scaleDeviceKey: KEY, scaleReadingLimit: 1 });
    const second = createApp({ scaleDeviceKey: KEY, scaleReadingLimit: 1 });
    expect((await post(validBody(), KEY, first)).status).toBe(201);
    expect((await post(validBody(), KEY, first)).status).toBe(429);
    expect((await post(validBody(), KEY, second)).status).toBe(201);
  });
});
