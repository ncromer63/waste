import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-verify-tx-'));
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

interface WasteTypeConfig {
  code: string;
  name: string;
  point_factor: number;
  ts: number;
  vs: number;
  bmp: number;
  climate_factor_key: string;
}

interface CoefficientsConfig {
  version: string;
  climate: {
    short_ton_kg: number;
    factors: Record<string, { landfill: number; anaerobic_digestion_dry_curing: number }>;
  };
  energy: {
    methane_lhv_kwh_per_m3: number;
  };
  quality_multipliers: Record<'good' | 'normal' | 'low' | 'rejected', number>;
  waste_types: WasteTypeConfig[];
}

const coefficientsPath = join(backendDir, '..', 'config', 'coefficients.json');
const coefficients = JSON.parse(readFileSync(coefficientsPath, 'utf8')) as CoefficientsConfig;

type Quality = 'good' | 'normal' | 'low';

interface ExpectedImpact {
  points: number;
  co2eAvoidedKg: number;
  co2eAvoidedG: number;
  methaneM3: number;
  methaneL: number;
  energyKwh: number;
  energyWh: number;
}

// Sozlesme ve config/coefficients.json uzerinden beklenen motor ciktilari:
// - Puan (E-01): floor(kg * point_factor * quality_multiplier)
// - CO2e (E-03): kg * (landfill - anaerobic_digestion_dry_curing) * 1000 / short_ton_kg
// - Enerji (E-04): V(CH4) = kg * ts * vs * bmp; E = V(CH4) * methane_lhv_kwh_per_m3
function expectedImpact(wasteCode: string, weightKg: number, quality: Quality): ExpectedImpact {
  const wasteType = coefficients.waste_types.find((item) => item.code === wasteCode);
  if (!wasteType) throw new Error(`Atik turu katsayisi bulunamadi: ${wasteCode}`);
  const climateFactor = coefficients.climate.factors[wasteType.climate_factor_key];
  if (!climateFactor) throw new Error(`Iklim faktoru bulunamadi: ${wasteType.climate_factor_key}`);

  const points = Math.floor(
    weightKg * wasteType.point_factor * coefficients.quality_multipliers[quality],
  );
  const co2eAvoidedKg =
    (weightKg * (climateFactor.landfill - climateFactor.anaerobic_digestion_dry_curing) * 1000) /
    coefficients.climate.short_ton_kg;
  const methaneM3 = weightKg * wasteType.ts * wasteType.vs * wasteType.bmp;
  const energyKwh = methaneM3 * coefficients.energy.methane_lhv_kwh_per_m3;

  return {
    points,
    co2eAvoidedKg,
    co2eAvoidedG: Math.round(co2eAvoidedKg * 1000),
    methaneM3,
    methaneL: Math.round(methaneM3 * 1000),
    energyKwh,
    energyWh: Math.round(energyKwh * 1000),
  };
}

type App = import('express').Express;
let app: App;
let prismaClient: typeof import('../src/shared/db.ts').prisma;
let operatorCookie: string;
let citizenId: string;
let operatorId: string;
let fruitVegId: string;
let coffeeId: string;
let ownPointId: string;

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
  citizenId = citizen.id;
  operatorId = operator.id;
  operatorCookie = await sessionFor(operator.id);

  fruitVegId = (await prisma.wasteType.findUniqueOrThrow({ where: { code: 'FRUIT_VEG' } })).id;
  coffeeId = (await prisma.wasteType.findUniqueOrThrow({ where: { code: 'COFFEE' } })).id;
  ownPointId = (
    await prisma.collectionPoint.findFirstOrThrow({ where: { operatorId: operator.id, active: true } })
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

async function makeDeposit(
  over: { wasteTypeId?: string; pointId?: string; declaredWeightG?: number } = {},
): Promise<string> {
  const deposit = await prismaClient.deposit.create({
    data: {
      userId: citizenId,
      wasteTypeId: over.wasteTypeId ?? fruitVegId,
      pointId: over.pointId ?? ownPointId,
      declaredWeightG: over.declaredWeightG ?? 5_000,
    },
  });
  return deposit.id;
}

const verifyBody = (over: Record<string, unknown> = {}) => ({
  verifiedWeightKg: 5,
  quality: 'good',
  weightSource: 'MANUAL',
  ...over,
});

const verify = (id: string, payload: unknown) =>
  request(app)
    .post(`${API}/operator/deposits/${id}/verify`)
    .set('Cookie', operatorCookie)
    .send(payload as object);

const reject = (id: string, payload: unknown) =>
  request(app)
    .post(`${API}/operator/deposits/${id}/reject`)
    .set('Cookie', operatorCookie)
    .send(payload as object);

describe('T-40: Dogrulama transaction ve puan/iklim/enerji hesabi', () => {
  it('verify olumlu (E-01): VERIFIED, points=60, CO2e/enerji/version ve veritabani kayitlari', async () => {
    const id = await makeDeposit({ wasteTypeId: fruitVegId, declaredWeightG: 5_000 });
    const expected = expectedImpact('FRUIT_VEG', 5, 'good');
    expect(expected.points).toBe(60);

    const res = await verify(id, verifyBody({ verifiedWeightKg: 5, quality: 'good', weightSource: 'MANUAL' }));
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.status).toBe('VERIFIED');
    expect(res.body.verifiedWeightKg).toBe(5);
    expect(res.body.quality).toBe('good');
    expect(res.body.weightSource).toBe('MANUAL');
    expect(res.body.points).toBeGreaterThan(0);
    expect(res.body.points).toBe(expected.points);
    expect(typeof res.body.co2eAvoidedKg).toBe('number');
    expect(Math.abs(res.body.co2eAvoidedKg - expected.co2eAvoidedKg)).toBeLessThanOrEqual(0.01);
    expect(typeof res.body.energyKwh).toBe('number');
    expect(Math.abs(res.body.energyKwh - expected.energyKwh)).toBeLessThanOrEqual(0.01);
    expect(res.body.coefficientVersion).toBe(coefficients.version);
    expect(typeof res.body.verifiedAt).toBe('string');
    expect(Number.isNaN(Date.parse(res.body.verifiedAt))).toBe(false);

    // Veritabani: Deposit alanlari (tamsayi gram / litre / Wh)
    const depositRow = await prismaClient.deposit.findUniqueOrThrow({ where: { id } });
    expect(depositRow.status).toBe('VERIFIED');
    expect(depositRow.verifiedWeightG).toBe(5_000);
    expect(depositRow.points).toBe(expected.points);
    expect(depositRow.coefficientVersion).toBe(coefficients.version);
    expect(depositRow.verifiedById).toBe(operatorId);
    expect(depositRow.verifiedAt).not.toBeNull();
    expect(depositRow.co2eAvoidedG).toEqual(expect.any(Number));
    expect(Math.abs((depositRow.co2eAvoidedG ?? 0) - expected.co2eAvoidedG)).toBeLessThanOrEqual(10);
    expect(depositRow.methaneL).toEqual(expect.any(Number));
    expect(Math.abs((depositRow.methaneL ?? 0) - expected.methaneL)).toBeLessThanOrEqual(10);
    expect(depositRow.energyWh).toEqual(expect.any(Number));
    expect(Math.abs((depositRow.energyWh ?? 0) - expected.energyWh)).toBeLessThanOrEqual(15);

    // Veritabani: PointTransaction tam 1 kayit
    const txs = await prismaClient.pointTransaction.findMany({ where: { depositId: id } });
    expect(txs).toHaveLength(1);
    const [tx] = txs;
    expect(tx).toBeDefined();
    if (!tx) throw new Error('PointTransaction bulunamadi');
    expect(tx.type).toBe('EARN');
    expect(tx.amount).toBe(res.body.points);
    expect(tx.idempotencyKey).toBe(`deposit:${id}:earn`);
    expect(tx.userId).toBe(citizenId);
    expect(tx.depositId).toBe(id);

    // Veritabani: AuditLog kaydi
    expect(await prismaClient.auditLog.count({ where: { entityId: id } })).toBeGreaterThanOrEqual(1);
  });

  it('verify olumlu (E-03/E-04 olcegi ve farkli tur/kalite): 50 kg FRUIT_VEG normal ve 4 kg COFFEE low', async () => {
    // 50 kg (sozlesme ust siniri) -> E-03 (59.5 kg / 2) ve E-04 (84.75 kWh / 2) ile uyumlu
    const maxId = await makeDeposit({ wasteTypeId: fruitVegId, declaredWeightG: 50_000 });
    const expectedMax = expectedImpact('FRUIT_VEG', 50, 'normal');

    const maxRes = await verify(
      maxId,
      verifyBody({
        verifiedWeightKg: 50,
        quality: 'normal',
        weightSource: 'SCALE',
        reviewNote: 'Tartiyla teyit edildi, esik ustu teslim.',
      }),
    );
    expect(maxRes.status).toBe(200);
    expect(maxRes.body.status).toBe('VERIFIED');
    // Puan gunluk 10 kg sinirina gore; CO2e/enerji 50 kg gercek agirliktan (ADR-0010).
    expect(maxRes.body.points).toBe(expectedImpact('FRUIT_VEG', 10, 'normal').points);
    expect(maxRes.body.capped).toBe(true);
    expect(typeof maxRes.body.co2eAvoidedKg).toBe('number');
    expect(Math.abs(maxRes.body.co2eAvoidedKg - expectedMax.co2eAvoidedKg)).toBeLessThanOrEqual(0.05);
    expect(typeof maxRes.body.energyKwh).toBe('number');
    expect(Math.abs(maxRes.body.energyKwh - expectedMax.energyKwh)).toBeLessThanOrEqual(0.05);
    expect(maxRes.body.coefficientVersion).toBe(coefficients.version);

    const maxTxs = await prismaClient.pointTransaction.findMany({ where: { depositId: maxId } });
    expect(maxTxs).toHaveLength(1);
    const [maxTx] = maxTxs;
    if (!maxTx) throw new Error('PointTransaction bulunamadi');
    expect(maxTx.type).toBe('EARN');
    expect(maxTx.amount).toBe(maxRes.body.points);
    expect(maxTx.idempotencyKey).toBe(`deposit:${maxId}:earn`);
    expect(maxTx.userId).toBe(citizenId);

    await prismaClient.deposit.updateMany({ data: { pointedWeightG: null } }); // kota sifirla
    // Farkli atik turu (COFFEE, Kt=12) ve dusuk kalite (low=0.5): 4 * 12 * 0.5 = 24
    const coffeeDepositId = await makeDeposit({ wasteTypeId: coffeeId, declaredWeightG: 4_000 });
    const expectedCoffee = expectedImpact('COFFEE', 4, 'low');
    expect(expectedCoffee.points).toBe(24);

    const coffeeRes = await verify(
      coffeeDepositId,
      verifyBody({ verifiedWeightKg: 4, quality: 'low', weightSource: 'MANUAL' }),
    );
    expect(coffeeRes.status).toBe(200);
    expect(coffeeRes.body.points).toBe(expectedCoffee.points);
    expect(coffeeRes.body.coefficientVersion).toBe(coefficients.version);

    const coffeeTxs = await prismaClient.pointTransaction.findMany({
      where: { depositId: coffeeDepositId },
    });
    expect(coffeeTxs).toHaveLength(1);
    const [coffeeTx] = coffeeTxs;
    if (!coffeeTx) throw new Error('PointTransaction bulunamadi');
    expect(coffeeTx.amount).toBe(expectedCoffee.points);
    expect(coffeeTx.idempotencyKey).toBe(`deposit:${coffeeDepositId}:earn`);
    expect(coffeeTx.userId).toBe(citizenId);
  });

  it('A-07: ayni PENDING teslime eszamanli iki verify (Promise.all) -> biri 200 digeri 409, PointTransaction 1', async () => {
    const id = await makeDeposit({ wasteTypeId: fruitVegId, declaredWeightG: 5_000 });
    const expected = expectedImpact('FRUIT_VEG', 5, 'good');

    const results = await Promise.all([
      verify(id, verifyBody({ verifiedWeightKg: 5, quality: 'good' })),
      verify(id, verifyBody({ verifiedWeightKg: 5, quality: 'good' })),
    ]);

    const statusCodes = results.map((r) => r.status).sort((a, b) => a - b);
    expect(statusCodes).toEqual([200, 409]);

    const okRes = results.find((r) => r.status === 200);
    const conflictRes = results.find((r) => r.status === 409);
    expect(okRes).toBeDefined();
    expect(conflictRes).toBeDefined();
    if (!okRes || !conflictRes) throw new Error('Beklenen 200 ve 409 yanitlari bulunamadi');

    expect(okRes.body.status).toBe('VERIFIED');
    expect(okRes.body.points).toBe(expected.points);
    expect(okRes.body.coefficientVersion).toBe(coefficients.version);
    expect(conflictRes.body.error.code).toBe('DEPOSIT_ALREADY_VERIFIED');

    const depositRow = await prismaClient.deposit.findUniqueOrThrow({ where: { id } });
    expect(depositRow.status).toBe('VERIFIED');

    const txs = await prismaClient.pointTransaction.findMany({ where: { depositId: id } });
    expect(txs).toHaveLength(1);
    const [tx] = txs;
    if (!tx) throw new Error('PointTransaction bulunamadi');
    expect(tx.type).toBe('EARN');
    expect(tx.amount).toBe(expected.points);
    expect(tx.idempotencyKey).toBe(`deposit:${id}:earn`);
    expect(tx.userId).toBe(citizenId);
  });

  it('ikinci kez verify (409) sonrasi PointTransaction hala 1 ve ilk puan korunur', async () => {
    const id = await makeDeposit({ wasteTypeId: fruitVegId, declaredWeightG: 5_000 });
    const expectedFirst = expectedImpact('FRUIT_VEG', 5, 'good');

    const first = await verify(id, verifyBody({ verifiedWeightKg: 5, quality: 'good' }));
    expect(first.status).toBe(200);
    expect(first.body.points).toBe(expectedFirst.points);
    expect(await prismaClient.pointTransaction.count({ where: { depositId: id } })).toBe(1);

    const second = await verify(id, verifyBody({ verifiedWeightKg: 10, quality: 'normal', reviewNote: 'Tartiyla teyit edildi.' }));
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('DEPOSIT_ALREADY_VERIFIED');

    const txs = await prismaClient.pointTransaction.findMany({ where: { depositId: id } });
    expect(txs).toHaveLength(1);
    const [tx] = txs;
    if (!tx) throw new Error('PointTransaction bulunamadi');
    expect(tx.amount).toBe(expectedFirst.points);
    expect(tx.idempotencyKey).toBe(`deposit:${id}:earn`);

    const depositRow = await prismaClient.deposit.findUniqueOrThrow({ where: { id } });
    expect(depositRow.verifiedWeightG).toBe(5_000);
    expect(depositRow.points).toBe(expectedFirst.points);
  });

  it('A-08: reject -> points null veya 0, co2eAvoidedKg null, PointTransaction 0 kayit', async () => {
    const id = await makeDeposit({ wasteTypeId: fruitVegId, declaredWeightG: 5_000 });

    const res = await reject(id, { reason: 'Atik ayristirilmamis' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('REJECTED');
    expect(res.body.rejectReason).toBe('Atik ayristirilmamis');
    expect(res.body.points === null || res.body.points === 0).toBe(true);
    expect(res.body.co2eAvoidedKg ?? null).toBeNull();
    expect(res.body.energyKwh ?? null).toBeNull();

    const depositRow = await prismaClient.deposit.findUniqueOrThrow({ where: { id } });
    expect(depositRow.status).toBe('REJECTED');
    expect(depositRow.co2eAvoidedG).toBeNull();
    expect(depositRow.methaneL).toBeNull();
    expect(depositRow.energyWh).toBeNull();
    expect(await prismaClient.pointTransaction.count({ where: { depositId: id } })).toBe(0);

    // Reddedilen teslim sonradan dogrulanamaz ve puan olusturmaz
    const retryVerify = await verify(id, verifyBody());
    expect(retryVerify.status).toBe(409);
    expect(retryVerify.body.error.code).toBe('DEPOSIT_ALREADY_REJECTED');
    expect(await prismaClient.pointTransaction.count({ where: { depositId: id } })).toBe(0);
  });

  it('gecersiz agirlik (422) sonrasi PointTransaction 0 ve durum PENDING kalir', async () => {
    const id = await makeDeposit({ wasteTypeId: fruitVegId, declaredWeightG: 5_000 });

    for (const badWeight of [0, -2, 50.01]) {
      const res = await verify(id, verifyBody({ verifiedWeightKg: badWeight }));
      expect(res.status, `verifiedWeightKg=${badWeight}`).toBe(422);
      expect(res.body.error.code).toEqual(expect.any(String));
    }

    const depositRow = await prismaClient.deposit.findUniqueOrThrow({ where: { id } });
    expect(depositRow.status).toBe('PENDING');
    expect(depositRow.verifiedWeightG).toBeNull();
    expect(depositRow.points).toBeNull();
    expect(depositRow.co2eAvoidedG).toBeNull();
    expect(depositRow.methaneL).toBeNull();
    expect(depositRow.energyWh).toBeNull();
    expect(depositRow.coefficientVersion).toBeNull();
    expect(await prismaClient.pointTransaction.count({ where: { depositId: id } })).toBe(0);
    expect(await prismaClient.auditLog.count({ where: { entityId: id } })).toBe(0);
  });
});
