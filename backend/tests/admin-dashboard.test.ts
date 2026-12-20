import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-admin-dash-'));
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
type Prisma = typeof import('../src/shared/db.ts').prisma;
let app: App;
let prisma: Prisma;
let citizenCookie: string;
let operatorCookie: string;
let adminCookie: string;
let citizenId: string;
let wasteTypeIds: string[] = [];
let pointId: string;

const API = '/api/v1';

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);
  const { createApp } = await import('../src/app.ts');
  const db = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  prisma = db.prisma;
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
  const admin = await prisma.user.findFirstOrThrow({ where: { role: 'ADMIN' } });
  citizenId = citizen.id;
  citizenCookie = await sessionFor(citizen.id);
  operatorCookie = await sessionFor(operator.id);
  adminCookie = await sessionFor(admin.id);

  const types = await prisma.wasteType.findMany({ where: { active: true } });
  wasteTypeIds = types.map((t) => t.id);
  pointId = (
    await prisma.collectionPoint.findFirstOrThrow({ where: { operatorId: operator.id, active: true } })
  ).id;
}, 120_000);

afterAll(async () => {
  await prisma?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

const dashboard = (cookie?: string) => {
  const r = request(app).get(`${API}/admin/dashboard`);
  return cookie ? r.set('Cookie', cookie) : r;
};

async function mkVerified(wasteTypeId: string, over: Record<string, unknown> = {}): Promise<string> {
  const d = await prisma.deposit.create({
    data: {
      userId: citizenId,
      wasteTypeId,
      pointId,
      declaredWeightG: 10_000,
      status: 'VERIFIED',
      quality: 'normal',
      weightSource: 'MANUAL',
      verifiedWeightG: 8_000,
      co2eAvoidedG: 2_300,
      energyWh: 4_100,
      coefficientVersion: 'test',
      verifiedAt: new Date(),
      points: 50,
      ...over,
    },
  });
  return d.id;
}

// Beklenen toplamlar dogrudan prisma ile VERIFIED kayitlardan.
async function expectedTotals() {
  const rows = await prisma.deposit.findMany({ where: { status: 'VERIFIED' } });
  const sum = (f: (r: (typeof rows)[number]) => number | null | undefined) =>
    rows.reduce((a, r) => a + (f(r) ?? 0), 0);
  return {
    verifiedKg: sum((r) => r.verifiedWeightG) / 1000,
    co2eAvoidedKg: sum((r) => r.co2eAvoidedG) / 1000,
    energyKwh: sum((r) => r.energyWh) / 1000,
    pendingCount: await prisma.deposit.count({ where: { status: 'PENDING' } }),
    userCount: await prisma.user.count({ where: { role: 'CITIZEN' } }),
  };
}

describe('GET /admin/dashboard yetki', () => {
  it('oturumsuz -> 401', async () => {
    const res = await dashboard();
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('CITIZEN -> 403', async () => {
    const res = await dashboard(citizenCookie);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toEqual(expect.any(String));
    expect(res.body.verifiedKg).toBeUndefined();
  });

  it('OPERATOR -> 403', async () => {
    const res = await dashboard(operatorCookie);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toEqual(expect.any(String));
    expect(res.body.verifiedKg).toBeUndefined();
  });

  it('ADMIN -> 200', async () => {
    expect((await dashboard(adminCookie)).status).toBe(200);
  });
});

describe('GET /admin/dashboard sema', () => {
  it('zorunlu alanlar, tipler, fazla/hassas alan yok', async () => {
    const res = await dashboard(adminCookie);
    expect(res.status).toBe(200);
    const b = res.body as Record<string, unknown>;
    const required = [
      'verifiedKg', 'co2eAvoidedKg', 'energyKwh', 'userCount',
      'pendingCount', 'byWasteType', 'includesDemoData', 'methodology',
    ];
    for (const k of required) expect(b, k).toHaveProperty(k);
    expect(Object.keys(b).sort()).toEqual([...required].sort());
    expect(typeof b.verifiedKg).toBe('number');
    expect(typeof b.co2eAvoidedKg).toBe('number');
    expect(typeof b.energyKwh).toBe('number');
    expect(Number.isInteger(b.userCount)).toBe(true);
    expect(Number.isInteger(b.pendingCount)).toBe(true);
    expect(Array.isArray(b.byWasteType)).toBe(true);
    expect(typeof b.includesDemoData).toBe('boolean');

    for (const row of b.byWasteType as Array<Record<string, unknown>>) {
      expect(typeof row.code).toBe('string');
      expect(typeof row.name).toBe('string');
      expect(typeof row.verifiedKg).toBe('number');
    }
    const m = b.methodology as Record<string, unknown>;
    expect(typeof m.coefficientVersion).toBe('string');
    expect(typeof m.climateSource).toBe('string');
    expect(typeof m.note).toBe('string');

    const raw = JSON.stringify(b).toLowerCase();
    expect(raw).not.toContain('passwordhash');
    expect(raw).not.toContain('password');
    expect(raw).not.toContain('email');
  });
});

describe('A-09: toplam = VERIFIED kayit toplami', () => {
  it('uc, prisma VERIFIED toplamlariyla ayni (gram->kg, Wh->kWh)', async () => {
    await mkVerified(wasteTypeIds[0] ?? '', { verifiedWeightG: 12_345, co2eAvoidedG: 3_456, energyWh: 5_678 });
    const exp = await expectedTotals();
    const res = await dashboard(adminCookie);
    expect(res.status).toBe(200);
    expect(res.body.verifiedKg).toBeCloseTo(exp.verifiedKg, 3);
    expect(res.body.co2eAvoidedKg).toBeCloseTo(exp.co2eAvoidedKg, 3);
    expect(res.body.energyKwh).toBeCloseTo(exp.energyKwh, 3);
    expect(res.body.pendingCount).toBe(exp.pendingCount);
  });

  it('yeni VERIFIED teslim toplami tam kendi degeri kadar artirir', async () => {
    const before = (await dashboard(adminCookie)).body;
    await mkVerified(wasteTypeIds[0] ?? '', { verifiedWeightG: 6_000, co2eAvoidedG: 1_500, energyWh: 2_500 });
    const after = (await dashboard(adminCookie)).body;
    expect(after.verifiedKg - before.verifiedKg).toBeCloseTo(6, 3);
    expect(after.co2eAvoidedKg - before.co2eAvoidedKg).toBeCloseTo(1.5, 3);
    expect(after.energyKwh - before.energyKwh).toBeCloseTo(2.5, 3);
  });

  it('PENDING pendingCount +1; REJECTED toplamlari degistirmez, pendingCount -1', async () => {
    const before = (await dashboard(adminCookie)).body;
    const created = await request(app)
      .post(`${API}/deposits`)
      .set('Cookie', citizenCookie)
      .send({ wasteTypeId: wasteTypeIds[0], collectionPointId: pointId, declaredWeightKg: 9.5 });
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    const pending = (await dashboard(adminCookie)).body;
    expect(pending.pendingCount).toBe(before.pendingCount + 1);
    expect(pending.verifiedKg).toBeCloseTo(before.verifiedKg, 6);
    expect(pending.co2eAvoidedKg).toBeCloseTo(before.co2eAvoidedKg, 6);
    expect(pending.energyKwh).toBeCloseTo(before.energyKwh, 6);

    const rej = await request(app)
      .post(`${API}/operator/deposits/${id}/reject`)
      .set('Cookie', operatorCookie)
      .send({ reason: 'uygunsuz atik' });
    expect(rej.status).toBe(200);

    const after = (await dashboard(adminCookie)).body;
    expect(after.pendingCount).toBe(before.pendingCount);
    expect(after.verifiedKg).toBeCloseTo(before.verifiedKg, 6);
    expect(after.co2eAvoidedKg).toBeCloseTo(before.co2eAvoidedKg, 6);
    expect(after.energyKwh).toBeCloseTo(before.energyKwh, 6);
  });

  it('dogrudan eklenen REJECTED kaydi (buyuk degerli) toplama girmez', async () => {
    const before = (await dashboard(adminCookie)).body;
    await prisma.deposit.create({
      data: {
        userId: citizenId, wasteTypeId: wasteTypeIds[0] ?? '', pointId, declaredWeightG: 10_000,
        status: 'REJECTED', rejectReason: 'test',
        verifiedWeightG: 99_000, co2eAvoidedG: 99_000, energyWh: 99_000,
      },
    });
    const after = (await dashboard(adminCookie)).body;
    expect(after.verifiedKg).toBeCloseTo(before.verifiedKg, 6);
    expect(after.co2eAvoidedKg).toBeCloseTo(before.co2eAvoidedKg, 6);
    expect(after.energyKwh).toBeCloseTo(before.energyKwh, 6);
  });
});

describe('byWasteType', () => {
  it('her eleman o turun VERIFIED toplami; toplam verifiedKg; >0; azalan', async () => {
    // En az iki tur icin farkli buyuklukte VERIFIED kayit.
    const [t0, t1] = wasteTypeIds;
    await mkVerified(t0 ?? '', { verifiedWeightG: 3_000 });
    if (t1) await mkVerified(t1, { verifiedWeightG: 21_000 });

    const res = await dashboard(adminCookie);
    expect(res.status).toBe(200);
    const list = res.body.byWasteType as Array<{ code: string; name: string; verifiedKg: number }>;
    expect(list.length).toBeGreaterThan(0);

    const rows = await prisma.deposit.findMany({
      where: { status: 'VERIFIED' },
      include: { wasteType: true },
    });
    const perCode = new Map<string, number>();
    for (const r of rows) {
      perCode.set(r.wasteType.code, (perCode.get(r.wasteType.code) ?? 0) + (r.verifiedWeightG ?? 0) / 1000);
    }
    for (const el of list) {
      expect(perCode.has(el.code), el.code).toBe(true);
      expect(el.verifiedKg).toBeCloseTo(perCode.get(el.code) ?? NaN, 3);
      expect(el.verifiedKg).toBeGreaterThan(0);
    }
    expect(new Set(list.map((e) => e.code)).size).toBe(list.length);
    const total = list.reduce((a, e) => a + e.verifiedKg, 0);
    expect(total).toBeCloseTo(res.body.verifiedKg, 3);
    for (let i = 1; i < list.length; i++) {
      expect((list[i - 1]?.verifiedKg ?? 0) >= (list[i]?.verifiedKg ?? 0)).toBe(true);
    }
  });

  it('VERIFIED kaydi olmayan tur listede yok', async () => {
    // On kosul: yalniz PENDING ve REJECTED teslimi olan bir tur kesin olarak var olsun.
    const unverified = await prisma.wasteType.create({
      data: {
        code: 'TEST_UNVERIFIED_ONLY',
        name: 'Sentetik dogrulanmamis tur',
        pointFactor: 1,
        ts: 0.2,
        vs: 0.9,
        bmp: 0.4,
        climateFactorKey: 'food',
      },
    });
    for (const status of ['PENDING', 'REJECTED'] as const) {
      await prisma.deposit.create({
        data: { userId: citizenId, wasteTypeId: unverified.id, pointId, declaredWeightG: 4_000, status },
      });
    }
    const res = await dashboard(adminCookie);
    expect((res.body.byWasteType as Array<{ code: string }>).some((e) => e.code === unverified.code)).toBe(false);
    const list = res.body.byWasteType as Array<{ code: string }>;
    const verifiedTypeCodes = new Set(
      (
        await prisma.deposit.findMany({ where: { status: 'VERIFIED' }, include: { wasteType: true } })
      ).map((r) => r.wasteType.code),
    );
    for (const el of list) expect(verifiedTypeCodes.has(el.code)).toBe(true);
    expect(list.length).toBe(verifiedTypeCodes.size);
  });
});

describe('userCount', () => {
  it('CITIZEN sayisi (prisma ile ayni); OPERATOR/ADMIN sayilmaz', async () => {
    const exp = await prisma.user.count({ where: { role: 'CITIZEN' } });
    const res = await dashboard(adminCookie);
    expect(res.body.userCount).toBe(exp);
    expect(res.body.userCount).toBeLessThan(await prisma.user.count());
  });

  it('yeni vatandas kaydi userCount +1', async () => {
    const before = (await dashboard(adminCookie)).body.userCount as number;
    const reg = await request(app)
      .post(`${API}/auth/register`)
      .send({ name: 'Sentetik Yeni', email: 'yeni-dash@test.waste', password: 'SentetikParola123' }); // gitleaks:allow (sentetik test parolasi)
    expect(reg.status).toBe(201);
    const after = (await dashboard(adminCookie)).body.userCount as number;
    expect(after).toBe(before + 1);
    expect(after).toBe(await prisma.user.count({ where: { role: 'CITIZEN' } }));
  });
});

describe('includesDemoData', () => {
  it('demo vatandas ya da demo VERIFIED/PENDING teslim varsa true (prisma ile hesaplanan beklenti)', async () => {
    const exp =
      (await prisma.user.count({ where: { role: 'CITIZEN', isDemo: true } })) > 0 ||
      (await prisma.deposit.count({
        where: { status: { in: ['VERIFIED', 'PENDING'] }, user: { isDemo: true } },
      })) > 0;
    const res = await dashboard(adminCookie);
    expect(res.body.includesDemoData).toBe(exp);
  });

  it('demo kullanicinin VERIFIED teslimi eklenince true', async () => {
    const demo = await prisma.user.findFirstOrThrow({ where: { isDemo: true, role: 'CITIZEN' } });
    await mkVerified(wasteTypeIds[0] ?? '', { userId: demo.id });
    const res = await dashboard(adminCookie);
    expect(res.body.includesDemoData).toBe(true);
  });

  it('seed demo vatandasi userCount icinde sayildigi icin bayrak true', async () => {
    // On kosul: seed demo vatandas olusturur; yoksa test bos gecmesin.
    expect(await prisma.user.count({ where: { role: 'CITIZEN', isDemo: true } })).toBeGreaterThan(0);
    expect((await dashboard(adminCookie)).body.includesDemoData).toBe(true);
  });
});
