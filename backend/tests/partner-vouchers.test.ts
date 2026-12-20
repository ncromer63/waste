import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const tmpDir = mkdtempSync(join(tmpdir(), 'waste-partner-'));
const dbFile = join(tmpDir, 'test.db');
const dbUrl = `file:${dbFile.replace(/\\/g, '/')}`;
process.env.DATABASE_URL = dbUrl;
// Anahtarlar her kosuda rastgele uretilir; koda sabit sir yazilmaz.
const authSecret = randomBytes(24).toString('hex');
const marketKey = randomBytes(24).toString('hex');
const gasKey = randomBytes(24).toString('hex');
process.env.AUTH_SECRET = authSecret;
process.env.PARTNER_DEMO_KEY = marketKey;

const backendDir = join(import.meta.dirname, '..');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const API = '/api/v1';
const SUBSCRIBER_REF = '987654321098';
const sha256 = (v: string): string => createHash('sha256').update(v).digest('hex');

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
let giftOfferId: string;
let billOfferId: string;
let wasteTypeId: string;
let pointId: string;
let seq = 0;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);
  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  prismaClient = prisma;
  app = createApp({ partnerRedeemLimit: 1000 });
  makeSession = async (userId) => {
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    return `${SESSION_COOKIE}=${token}`;
  };
  wasteTypeId = (await prisma.wasteType.findUniqueOrThrow({ where: { code: 'FRUIT_VEG' } })).id;
  pointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { active: true } })).id;
  giftOfferId = (await prisma.rewardOffer.findFirstOrThrow({ where: { type: 'GIFT_CARD' } })).id;
  billOfferId = (await prisma.rewardOffer.findFirstOrThrow({ where: { type: 'UTILITY_BILL' } })).id;
  // Seed partner basina turetilmis anahtar yazar; ayrica sabit test anahtarlarinin yalniz ozeti eklenir.
  for (const [partnerId, key] of [['partner-demo-market', marketKey], ['partner-demo-dogalgaz', gasKey]] as const) {
    const keyHash = sha256(key);
    await prisma.partnerKey.upsert({
      where: { partnerId_keyHash: { partnerId, keyHash } },
      update: {},
      create: { partnerId, keyHash },
    });
  }
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

async function citizen(points = 3000): Promise<{ id: string; cookie: string }> {
  seq += 1;
  const user = await prismaClient.user.create({
    data: { name: 'Test Vatandas', email: `pv-${seq}@test.waste`, passwordHash: '$2a$10$abcdefghijklmnopqrstuv', role: 'CITIZEN' },
  });
  const earnedAt = new Date(Date.now() - 1_000);
  const dep = await prismaClient.deposit.create({
    data: {
      userId: user.id, wasteTypeId, pointId, declaredWeightG: 5_000, verifiedWeightG: 5_000,
      quality: 'good', weightSource: 'MANUAL', status: 'VERIFIED', points, verifiedAt: earnedAt,
    },
  });
  await prismaClient.pointTransaction.create({
    data: { userId: user.id, depositId: dep.id, amount: points, type: 'EARN', idempotencyKey: `deposit:${dep.id}:earn`, createdAt: earnedAt },
  });
  return { id: user.id, cookie: await makeSession(user.id) };
}

async function redeem(cookie: string, offerId: string, body: Record<string, unknown>) {
  seq += 1;
  return request(app)
    .post(`${API}/rewards/offers/${offerId}/redeem`)
    .set('Cookie', cookie)
    .send({ idempotencyKey: `pv-key-${seq}-${randomBytes(4).toString('hex')}`, ...body });
}

const partnerRedeem = (key: string | undefined, code: unknown, subscriberRef?: unknown) => {
  const req = request(app).post(`${API}/partner/vouchers/redeem`);
  if (key) req.set('X-Partner-Key', key);
  return req.send({ code, ...(subscriberRef === undefined ? {} : { subscriberRef }) });
};

describe('V5: GIFT_CARD harcama', () => {
  it('hediye ceki kuponu: kod, tutar ve 90 gun gecerlilik doner; subscriberRef gerekmez', async () => {
    const u = await citizen();
    const res = await redeem(u.cookie, giftOfferId, {});
    expect(res.status).toBe(201);
    expect(res.body.voucher.code).toBe(res.body.code);
    expect(res.body.voucher.faceValueTry).toBe(50);
    expect(res.body.voucher.subscriberMask).toBeUndefined();
    const days = (Date.parse(res.body.voucher.expiresAt) - Date.parse(res.body.createdAt)) / 86_400_000;
    expect(days).toBeCloseTo(90, 1);
    const ev = await prismaClient.ledgerEvent.findUnique({ where: { eventId: res.body.eventId } });
    expect(ev?.type).toBe('REDEEM');
  });
});

describe('V5: UTILITY_BILL harcama ve abone numarasi gizliligi', () => {
  it('subscriberRef eksik veya gecersizse 422 ve puan dusmez', async () => {
    const u = await citizen();
    for (const body of [{}, { subscriberRef: '12345' }, { subscriberRef: 'abc123456' }, { subscriberRef: '1'.repeat(21) }]) {
      const res = await redeem(u.cookie, billOfferId, body);
      expect(res.status).toBe(422);
    }
    const summary = await request(app).get(`${API}/me/summary`).set('Cookie', u.cookie);
    expect(summary.body.pointsBalance).toBe(3000);
  });

  it('basarili harcamada yanitta yalniz maske; duz metin DB dosyasinda, tablolarda ve defterde yok', async () => {
    const u = await citizen();
    const res = await redeem(u.cookie, billOfferId, { subscriberRef: SUBSCRIBER_REF });
    expect(res.status).toBe(201);
    expect(res.body.voucher.faceValueTry).toBe(25);
    expect(res.body.voucher.subscriberMask).toBe('****1098');
    expect(JSON.stringify(res.body)).not.toContain(SUBSCRIBER_REF);

    const row = await prismaClient.redemption.findUniqueOrThrow({ where: { code: res.body.code } });
    expect(row.subscriberHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.subscriberMask).toBe('****1098');
    expect(row.subscriberHash).not.toContain(SUBSCRIBER_REF);

    // Tum ilgili tablolar ve ham SQLite dosyasi taranir.
    const dump = JSON.stringify({
      redemptions: await prismaClient.redemption.findMany(),
      ledger: await prismaClient.ledgerEvent.findMany(),
      points: await prismaClient.pointTransaction.findMany(),
      audit: await prismaClient.auditLog.findMany(),
    });
    expect(dump).not.toContain(SUBSCRIBER_REF);
    expect(readFileSync(dbFile).includes(Buffer.from(SUBSCRIBER_REF))).toBe(false);

    // Defter olayi canonical'inda abone numarasi alani yok.
    const ev = await prismaClient.ledgerEvent.findUniqueOrThrow({ where: { eventId: res.body.eventId } });
    expect(JSON.stringify(ev)).not.toMatch(/subscriber/i);
  });

  it('ayni anahtarla tekrar 200 doner ve ayni maske gelir; harcamalarim da maske gosterir', async () => {
    const u = await citizen();
    const key = `replay-key-${randomBytes(4).toString('hex')}`;
    const first = await redeem(u.cookie, billOfferId, { idempotencyKey: key, subscriberRef: SUBSCRIBER_REF });
    const again = await redeem(u.cookie, billOfferId, { idempotencyKey: key, subscriberRef: SUBSCRIBER_REF });
    expect(again.status).toBe(200);
    expect(again.body.voucher.subscriberMask).toBe('****1098');
    const list = await request(app).get(`${API}/rewards/redemptions`).set('Cookie', u.cookie);
    expect(list.body[0].voucher.subscriberMask).toBe('****1098');
    expect(first.body.id).toBe(again.body.id);
  });

  it('subscriberRef HMAC ozeti AUTH_SECRET dogrudan degil, HKDF ile turetilmis anahtarla uretilir', async () => {
    const { createHmac } = await import('node:crypto');
    const { hashSubscriberRef, deriveSubscriberKey } = await import('../src/modules/rewards/subscriber.ts');
    const derived = hashSubscriberRef(SUBSCRIBER_REF, deriveSubscriberKey(authSecret));
    const naive = createHmac('sha256', authSecret).update(SUBSCRIBER_REF).digest('hex');
    expect(derived).not.toBe(naive);
    expect(() => deriveSubscriberKey('kisa')).toThrow();
  });
});

describe('V5: partner dogrulama ucu', () => {
  async function newVoucher(offerId: string, body: Record<string, unknown> = {}): Promise<string> {
    const u = await citizen();
    const res = await redeem(u.cookie, offerId, body);
    expect(res.status).toBe(201);
    return res.body.code as string;
  }

  it('anahtarsiz veya bilinmeyen anahtarla 401', async () => {
    const code = await newVoucher(giftOfferId);
    expect((await partnerRedeem(undefined, code)).status).toBe(401);
    expect((await partnerRedeem('yanlis-anahtar', code)).status).toBe(401);
  });

  it('PARTNER_DEMO_KEY tanimli degilse uc 503 doner', async () => {
    const { createApp } = await import('../src/app.ts');
    const closed = createApp({ partnerDemoKey: ' ' });
    const saved = process.env.PARTNER_DEMO_KEY;
    delete process.env.PARTNER_DEMO_KEY;
    try {
      const res = await request(closed).post(`${API}/partner/vouchers/redeem`).set('X-Partner-Key', marketKey).send({ code: 'WST-AAAAAAAA' });
      expect(res.status).toBe(503);
    } finally {
      process.env.PARTNER_DEMO_KEY = saved;
    }
  });

  it('dogru partner kuponu kullanir; yanitta kisisel veri yok, UTILITY_BILL icin yalniz maske; ikinci kullanim 409', async () => {
    const giftCode = await newVoucher(giftOfferId);
    const ok = await partnerRedeem(marketKey, giftCode.toLowerCase());
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ code: giftCode, type: 'GIFT_CARD', faceValueTry: 50 });
    expect(ok.body.subscriberMask).toBeUndefined();
    expect((await partnerRedeem(marketKey, giftCode)).status).toBe(409);

    const billCode = await newVoucher(billOfferId, { subscriberRef: SUBSCRIBER_REF });
    const bill = await partnerRedeem(gasKey, billCode, SUBSCRIBER_REF);
    expect(bill.status).toBe(200);
    expect(bill.body.subscriberMask).toBe('****1098');
    expect(JSON.stringify(bill.body)).not.toContain(SUBSCRIBER_REF);
    expect(Object.keys(bill.body).sort()).toEqual(['code', 'faceValueTry', 'subscriberMask', 'type', 'usedAt']);
  });

  it('baska partnerin kuponu ve bilinmeyen kod 404; kupon tuketilmez', async () => {
    const giftCode = await newVoucher(giftOfferId);
    expect((await partnerRedeem(gasKey, giftCode)).status).toBe(404);
    expect((await partnerRedeem(marketKey, 'WST-YOKYOKYO')).status).toBe(404);
    const row = await prismaClient.redemption.findUniqueOrThrow({ where: { code: giftCode } });
    expect(row.usedAt).toBeNull();
    expect((await partnerRedeem(marketKey, giftCode)).status).toBe(200);
  });

  it('UTILITY_BILL: subscriberRef eksik veya yanlis ise genel 404 ve kupon tuketilmez; dogruysa 200', async () => {
    const code = await newVoucher(billOfferId, { subscriberRef: SUBSCRIBER_REF });
    const missing = await partnerRedeem(gasKey, code);
    const wrong = await partnerRedeem(gasKey, code, '111111111111');
    expect(missing.status).toBe(404);
    expect(wrong.status).toBe(404);
    expect(wrong.body).toEqual(missing.body);
    expect((await partnerRedeem(gasKey, code, 'abc')).status).toBe(422);
    const row = await prismaClient.redemption.findUniqueOrThrow({ where: { code } });
    expect(row.usedAt).toBeNull();
    expect((await partnerRedeem(gasKey, code, SUBSCRIBER_REF)).status).toBe(200);
    expect((await partnerRedeem(gasKey, code, SUBSCRIBER_REF)).status).toBe(409);
  });

  it('UTILITY_BILL: yanlis refle sureli/kullanilmis kupon durumu sizdirilmaz (404)', async () => {
    const code = await newVoucher(billOfferId, { subscriberRef: SUBSCRIBER_REF });
    await prismaClient.redemption.update({ where: { code }, data: { expiresAt: new Date(Date.now() - 1_000) } });
    expect((await partnerRedeem(gasKey, code, '111111111111')).status).toBe(404);
    expect((await partnerRedeem(gasKey, code, SUBSCRIBER_REF)).status).toBe(410);
  });

  it('GIFT_CARD icin subscriberRef gerekmez; verilse de yok sayilir', async () => {
    const code = await newVoucher(giftOfferId);
    expect((await partnerRedeem(marketKey, code, '123456789')).status).toBe(200);
  });

  it('seed partner basina ayri anahtar uretir: market anahtari dogal gaz kuponunu kullanamaz (404)', async () => {
    const { derivePartnerKey } = await import('../src/modules/partner/key.ts');
    const marketDerived = derivePartnerKey(marketKey, 'partner-demo-market');
    const gasDerived = derivePartnerKey(marketKey, 'partner-demo-dogalgaz');
    expect(marketDerived).not.toBe(gasDerived);
    const billCode = await newVoucher(billOfferId, { subscriberRef: SUBSCRIBER_REF });
    expect((await partnerRedeem(marketDerived, billCode, SUBSCRIBER_REF)).status).toBe(404);
    expect((await partnerRedeem(marketKey, billCode, SUBSCRIBER_REF)).status).toBe(404);
    const row = await prismaClient.redemption.findUniqueOrThrow({ where: { code: billCode } });
    expect(row.usedAt).toBeNull();
    expect((await partnerRedeem(gasDerived, billCode, SUBSCRIBER_REF)).status).toBe(200);
  });

  it('ayni anahtar ozeti iki partnere yazilamaz (global tekil)', async () => {
    const keyHash = sha256(randomBytes(24).toString('hex'));
    await prismaClient.partnerKey.create({ data: { partnerId: 'partner-demo-market', keyHash } });
    await expect(
      prismaClient.partnerKey.create({ data: { partnerId: 'partner-demo-dogalgaz', keyHash } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('partner-key.mjs demo anahtarini derivePartnerKey ile ayni uretir', async () => {
    const { derivePartnerKey } = await import('../src/modules/partner/key.ts');
    const out = execFileSync(process.execPath, ['scripts/partner-key.mjs', 'partner-demo-market'], {
      cwd: backendDir,
      env: { ...process.env },
    }).toString().trim();
    expect(out).toBe(derivePartnerKey(marketKey, 'partner-demo-market'));
  });

  it('env: PARTNER_DEMO_KEY kisaysa reddedilir, bos tanimsiz sayilir, bosluk kirpilir', async () => {
    const { loadEnv } = await import('../src/config/env.ts');
    const base = { AUTH_SECRET: 'x'.repeat(32) };
    expect(() => loadEnv({ ...base, PARTNER_DEMO_KEY: 'kisa' })).toThrow(/PARTNER_DEMO_KEY/);
    expect(loadEnv({ ...base, PARTNER_DEMO_KEY: ' ' }).PARTNER_DEMO_KEY).toBeUndefined();
    expect(loadEnv(base).PARTNER_DEMO_KEY).toBeUndefined();
    expect(loadEnv({ ...base, PARTNER_DEMO_KEY: `${marketKey} ` }).PARTNER_DEMO_KEY).toBe(marketKey);
  });

  it('suresi dolmus kupon 410', async () => {
    const code = await newVoucher(giftOfferId);
    await prismaClient.redemption.update({ where: { code }, data: { expiresAt: new Date(Date.now() - 1_000) } });
    const res = await partnerRedeem(marketKey, code);
    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe('VOUCHER_EXPIRED');
  });

  it('indirim kodu (partnersiz) partner ucuyla kullanilamaz: 404', async () => {
    const u = await citizen();
    const offer = await prismaClient.rewardOffer.findFirstOrThrow({ where: { type: 'DISCOUNT_CODE', enabled: true } });
    const res = await redeem(u.cookie, offer.id, {});
    expect(res.status).toBe(201);
    expect((await partnerRedeem(marketKey, res.body.code)).status).toBe(404);
  });

  it('eszamanli iki istekten yalniz biri 200 olur (tek kullanim)', async () => {
    const code = await newVoucher(giftOfferId);
    const [a, b] = await Promise.all([partnerRedeem(marketKey, code), partnerRedeem(marketKey, code)]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
  });

  it('gecersiz govde 422; oran siniri asilinca 429', async () => {
    expect((await partnerRedeem(marketKey, '')).status).toBe(422);
    expect((await partnerRedeem(marketKey, 123)).status).toBe(422);
    const { createApp } = await import('../src/app.ts');
    const limited = createApp({ partnerRedeemLimit: 2 });
    const hit = () => request(limited).post(`${API}/partner/vouchers/redeem`).set('X-Partner-Key', marketKey).send({ code: 'WST-AAAAAAAA' });
    expect((await hit()).status).toBe(404);
    expect((await hit()).status).toBe(404);
    expect((await hit()).status).toBe(429);
  });

  it('hesap silinince abone ozeti ve maske temizlenir', async () => {
    const u = await citizen();
    const res = await redeem(u.cookie, billOfferId, { subscriberRef: SUBSCRIBER_REF });
    expect(res.status).toBe(201);
    const erased = await request(app).post(`${API}/me/erase`).set('Cookie', u.cookie).send({ confirm: 'SIL' });
    expect(erased.status).toBe(204);
    const row = await prismaClient.redemption.findUniqueOrThrow({ where: { code: res.body.code } });
    expect(row.subscriberHash).toBeNull();
    expect(row.subscriberMask).toBeNull();
  });
});
