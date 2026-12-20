import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const tmpDir = mkdtempSync(join(tmpdir(), 'waste-redeem-'));
const dbUrl = `file:${join(tmpDir, 'test.db').replace(/\\/g, '/')}`;
process.env.DATABASE_URL = dbUrl;

const backendDir = join(import.meta.dirname, '..');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const API = '/api/v1';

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
let makeSession: (userId: string) => Promise<string>;
let fruitVegId: string;
let pointId: string;
let activeOfferId: string;
let giftCardOfferId: string;
let utilityBillOfferId: string;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);

  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');

  prismaClient = prisma;
  app = createApp();

  makeSession = async (userId: string): Promise<string> => {
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    return `${SESSION_COOKIE}=${token}`;
  };

  fruitVegId = (await prisma.wasteType.findUniqueOrThrow({ where: { code: 'FRUIT_VEG' } })).id;
  pointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { active: true } })).id;

  const offers = await prisma.rewardOffer.findMany();
  activeOfferId = offers.find((o) => o.type === 'DISCOUNT_CODE')!.id;
  giftCardOfferId = offers.find((o) => o.type === 'GIFT_CARD')!.id;
  utilityBillOfferId = offers.find((o) => o.type === 'UTILITY_BILL')!.id;
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

async function createUserWithPoints(email: string, points: number): Promise<{ id: string; cookie: string }> {
  const user = await prismaClient.user.create({
    data: {
      name: 'Test Vatandas',
      email,
      passwordHash: '$2a$10$abcdefghijklmnopqrstuv',
      role: 'CITIZEN',
    },
  });
  if (points > 0) {
    const earnedAt = new Date(Date.now() - 1_000);
    const dep = await prismaClient.deposit.create({
      data: {
        userId: user.id,
        wasteTypeId: fruitVegId,
        pointId,
        declaredWeightG: 5_000,
        verifiedWeightG: 5_000,
        quality: 'good',
        weightSource: 'MANUAL',
        status: 'VERIFIED',
        points,
        verifiedAt: earnedAt,
      },
    });
    await prismaClient.pointTransaction.create({
      data: {
        userId: user.id,
        depositId: dep.id,
        amount: points,
        type: 'EARN',
        idempotencyKey: `deposit:${dep.id}:earn`,
        createdAt: earnedAt,
      },
    });
  }
  return { id: user.id, cookie: await makeSession(user.id) };
}

describe('T-116: Odul teklifleri ve harcama (R-01..R-03)', () => {
  it('GET /rewards/offers tum teklifleri dondurur; GIFT_CARD ve UTILITY_BILL devre disidir', async () => {
    const u = await createUserWithPoints('offers-list@test.waste', 0);
    const res = await request(app).get(`${API}/rewards/offers`).set('Cookie', u.cookie);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(3);

    const gift = res.body.find((o: { type: string }) => o.type === 'GIFT_CARD');
    const util = res.body.find((o: { type: string }) => o.type === 'UTILITY_BILL');
    expect(gift.enabled).toBe(false);
    expect(gift.disabledReason).toContain('Faz 2');
    expect(util.enabled).toBe(false);
    expect(util.disabledReason).toContain('Faz 2');
  });

  it('R-01: yetersiz bakiye 409 doner ve REDEEM olayi olusmaz', async () => {
    const u = await createUserWithPoints('r01-low@test.waste', 100);
    const beforeRedeemEvents = await prismaClient.ledgerEvent.count({ where: { type: 'REDEEM' } });

    const res = await request(app)
      .post(`${API}/rewards/offers/${activeOfferId}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'key-r01-insufficient' });
    expect(res.status).toBe(409);

    const afterRedeemEvents = await prismaClient.ledgerEvent.count({ where: { type: 'REDEEM' } });
    expect(afterRedeemEvents).toBe(beforeRedeemEvents);
  });

  it('R-03: devre disi teklif (GIFT_CARD / UTILITY_BILL) 422 doner; olmayan teklif 404', async () => {
    const u = await createUserWithPoints('r03-disabled@test.waste', 2000);

    const giftRes = await request(app)
      .post(`${API}/rewards/offers/${giftCardOfferId}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'key-r03-gift-card' });
    expect(giftRes.status).toBe(422);

    const utilRes = await request(app)
      .post(`${API}/rewards/offers/${utilityBillOfferId}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'key-r03-utility' });
    expect(utilRes.status).toBe(422);

    const missingRes = await request(app)
      .post(`${API}/rewards/offers/nonexistent-offer/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'key-r03-missing' });
    expect(missingRes.status).toBe(404);
  });

  it('R-02a: basarili harcama 201 + REDEEM defterde + /me/summary duser; ayni anahtar 200, farkli teklif 409', async () => {
    const u = await createUserWithPoints('r02a-idem@test.waste', 700);
    const secondOffer = await prismaClient.rewardOffer.create({
      data: {
        partnerName: 'Partner 2',
        title: 'Kahve indirimi',
        description: 'Demo teklif 2',
        type: 'DISCOUNT_CODE',
        pointCost: 200,
        stock: 10,
        validUntil: new Date(Date.now() + 86_400_000 * 30),
        enabled: true,
      },
    });

    const first = await request(app)
      .post(`${API}/rewards/offers/${activeOfferId}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'idem-key-0001' });
    expect(first.status).toBe(201);
    expect(first.body.code).toMatch(/^WST-[0-9A-HJKMNP-TV-Z]{8}$/);
    expect(first.body.pointCost).toBe(300);
    expect(typeof first.body.eventId).toBe('string');

    // Defterde REDEEM olayi var
    const ledgerEv = await prismaClient.ledgerEvent.findUnique({
      where: { eventId: first.body.eventId },
    });
    expect(ledgerEv).not.toBeNull();
    expect(ledgerEv!.type).toBe('REDEEM');

    // /me/summary ve /me/loyalty bakiyesi dusmus
    const summary = await request(app).get(`${API}/me/summary`).set('Cookie', u.cookie);
    expect(summary.status).toBe(200);
    expect(summary.body.pointsBalance).toBe(400);

    const loyalty = await request(app).get(`${API}/me/loyalty`).set('Cookie', u.cookie);
    expect(loyalty.status).toBe(200);
    expect(loyalty.body.balance).toBe(400);

    // R-02a: ayni anahtar + ayni teklif -> 200 ayni Redemption
    const replay = await request(app)
      .post(`${API}/rewards/offers/${activeOfferId}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'idem-key-0001' });
    expect(replay.status).toBe(200);
    expect(replay.body.id).toBe(first.body.id);
    expect(replay.body.code).toBe(first.body.code);

    // Ayni anahtar + farkli teklif -> 409
    const conflict = await request(app)
      .post(`${API}/rewards/offers/${secondOffer.id}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'idem-key-0001' });
    expect(conflict.status).toBe(409);

    // GET /rewards/redemptions listesi
    const list = await request(app).get(`${API}/rewards/redemptions`).set('Cookie', u.cookie);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].id).toBe(first.body.id);
  });

  it('R-02b & stok 0: yalniz birine yeten stokta iki farkli anahtar -> biri 201 digeri 409, tek REDEEM', async () => {
    const u = await createUserWithPoints('r02b-stock@test.waste', 1000);
    const singleStockOffer = await prismaClient.rewardOffer.create({
      data: {
        partnerName: 'Sinirli Partner',
        title: 'Son 1 adet indirim',
        description: 'Stok 1',
        type: 'DISCOUNT_CODE',
        pointCost: 200,
        stock: 1,
        validUntil: new Date(Date.now() + 86_400_000 * 30),
        enabled: true,
      },
    });

    const first = await request(app)
      .post(`${API}/rewards/offers/${singleStockOffer.id}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'stock-key-0001' });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post(`${API}/rewards/offers/${singleStockOffer.id}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'stock-key-0002' });
    expect(second.status).toBe(409);

    const count = await prismaClient.redemption.count({ where: { offerId: singleStockOffer.id } });
    expect(count).toBe(1);
  });

  it('R-02c: bakiye ve stok ikisine de yeterse iki farkli anahtar -> ikisi 201', async () => {
    const u = await createUserWithPoints('r02c-both@test.waste', 700);
    const r1 = await request(app)
      .post(`${API}/rewards/offers/${activeOfferId}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'r02c-key-0001' });
    const r2 = await request(app)
      .post(`${API}/rewards/offers/${activeOfferId}/redeem`)
      .set('Cookie', u.cookie)
      .send({ idempotencyKey: 'r02c-key-0002' });

    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r1.body.code).not.toBe(r2.body.code);
  });
});
