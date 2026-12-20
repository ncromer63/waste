import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  computeCommitment,
  computeEventHash,
  verifyChain,
  type LedgerEventType,
} from '../src/modules/ledger/crypto.ts';
import { merkleRoot, verifyProof } from '../src/modules/ledger/merkle.ts';

const tmpDir = mkdtempSync(join(tmpdir(), 'waste-ledger-'));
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
let sealDayFn: typeof import('../src/modules/ledger/service.ts').sealDay;
let citizenCookie: string;
let otherCitizenCookie: string;
let operatorCookie: string;
let citizen: { id: string; name: string; email: string };
let fruitVegId: string;
let pointId: string;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);

  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  const { sealDay } = await import('../src/modules/ledger/service.ts');

  prismaClient = prisma;
  sealDayFn = sealDay;
  app = createApp();

  async function sessionFor(userId: string): Promise<string> {
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    return `${SESSION_COOKIE}=${token}`;
  }

  citizen = await prisma.user.findFirstOrThrow({
    where: { role: 'CITIZEN' },
    select: { id: true, name: true, email: true },
  });
  const operator = await prisma.user.findFirstOrThrow({ where: { role: 'OPERATOR' } });
  const other = await prisma.user.create({
    data: {
      name: 'Baska Vatandas',
      email: 'baska@test.waste',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuv',
      role: 'CITIZEN',
    },
  });

  citizenCookie = await sessionFor(citizen.id);
  otherCitizenCookie = await sessionFor(other.id);
  operatorCookie = await sessionFor(operator.id);

  fruitVegId = (await prisma.wasteType.findUniqueOrThrow({ where: { code: 'FRUIT_VEG' } })).id;
  pointId = (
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

describe('V5 Defter, makbuz ve Merkle kaniti (L-01..L-05)', () => {
  let todayEventId: string;

  it('L-01 & L-05: verify tek EARN olayi uretir, zincir gecerli, canonical kisisel veri icermez', async () => {
    const beforeCount = await prismaClient.ledgerEvent.count();
    const dep = await prismaClient.deposit.create({
      data: {
        userId: citizen.id,
        wasteTypeId: fruitVegId,
        pointId,
        declaredWeightG: 5_000,
      },
    });

    const res = await request(app)
      .post(`${API}/operator/deposits/${dep.id}/verify`)
      .set('Cookie', operatorCookie)
      .send({ verifiedWeightKg: 5, quality: 'good', weightSource: 'MANUAL' });
    expect(res.status).toBe(200);

    const afterCount = await prismaClient.ledgerEvent.count();
    expect(afterCount).toBe(beforeCount + 1);

    const pt = await prismaClient.pointTransaction.findUniqueOrThrow({
      where: { idempotencyKey: `deposit:${dep.id}:earn` },
    });
    expect(pt.ledgerSeq).not.toBeNull();

    const ev = await prismaClient.ledgerEvent.findUniqueOrThrow({
      where: { seq: pt.ledgerSeq! },
    });
    todayEventId = ev.eventId;

    expect(ev.type).toBe('EARN');
    expect(ev.hash).toBe(computeEventHash(ev.prevHash, ev.seq, 'EARN', ev.commitment));

    const userKey = await prismaClient.userKey.findUniqueOrThrow({ where: { userId: citizen.id } });
    expect(computeCommitment(userKey.key, ev.canonical)).toBe(ev.commitment);

    // L-05: canonical icinde ad, e-posta, userId, depositId, pointId yok
    expect(ev.canonical).not.toContain(citizen.id);
    expect(ev.canonical).not.toContain(citizen.email);
    expect(ev.canonical).not.toContain(citizen.name);
    expect(ev.canonical).not.toContain(dep.id);
    expect(ev.canonical).not.toContain(pointId);
    const parsed = JSON.parse(ev.canonical) as Record<string, unknown>;
    expect(Object.keys(parsed)).toEqual([
      'v',
      'eventId',
      'type',
      'grams',
      'points',
      'coefficientVersion',
      'day',
      'nonce',
    ]);
    expect(parsed.grams).toBe(5000);
    expect(parsed.points).toBe(60);

    // Tum zincir butunlugu
    const allEvents = await prismaClient.ledgerEvent.findMany({ orderBy: { seq: 'asc' } });
    const verification = verifyChain(
      allEvents.map((e) => ({
        seq: e.seq,
        type: e.type as LedgerEventType,
        commitment: e.commitment,
        prevHash: e.prevHash,
        hash: e.hash,
      })),
    );
    expect(verification).toEqual({ valid: true });
  });

  it('GET /me/receipts sayfali doner; bugunku makbuzda merkleRoot ve proof null; baskasinin makbuzu 404', async () => {
    const page1 = await request(app)
      .get(`${API}/me/receipts?limit=3`)
      .set('Cookie', citizenCookie);
    expect(page1.status).toBe(200);
    expect(page1.body.items).toHaveLength(3);
    expect(typeof page1.body.nextCursor).toBe('string');

    const page2 = await request(app)
      .get(`${API}/me/receipts?limit=3&cursor=${page1.body.nextCursor}`)
      .set('Cookie', citizenCookie);
    expect(page2.status).toBe(200);
    expect(page2.body.items.length).toBeGreaterThan(0);
    expect(page2.body.items[0].seq).toBeLessThan(page1.body.items[2].seq);

    // Acik (bugun) olay makbuzu
    const openReceipt = await request(app)
      .get(`${API}/me/receipts/${todayEventId}`)
      .set('Cookie', citizenCookie);
    expect(openReceipt.status).toBe(200);
    expect(openReceipt.body.eventId).toBe(todayEventId);
    expect(openReceipt.body.merkleRoot).toBeNull();
    expect(openReceipt.body.proof).toBeNull();

    // Baskasinin makbuzu 404
    const foreign = await request(app)
      .get(`${API}/me/receipts/${todayEventId}`)
      .set('Cookie', otherCitizenCookie);
    expect(foreign.status).toBe(404);
  });

  it('L-03: kapali gecmis gunde makbuz kaniti koke ulasir; baska gunun kokunde basarisiz olur', async () => {
    // Seed olaylarindan gecmis bir gunu bul ve muhurle
    const pastEvent = await prismaClient.ledgerEvent.findFirstOrThrow({
      where: { eventId: { not: todayEventId } },
      orderBy: { seq: 'asc' },
    });

    const sealed = await sealDayFn(pastEvent.day, new Date(Date.parse(`${pastEvent.day}T00:05:00Z`) + 86_400_000));
    expect(sealed).not.toBeNull();

    const res = await request(app)
      .get(`${API}/me/receipts/${pastEvent.eventId}`)
      .set('Cookie', citizenCookie);
    expect(res.status).toBe(200);
    expect(res.body.merkleRoot).toBe(sealed!.root);
    expect(Array.isArray(res.body.proof)).toBe(true);
    expect(verifyProof(res.body.hash, res.body.proof, res.body.merkleRoot)).toBe(true);

    // Baska gunun kokunde basarisiz
    const differentRoot = merkleRoot(['f'.repeat(64)]);
    expect(verifyProof(res.body.hash, res.body.proof, differentRoot)).toBe(false);
  });

  it('L-02: defter kaydi degistirilirse verifyChain ilk bozuk seq degerini raporlar', async () => {
    const allEvents = await prismaClient.ledgerEvent.findMany({ orderBy: { seq: 'asc' } });
    expect(allEvents.length).toBeGreaterThanOrEqual(3);

    const target = allEvents[1]!;
    const tampered = allEvents.map((e) => ({
      seq: e.seq,
      type: e.type as LedgerEventType,
      commitment: e.seq === target.seq ? 'a'.repeat(64) : e.commitment,
      prevHash: e.prevHash,
      hash: e.hash,
    }));

    const result = verifyChain(tampered);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.brokenSeq).toBe(target.seq);
    }
  });
});
