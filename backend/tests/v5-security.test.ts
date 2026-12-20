import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi, afterEach } from 'vitest';

const tmpDir = mkdtempSync(join(tmpdir(), 'waste-v5-security-'));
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
let citizenId: string;
let citizenCookie: string;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);

  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');

  prismaClient = prisma;
  app = createApp();

  const citizen = await prisma.user.findFirstOrThrow({ where: { role: 'CITIZEN' } });
  citizenId = citizen.id;

  const token = newToken();
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId: citizen.id, expiresAt: new Date(Date.now() + 3_600_000) },
  });
  citizenCookie = `${SESSION_COOKIE}=${token}`;
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});


afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

async function activeUser(suffix: string) {
  return prismaClient.user.create({ data: {
    name: 'Test', email: suffix + '@test.waste', passwordHash: '!', role: 'CITIZEN',
  } });
}
async function eventFor(userId: string, occurredAt?: Date) {
  const { appendEvent } = await import('../src/modules/ledger/service.ts');
  return prismaClient.$transaction(async (tx) => {
    const event = await appendEvent(tx, {
      userId, type: 'EARN', grams: 1000, points: 10,
      coefficientVersion: '2026-12-19.2', occurredAt,
    });
    await tx.pointTransaction.create({ data: {
      userId, amount: 10, type: 'EARN', ledgerSeq: event.seq,
      idempotencyKey: 'test:' + event.eventId,
    } });
    return event;
  });
}

describe('V5 guvenlik regresyonlari', () => {
  it('1/4: silme baglari keser, pending reddedilir, silinen hesaba anahtar/olay eklenemez', async () => {
    const user = await activeUser('erase-security');
    const event = await eventFor(user.id);
    const source = await prismaClient.deposit.findFirstOrThrow();
    const pending = await prismaClient.deposit.create({ data: {
      userId: user.id, wasteTypeId: source.wasteTypeId, pointId: source.pointId, declaredWeightG: 1000,
    } });
    const offer = await prismaClient.rewardOffer.findFirstOrThrow();
    const redemption = await prismaClient.redemption.create({ data: {
      userId: user.id, offerId: offer.id, pointCost: 1, code: 'ERASE-TEST',
      idempotencyKey: 'erase-test', ledgerSeq: event.seq,
    } });
    const { eraseMyAccount, appendEvent } = await import('../src/modules/ledger/service.ts');
    const { findOrCreateUserKey } = await import('../src/modules/ledger/repository.ts');
    await eraseMyAccount({ ...user, role: 'CITIZEN' });
    const dep = await prismaClient.deposit.findUniqueOrThrow({ where: { id: pending.id } });
    expect(dep.status).toBe('REJECTED');
    expect(dep.userId).not.toBe(user.id);
    const tombstone = await prismaClient.user.findUniqueOrThrow({ where: { id: dep.userId } });
    expect(tombstone.email).toMatch(/^erased-.+@invalid$/);
    expect(tombstone.role).toBe('CITIZEN');
    const bcrypt = await import('bcryptjs');
    expect(await bcrypt.compare('!', tombstone.passwordHash)).toBe(false);
    const spent = await prismaClient.redemption.findUniqueOrThrow({ where: { id: redemption.id } });
    expect(spent.ledgerSeq).toBeNull();
    expect(spent.userId).toBe(tombstone.id);
    expect(await prismaClient.deposit.count({ where: { userId: user.id } })).toBe(0);
    expect(await prismaClient.pointTransaction.count({ where: { userId: user.id } })).toBe(0);
    const txs = await prismaClient.pointTransaction.findMany({ where: { userId: tombstone.id } });
    expect(txs).toHaveLength(1);
    expect(txs[0]!.ledgerSeq).toBeNull();
    expect(txs[0]!.idempotencyKey).not.toContain(user.id);
    for (const id of [user.id, tombstone.id]) {
      await expect(prismaClient.$transaction((tx) => findOrCreateUserKey(tx, id)))
        .rejects.toMatchObject({ code: 'ACCOUNT_ERASED' });
      await expect(prismaClient.$transaction((tx) => appendEvent(tx, {
        userId: id, type: 'EARN', points: 1, grams: 1, coefficientVersion: 'test',
      }))).rejects.toMatchObject({ code: 'ACCOUNT_ERASED' });
      expect(await prismaClient.userKey.findUnique({ where: { userId: id } })).toBeNull();
    }
    const other = await activeUser('erase-security-other');
    const otherPending = await prismaClient.deposit.create({ data: {
      userId: other.id, wasteTypeId: source.wasteTypeId, pointId: source.pointId, declaredWeightG: 1000,
    } });
    await eraseMyAccount({ ...other, role: 'CITIZEN' });
    const otherDep = await prismaClient.deposit.findUniqueOrThrow({ where: { id: otherPending.id } });
    expect(otherDep.userId).not.toBe(tombstone.id);
  });

  it('1/3: yazim saati kullanilir, 5 dakika beklenir, muhurlu gun reddedilir', async () => {
    const user = await activeUser('midnight-security');
    const { sealDay, getMyReceipt } = await import('../src/modules/ledger/service.ts');
    const { verifyProof } = await import('../src/modules/ledger/merkle.ts');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-02T23:59:59Z'));
    const first = await eventFor(user.id, new Date('2025-01-01T00:00:00Z'));
    expect(first.day).toBe('2026-01-02');
    const saved = await prismaClient.ledgerEvent.findUniqueOrThrow({ where: { seq: first.seq } });
    expect(saved.createdAt.toISOString()).toBe('2026-01-02T23:59:59.000Z');
    expect(await sealDay(first.day, new Date('2026-01-03T00:04:59.999Z'))).toBeNull();
    const root = await sealDay(first.day, new Date('2026-01-03T00:05:00Z'));
    expect(root).not.toBeNull();
    await expect(eventFor(user.id)).rejects.toMatchObject({ code: 'LEDGER_DAY_SEALED' });
    vi.setSystemTime(new Date('2026-01-03T00:05:00Z'));
    const second = await eventFor(user.id, new Date('2026-01-02T23:59:59Z'));
    expect(second.day).toBe('2026-01-03');
    // Eski surumden kalan gec olay: UPDATE yalniz test fixture'i icin.
    await prismaClient.ledgerEvent.update({ where: { seq: second.seq }, data: { day: first.day } });
    const receipt = await getMyReceipt({ ...user, role: 'CITIZEN' }, first.eventId);
    expect(verifyProof(receipt.hash, receipt.proof!, receipt.merkleRoot!)).toBe(true);
    const late = await getMyReceipt({ ...user, role: 'CITIZEN' }, second.eventId);
    expect(late.proof).toBeNull();
    expect(late.merkleRoot).toBeNull();
    expect(await prismaClient.dailyRoot.findUnique({ where: { day: first.day } })).toEqual(root);
  });

  it('2/9/10: gizli gunler ozete eklenmez, muhurlu ozet olay/kisi satirlarini yuklemez', async () => {
    const { getTransparencySummary, listTransparencyDays } = await import('../src/modules/ledger/service.ts');
    for (const [day, count, events, kg] of [
      ['2024-01-01', 5, 5, 10], ['2024-01-02', 4, 500, 1000], ['2024-01-03', 5, 7, 20],
    ] as const) {
      await prismaClient.dailyRoot.create({ data: {
        day, root: 'a'.repeat(64), participantCount: count, eventCount: events,
        verifiedKg: kg, co2eAvoidedKg: kg * 2, energyKwh: kg * 3,
        pointsEarned: 100, pointsRedeemed: 0, lastSeq: events,
        lastHash: 'b'.repeat(64), includesDemoData: false, coefficientVersion: 'test',
      } });
    }
    const events = vi.spyOn(prismaClient.ledgerEvent, 'findMany');
    const transactions = vi.spyOn(prismaClient.pointTransaction, 'findMany');
    const summary = await getTransparencySummary(new Date('2024-01-04T12:00:00Z'));
    expect(summary).toMatchObject({ suppressed: false, eventCount: 12, verifiedKg: 30, co2eAvoidedKg: 60, energyKwh: 90 });
    expect(events).not.toHaveBeenCalled();
    expect(transactions).not.toHaveBeenCalled();
    const days = await listTransparencyDays(90, new Date('2024-01-04T12:00:00Z'));
    expect(days.find((d) => d.date === '2024-01-02')).toMatchObject({ suppressed: true, lastSeq: null, lastHash: null });
  });
});

async function cookieFor(userId: string) {
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  const token = newToken();
  await prismaClient.session.create({ data: {
    userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 3_600_000),
  } });
  return SESSION_COOKIE + '=' + token;
}

describe('5/6: transaction yeniden deneme ve Serializable', () => {
  async function prepare(kind: 'verify' | 'redeem', suffix: string) {
    const user = await activeUser(suffix);
    if (kind === 'redeem') {
      await prismaClient.pointTransaction.create({ data: {
        userId: user.id, type: 'EARN', amount: 1000, idempotencyKey: suffix,
      } });
      const offer = await prismaClient.rewardOffer.findFirstOrThrow({ where: { type: 'DISCOUNT_CODE' } });
      return { url: API + '/rewards/offers/' + offer.id + '/redeem', cookie: await cookieFor(user.id),
        body: { idempotencyKey: suffix }, userId: user.id, expected: 201 };
    }
    const operator = await prismaClient.user.findFirstOrThrow({ where: { role: 'OPERATOR' } });
    const point = await prismaClient.collectionPoint.findFirstOrThrow({ where: { operatorId: operator.id } });
    const waste = await prismaClient.wasteType.findFirstOrThrow({ where: { active: true } });
    const deposit = await prismaClient.deposit.create({ data: {
      userId: user.id, wasteTypeId: waste.id, pointId: point.id, declaredWeightG: 1000,
    } });
    return { url: API + '/operator/deposits/' + deposit.id + '/verify', cookie: await cookieFor(operator.id),
      body: { verifiedWeightKg: 1, quality: 'good', weightSource: 'MANUAL' }, userId: user.id, expected: 200 };
  }
  for (const kind of ['verify', 'redeem'] as const) {
    it.each(['P2002', 'P2034', 'P1008', 'SQLITE_BUSY'])('%s gecici hatasi sonrasi ' + kind + ' tek olay olusturur', async (code) => {
      const fixture = await prepare(kind, kind + '-retry-' + code);
      const { Prisma } = await import('@prisma/client');
      const failure = code === 'SQLITE_BUSY'
        ? new Prisma.PrismaClientUnknownRequestError('database is locked: SQLITE_BUSY', { clientVersion: '6' })
        : new Prisma.PrismaClientKnownRequestError('Injected transaction conflict', { code, clientVersion: '6' });
      const transaction = vi.spyOn(prismaClient, '$transaction').mockRejectedValueOnce(failure);
      const result = await request(app).post(fixture.url).set('Cookie', fixture.cookie).send(fixture.body);
      expect(result.status).toBe(fixture.expected);
      expect(transaction).toHaveBeenCalledTimes(2);
      expect(transaction.mock.calls.every((call) => call[1]?.isolationLevel === 'Serializable')).toBe(true);
      transaction.mockRestore();
      expect(await prismaClient.pointTransaction.count({ where: { userId: fixture.userId, ledgerSeq: { not: null } } })).toBe(1);
    });


    it(kind + ': kismi yazim sonrasi hata tum transaction yazilarini geri alir', async () => {
      const fixture = await prepare(kind, kind + '-rollback');
      const { Prisma } = await import('@prisma/client');
      const before = await prismaClient.ledgerEvent.count();
      const execute = prismaClient.$transaction.bind(prismaClient);
      const transaction = vi.spyOn(prismaClient, '$transaction').mockImplementationOnce(async (work, options) => {
        if (typeof work !== 'function') throw new Error('Expected transaction callback');
        return execute(async (tx) => {
          await work(tx);
          throw new Prisma.PrismaClientKnownRequestError('Injected commit conflict', { code: 'P2034', clientVersion: '6' });
        }, options);
      });
      const result = await request(app).post(fixture.url).set('Cookie', fixture.cookie).send(fixture.body);
      expect(result.status).toBe(fixture.expected);
      expect(transaction).toHaveBeenCalledTimes(2);
      transaction.mockRestore();
      expect(await prismaClient.ledgerEvent.count()).toBe(before + 1);
      expect(await prismaClient.pointTransaction.count({ where: { userId: fixture.userId, ledgerSeq: { not: null } } })).toBe(1);
    });

    it(kind + ': eszamanli ayni istek tek olay uretir', async () => {
      const fixture = await prepare(kind, kind + '-concurrent');
      const results = await Promise.all([1, 2].map(() =>
        request(app).post(fixture.url).set('Cookie', fixture.cookie).send(fixture.body),
      ));
      expect(results.map((r) => r.status).sort()).toEqual(kind === 'verify' ? [200, 409] : [200, 201]);
      expect(await prismaClient.pointTransaction.count({ where: { userId: fixture.userId, ledgerSeq: { not: null } } })).toBe(1);
    });

    it(kind + ': uc yeniden deneme sonrasi 409 RETRY; veri degismez', async () => {
      const fixture = await prepare(kind, kind + '-retry-exhausted');
      const before = await prismaClient.ledgerEvent.count();
      const { Prisma } = await import('@prisma/client');
      const transaction = vi.spyOn(prismaClient, '$transaction').mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Injected write conflict', { code: 'P2034', clientVersion: '6' }),
      );
      const result = await request(app).post(fixture.url).set('Cookie', fixture.cookie).send(fixture.body);
      expect(result.status).toBe(409);
      expect(result.body.error.code).toBe('RETRY');
      expect(transaction).toHaveBeenCalledTimes(4);
      transaction.mockRestore();
      expect(await prismaClient.ledgerEvent.count()).toBe(before);
    });
  }
});

it('3: gunluk toplam yazim gununden gelir ve muhur oncesi silmede korunur', async () => {
  const { appendEvent, eraseMyAccount, sealDay } = await import('../src/modules/ledger/service.ts');
  const user = await activeUser('midnight-totals');
  const source = await prismaClient.deposit.findFirstOrThrow();
  const verifiedAt = new Date('2023-02-01T23:59:59Z');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2023-02-02T00:00:01Z'));
  await prismaClient.$transaction(async (tx) => {
    const deposit = await tx.deposit.create({ data: {
      userId: user.id, wasteTypeId: source.wasteTypeId, pointId: source.pointId,
      declaredWeightG: 1000, verifiedWeightG: 1000, status: 'VERIFIED',
      co2eAvoidedG: 600, energyWh: 850, verifiedAt, isDemo: true,
    } });
    const event = await appendEvent(tx, {
      userId: user.id, type: 'EARN', grams: 1000, points: 10, coefficientVersion: 'test',
      occurredAt: verifiedAt, co2eAvoidedG: 600, energyWh: 850, isDemo: true,
    });
    await tx.pointTransaction.create({ data: {
      userId: user.id, depositId: deposit.id, type: 'EARN', amount: 10,
      ledgerSeq: event.seq, idempotencyKey: 'midnight-totals',
    } });
  });
  await eraseMyAccount({ ...user, role: 'CITIZEN' });
  const root = await sealDay('2023-02-02', new Date('2023-02-03T00:05:00Z'));
  expect(root).toMatchObject({ verifiedKg: 1, co2eAvoidedKg: 0.6, energyKwh: 0.85, includesDemoData: true });
  expect(await sealDay('2023-02-01', new Date('2023-02-03T00:05:00Z'))).toBeNull();
});

it('demo REDEEM etiketi muhur oncesi hesap silinse de korunur', async () => {
  const { appendEvent, eraseMyAccount, sealDay } = await import('../src/modules/ledger/service.ts');
  const user = await activeUser('redeem-demo-erased');
  await prismaClient.user.update({ where: { id: user.id }, data: { isDemo: true } });
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2022-01-01T12:00:00Z'));
  await prismaClient.$transaction(async (tx) => {
    const event = await appendEvent(tx, {
      userId: user.id, type: 'REDEEM', points: -10, grams: 0, coefficientVersion: 'test',
    });
    await tx.pointTransaction.create({ data: {
      userId: user.id, type: 'SPEND', amount: -10, ledgerSeq: event.seq, idempotencyKey: 'demo-erased',
    } });
  });
  await eraseMyAccount({ ...user, role: 'CITIZEN' });
  const root = await sealDay('2022-01-01', new Date('2022-01-02T00:05:00Z'));
  expect(root).toMatchObject({ includesDemoData: true, pointsRedeemed: 10 });
});
