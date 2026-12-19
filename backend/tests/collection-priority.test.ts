import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { EngineError } from '../src/engine/types.ts';
import type {
  CollectionPriorityCalculator,
  PendingTypeLoad,
  PriorityResult,
} from '../src/modules/priority/types.ts';

// Sozlesme: ADR-0009 (A-10..A-14) ve T-71 arayuz sozlesmesi. Engine henuz yok: hesap sahte ve deterministiktir.
// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-priority-'));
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
const URL = `${API}/operator/collection-priority`;
const NOW = new Date('2026-12-19T12:00:00.000Z');
const T0 = new Date('2026-12-19T10:00:00.000Z');
const T1 = new Date('2026-12-19T11:00:00.000Z');
const T2 = new Date('2026-12-19T11:30:00.000Z');
const BEFORE_T0 = new Date('2026-12-19T06:00:00.000Z');

interface Call {
  capacityKg: number;
  loads: PendingTypeLoad[];
  now: Date;
}
const calls: Call[] = [];

/** Skor = toplam beyan kg (0-100 arasi kesilir), kapasiteden bagimsiz; bilesenler sabit (yuvarlama sinanir). */
const fake: CollectionPriorityCalculator = (capacityKg, loads, now): PriorityResult => {
  calls.push({ capacityKg, loads, now });
  if (!(capacityKg > 0)) throw new EngineError('INVALID_CAPACITY', 'capacityKg gecersiz');
  const kg = loads.reduce((sum, l) => sum + l.declaredWeightG, 0) / 1000;
  const score = Math.min(100, Math.round(kg));
  return {
    score,
    level: score >= 75 ? 'HIGH' : score >= 45 ? 'MEDIUM' : 'LOW',
    levelReason: 'SCORE',
    components: { fill: 33.333, wait: 66.666, energy: 12.349 },
    coefficientVersion: 'test-v',
  };
};

type App = import('express').Express;
let app: App;
let createApp: typeof import('../src/app.ts').createApp;
let prismaClient: typeof import('../src/shared/db.ts').prisma;
let coefficientsVersion: string;

let adminCookie: string;
let citizenCookie: string;
let opACookie: string;
let opBCookie: string;
let opCCookie: string; // noktasi olmayan gorevli

const ids: Record<string, string> = {};
let typeCodes: [string, string];

const get = (cookie?: string) => {
  const r = request(app).get(URL);
  return cookie ? r.set('Cookie', cookie) : r;
};
interface Row {
  pointId: string;
  name: string;
  score: number | null;
  level: string;
  pendingCount: number;
  pendingDeclaredKg: number;
  oldestPendingAt: string | null;
  includesDemoData: boolean;
}
const byId = (rows: Row[], id: string): Row => {
  const row = rows.find((r) => r.pointId === id);
  if (!row) throw new Error(`nokta yanitta yok: ${id}`);
  return row;
};

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);
  ({ createApp } = await import('../src/app.ts'));
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  const { loadCoefficients } = await import('../src/config/coefficients.ts');
  prismaClient = prisma;
  coefficientsVersion = loadCoefficients().version;

  async function sessionFor(userId: string): Promise<string> {
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    return `${SESSION_COOKIE}=${token}`;
  }
  const newUser = (name: string, role: string) =>
    prisma.user.create({
      data: { name, email: `${name}@priority.test`, passwordHash: 'x-not-a-real-hash', role },
    });

  const admin = await prisma.user.findFirstOrThrow({ where: { role: 'ADMIN' } });
  const citizen = await prisma.user.findFirstOrThrow({ where: { role: 'CITIZEN' } });
  const opA = await newUser('opa', 'OPERATOR');
  const opB = await newUser('opb', 'OPERATOR');
  const opC = await newUser('opc', 'OPERATOR');
  adminCookie = await sessionFor(admin.id);
  citizenCookie = await sessionFor(citizen.id);
  opACookie = await sessionFor(opA.id);
  opBCookie = await sessionFor(opB.id);
  opCCookie = await sessionFor(opC.id);

  const types = await prisma.wasteType.findMany({ where: { active: true }, orderBy: { code: 'asc' }, take: 2 });
  if (types.length < 2) throw new Error('Test icin en az iki aktif atik turu gerekir');
  const [t1, t2] = types as [(typeof types)[0], (typeof types)[0]];
  typeCodes = [t1.code, t2.code];

  // Kapasiteler benzersiz: sahte hesabin cagrilari kapasiteyle noktaya esleniyor.
  const point = async (key: string, name: string, capacityKg: number, operatorId: string, active = true) => {
    const p = await prisma.collectionPoint.create({ data: { name, capacityKg, operatorId, active } });
    ids[key] = p.id;
  };
  await point('dolu', 'Dolu', 110, opA.id);
  await point('alfa', 'Alfa', 101, opA.id);
  await point('beta', 'Beta', 102, opA.id);
  await point('zeta', 'Zeta', 103, opA.id);
  await point('bos', 'Bos', 104, opA.id);
  await point('ondalik', 'Ondalik', 105, opA.id);
  await point('bozuk', 'Bozuk', 0, opA.id);
  await point('pasif', 'Pasif', 106, opA.id, false);
  await point('baskasi', 'Baskasi', 107, opB.id);

  const dep = (
    key: string,
    wasteTypeId: string,
    declaredWeightG: number,
    createdAt: Date,
    extra: { status?: string; isDemo?: boolean } = {},
  ) =>
    prisma.deposit.create({
      data: { userId: citizen.id, wasteTypeId, pointId: ids[key]!, declaredWeightG, createdAt, ...extra },
    });

  await dep('dolu', t1.id, 90_000, T1);
  // Ayni tur iki teslim: tek kayit, gram toplami 60000, en eski T0.
  await dep('alfa', t1.id, 20_000, T1);
  await dep('alfa', t1.id, 40_000, T0);
  // Iki tur, biri demo.
  await dep('beta', t1.id, 30_000, T1);
  await dep('beta', t2.id, 30_000, T1, { isDemo: true });
  // Zeta: PENDING 60 kg + sonuclanmis teslimler (girmemeli; daha eski tarihli, sizarsa oldestPendingAt kayar).
  await dep('zeta', t1.id, 60_000, T1);
  await dep('zeta', t1.id, 100_000, BEFORE_T0, { status: 'VERIFIED' });
  await dep('zeta', t2.id, 5_000, BEFORE_T0, { status: 'REJECTED' });
  // 0.1 + 0.2 kg: float kaymasi olmamali.
  await dep('ondalik', t1.id, 100, T2);
  await dep('ondalik', t1.id, 200, T2);
  // Bozuk kapasite, bir PENDING teslim.
  await dep('bozuk', t1.id, 3_000, T0);
  // Pasif ve baskasinin noktasi.
  await dep('pasif', t1.id, 80_000, T0);
  await dep('baskasi', t1.id, 80_000, T0);
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

beforeEach(() => {
  calls.length = 0;
  app = createApp({ collectionPriorityCalculator: fake, clock: () => NOW });
});

describe('A-10 yetki ve etkin degil durum', () => {
  it('oturumsuz istek 401', async () => {
    expect((await get()).status).toBe(401);
  });

  it('CITIZEN 403', async () => {
    expect((await get(citizenCookie)).status).toBe(403);
  });

  it('calculate verilmezse uc yok: oturumsuz, gorevli ve yonetici icin 404', async () => {
    app = createApp();
    expect((await get()).status).toBe(404);
    expect((await get(opACookie)).status).toBe(404);
    expect((await get(adminCookie)).status).toBe(404);
  });
});

describe('A-11 kapsam', () => {
  it('OPERATOR yalniz kendi aktif noktalarini gorur', async () => {
    const res = await get(opACookie);
    expect(res.status).toBe(200);
    const got = (res.body as Array<{ pointId: string }>).map((r) => r.pointId).sort();
    const want = ['dolu', 'alfa', 'beta', 'zeta', 'bos', 'ondalik', 'bozuk'].map((k) => ids[k]!).sort();
    expect(got).toEqual(want);
    expect(got).not.toContain(ids.pasif);
    expect(got).not.toContain(ids.baskasi);
    // Baskasinin ve pasif noktanin hesabi hic cagrilmaz.
    expect(calls.map((c) => c.capacityKg)).not.toContain(106);
    expect(calls.map((c) => c.capacityKg)).not.toContain(107);
  });

  it('baska gorevli yalniz kendi noktasini gorur', async () => {
    const res = await get(opBCookie);
    expect(res.status).toBe(200);
    expect((res.body as Array<{ pointId: string }>).map((r) => r.pointId)).toEqual([ids.baskasi]);
  });

  it('ADMIN tum aktif noktalari gorur, pasifleri gormez', async () => {
    const res = await get(adminCookie);
    expect(res.status).toBe(200);
    const got = (res.body as Array<{ pointId: string }>).map((r) => r.pointId);
    for (const k of ['dolu', 'alfa', 'beta', 'zeta', 'bos', 'ondalik', 'bozuk', 'baskasi']) {
      expect(got).toContain(ids[k]);
    }
    expect(got).not.toContain(ids.pasif);
    const inactive = await prismaClient.collectionPoint.findMany({ where: { active: false }, select: { id: true } });
    for (const p of inactive) expect(got).not.toContain(p.id);
  });

  it('noktasi olmayan gorevli 200 ve bos dizi', async () => {
    const res = await get(opCCookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    expect(calls).toHaveLength(0);
  });
});

describe('A-12 yalniz PENDING girer, yan etki yok', () => {
  it('VERIFIED ve REJECTED teslimler loads ve toplamlara girmez', async () => {
    const res = await get(opACookie);
    const zeta = byId(res.body, ids.zeta!);
    expect(zeta.pendingCount).toBe(1);
    expect(zeta.pendingDeclaredKg).toBe(60);
    expect(zeta.oldestPendingAt).toBe(T1.toISOString());
    const call = calls.find((c) => c.capacityKg === 103)!;
    expect(call.loads).toHaveLength(1);
    expect(call.loads[0]).toMatchObject({ wasteTypeCode: typeCodes[0], declaredWeightG: 60_000 });
    expect(call.loads[0]!.oldestCreatedAt.getTime()).toBe(T1.getTime());
  });

  it('uc cagrisi /admin/dashboard ve /me/summary yanitlarini degistirmez', async () => {
    const dash = () => request(app).get(`${API}/admin/dashboard`).set('Cookie', adminCookie);
    const sum = () => request(app).get(`${API}/me/summary`).set('Cookie', citizenCookie);
    const [d0, s0] = [await dash(), await sum()];
    expect(d0.status).toBe(200);
    expect(s0.status).toBe(200);
    expect((await get(adminCookie)).status).toBe(200);
    expect((await get(opACookie)).status).toBe(200);
    const [d1, s1] = [await dash(), await sum()];
    expect(d1.body).toEqual(d0.body);
    expect(s1.body).toEqual(s0.body);
  });
});

describe('A-13 yanit sozlesmesi', () => {
  it('her oge tam alan kumesine sahip, basis sabit', async () => {
    const res = await get(adminCookie);
    expect(res.body.length).toBeGreaterThan(0);
    for (const row of res.body as Array<Record<string, unknown>>) {
      expect(Object.keys(row).sort()).toEqual(
        [
          'basis',
          'coefficientVersion',
          'components',
          'error',
          'includesDemoData',
          'level',
          'levelReason',
          'name',
          'oldestPendingAt',
          'pendingCount',
          'pendingDeclaredKg',
          'pointId',
          'score',
        ].sort(),
      );
      expect(row.basis).toBe('DECLARED_PENDING');
    }
  });

  it('ornek nokta: alanlar ve degerler', async () => {
    const res = await get(opACookie);
    expect(byId(res.body, ids.dolu!)).toEqual({
      pointId: ids.dolu,
      name: 'Dolu',
      score: 90,
      level: 'HIGH',
      levelReason: 'SCORE',
      pendingCount: 1,
      pendingDeclaredKg: 90,
      oldestPendingAt: T1.toISOString(),
      components: { fill: 33.3, wait: 66.7, energy: 12.3 },
      includesDemoData: false,
      coefficientVersion: 'test-v',
      basis: 'DECLARED_PENDING',
      error: null,
    });
  });

  it('loads nokta x tur basina toplanir: ayni tur tek kayit, gram toplami, en eski createdAt', async () => {
    await get(opACookie);
    const alfa = calls.find((c) => c.capacityKg === 101)!;
    expect(alfa.loads).toHaveLength(1);
    expect(alfa.loads[0]!.wasteTypeCode).toBe(typeCodes[0]);
    expect(alfa.loads[0]!.declaredWeightG).toBe(60_000);
    expect(alfa.loads[0]!.oldestCreatedAt.getTime()).toBe(T0.getTime());

    const beta = calls.find((c) => c.capacityKg === 102)!;
    const sorted = [...beta.loads].sort((a, b) => a.wasteTypeCode.localeCompare(b.wasteTypeCode));
    expect(sorted.map((l) => [l.wasteTypeCode, l.declaredWeightG])).toEqual([
      [typeCodes[0], 30_000],
      [typeCodes[1], 30_000],
    ]);
  });

  it('PENDING teslimi olmayan nokta bos loads ile hesaplanir, oldestPendingAt null', async () => {
    const res = await get(opACookie);
    const bos = byId(res.body, ids.bos!);
    expect(bos).toMatchObject({ pendingCount: 0, pendingDeclaredKg: 0, oldestPendingAt: null, score: 0, level: 'LOW' });
    const call = calls.find((c) => c.capacityKg === 104)!;
    expect(call.loads).toEqual([]);
  });

  it('0.1 + 0.2 kg teslim pendingDeclaredKg tam 0.3', async () => {
    const res = await get(opACookie);
    const row = byId(res.body, ids.ondalik!);
    expect(row.pendingCount).toBe(2);
    expect(row.pendingDeclaredKg).toBe(0.3);
  });

  it('demo PENDING teslim includesDemoData true, digerleri false', async () => {
    const res = await get(opACookie);
    expect(byId(res.body, ids.beta!).includesDemoData).toBe(true);
    for (const k of ['dolu', 'alfa', 'zeta', 'bos', 'ondalik', 'bozuk']) {
      expect(byId(res.body, ids[k]!).includesDemoData).toBe(false);
    }
  });

  it('now olarak clock degeri gecer ve her nokta icin bir kez hesaplanir', async () => {
    await get(opACookie);
    expect(calls).toHaveLength(7);
    for (const c of calls) expect(c.now.getTime()).toBe(NOW.getTime());
  });

  it('sira: score azalan, esitlikte oldestPendingAt artan (null sonda), sonra name; UNKNOWN en sonda', async () => {
    const res = await get(opACookie);
    const order = (res.body as Array<{ pointId: string }>).map((r) => r.pointId);
    expect(order).toEqual(['dolu', 'alfa', 'beta', 'zeta', 'ondalik', 'bos', 'bozuk'].map((k) => ids[k]));
  });

  it('esit skor ve esit oldestPendingAt: name artan (Beta, Zeta)', async () => {
    const res = await get(opACookie);
    const names = (res.body as Array<{ name: string; score: number; oldestPendingAt: string }>)
      .filter((r) => r.score === 60 && r.oldestPendingAt === T1.toISOString())
      .map((r) => r.name);
    expect(names).toEqual(['Beta', 'Zeta']);
  });
});

describe('A-14 hata yalitimi', () => {
  it('capacityKg 0: 200, o nokta UNKNOWN + INVALID_CAPACITY, digerleri normal', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const res = await get(opACookie);
      expect(res.status).toBe(200);
      const rows = res.body as Row[];
      expect(rows[rows.length - 1]!.pointId).toBe(ids.bozuk);
      expect(byId(rows, ids.bozuk!)).toEqual({
        pointId: ids.bozuk,
        name: 'Bozuk',
        score: null,
        level: 'UNKNOWN',
        levelReason: null,
        pendingCount: 1,
        pendingDeclaredKg: 3,
        oldestPendingAt: T0.toISOString(),
        components: null,
        includesDemoData: false,
        coefficientVersion: coefficientsVersion,
        basis: 'DECLARED_PENDING',
        error: { code: 'INVALID_CAPACITY', message: expect.any(String) },
      });
      // Diger noktalar normal skorlu.
      expect(byId(rows, ids.dolu!)).toMatchObject({ score: 90, level: 'HIGH', error: null });
      expect(rows.filter((r) => r.level === 'UNKNOWN')).toHaveLength(1);
      // Log yalniz pointId ve kod icerir.
      // Tam olarak tek satir: pointId ve kod; hata mesaji ya da kisisel veri yok.
      expect(errSpy.mock.calls).toEqual([[`collection-priority error: pointId=${ids.bozuk!} code=INVALID_CAPACITY`]]);
    } finally {
      errSpy.mockRestore();
    }
  });

  it('hesap gecersiz sonuc donerse (score 150) 500, 422 degil', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      app = createApp({
        collectionPriorityCalculator: () => ({
          score: 150,
          level: 'HIGH',
          levelReason: 'SCORE',
          components: { fill: 0, wait: 0, energy: 0 },
          coefficientVersion: 'test-v',
        }),
        clock: () => NOW,
      });
      const res = await get(opACookie);
      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_ERROR');
    } finally {
      errSpy.mockRestore();
    }
  });

  it('EngineError disi hata yutulmaz: 500', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      app = createApp({
        collectionPriorityCalculator: () => {
          throw new Error('beklenmeyen');
        },
        clock: () => NOW,
      });
      expect((await get(opACookie)).status).toBe(500);
    } finally {
      errSpy.mockRestore();
    }
  });
});
