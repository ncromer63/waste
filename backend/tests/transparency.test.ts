import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const tmpDir = mkdtempSync(join(tmpdir(), 'waste-transparency-'));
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
let appendEventFn: typeof import('../src/modules/ledger/service.ts').appendEvent;
let fruitVegId: string;
let pointId: string;

const FIXED_NOW = new Date('2026-12-20T12:00:00.000Z');
const LOW_PARTICIPANT_DAY = '2025-06-10';
const HIGH_PARTICIPANT_DAY = '2025-06-11';

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);

  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { appendEvent } = await import('../src/modules/ledger/service.ts');

  prismaClient = prisma;
  appendEventFn = appendEvent;
  app = createApp({ clock: () => FIXED_NOW });

  fruitVegId = (await prisma.wasteType.findUniqueOrThrow({ where: { code: 'FRUIT_VEG' } })).id;
  pointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { active: true } })).id;
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

async function seedUserEventOnDay(email: string, day: string, weightG: number, points: number): Promise<void> {
  const user = await prismaClient.user.upsert({
    where: { email },
    update: {},
    create: {
      name: 'Katilimci',
      email,
      passwordHash: '$2a$10$abcdefghijklmnopqrstuv',
      role: 'CITIZEN',
    },
  });
  const occurredAt = new Date(`${day}T10:00:00.000Z`);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(occurredAt);
  try {
  await prismaClient.$transaction(async (tx) => {
    const dep = await tx.deposit.create({
      data: {
        userId: user.id,
        wasteTypeId: fruitVegId,
        pointId,
        declaredWeightG: weightG,
        verifiedWeightG: weightG,
        quality: 'normal',
        weightSource: 'MANUAL',
        status: 'VERIFIED',
        points,
        co2eAvoidedG: Math.round(weightG * 0.6),
        energyWh: Math.round(weightG * 0.85),
        coefficientVersion: '2026-12-19.2',
        verifiedAt: occurredAt,
      },
    });
    const ev = await appendEventFn(tx, {
      userId: user.id,
      type: 'EARN',
      points,
      grams: weightG,
      co2eAvoidedG: Math.round(weightG * 0.6),
      energyWh: Math.round(weightG * 0.85),
      coefficientVersion: '2026-12-19.2',
      occurredAt,
    });
    await tx.pointTransaction.create({
      data: {
        userId: user.id,
        depositId: dep.id,
        amount: points,
        type: 'EARN',
        idempotencyKey: `deposit:${dep.id}:earn`,
        ledgerSeq: ev.seq,
        createdAt: occurredAt,
      },
    });
  });
  } finally { vi.useRealTimers(); }
}

describe('T-111 & T-01: Girissiz seffaflik uclari ve gizlilik esigi', () => {
  it('T-01: girissiz 200; 5 ten az katilimcili gun ve summary suppressed=true + toplamlar null', async () => {
    await seedUserEventOnDay('t-u1@test.waste', LOW_PARTICIPANT_DAY, 2_000, 20);
    await seedUserEventOnDay('t-u2@test.waste', LOW_PARTICIPANT_DAY, 3_000, 30);

    const daysRes = await request(app).get(`${API}/transparency/days`);
    expect(daysRes.status).toBe(200);
    expect(Array.isArray(daysRes.body)).toBe(true);

    const lowDay = daysRes.body.find((d: { date: string }) => d.date === LOW_PARTICIPANT_DAY);
    expect(lowDay).toBeDefined();
    expect(lowDay.suppressed).toBe(true);
    expect(lowDay.eventCount).toBeNull();
    expect(lowDay.verifiedKg).toBeNull();
    expect(lowDay.co2eAvoidedKg).toBeNull();
    expect(lowDay.energyKwh).toBeNull();
    expect(lowDay.pointsEarned).toBeNull();
    expect(lowDay.pointsRedeemed).toBeNull();
    // Kok yayimlanir, zincir ucu gizlenir
    expect(lowDay.merkleRoot).toMatch(/^[0-9a-f]{64}$/);
    expect(lowDay.lastSeq).toBeNull();
    expect(lowDay.lastHash).toBeNull();
    expect(typeof lowDay.publishedAt).toBe('string');

    // Summary: toplamda 3 farkli kullanici (<5) -> suppressed
    const summaryRes = await request(app).get(`${API}/transparency/summary`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.suppressed).toBe(true);
    expect(summaryRes.body.eventCount).toBeNull();
    expect(summaryRes.body.verifiedKg).toBeNull();
    expect(summaryRes.body.days).toBeGreaterThan(0);

    // Bugun (UTC) veya olmayan gun -> 404
    const todayRes = await request(app).get(`${API}/transparency/days/2026-12-20`);
    expect(todayRes.status).toBe(404);
    const missingRes = await request(app).get(`${API}/transparency/days/2020-01-01`);
    expect(missingRes.status).toBe(404);

    // /transparency/stats girissiz 200 (dosya yoksa [])
    const statsRes = await request(app).get(`${API}/transparency/stats`);
    expect(statsRes.status).toBe(200);
    expect(Array.isArray(statsRes.body)).toBe(true);
  });

  it('5 veya daha fazla farkli katilimcili gun suppressed=false ve sayilar dolu; summary de acilir', async () => {
    for (let i = 1; i <= 5; i += 1) {
      await seedUserEventOnDay(`t-five-${i}@test.waste`, HIGH_PARTICIPANT_DAY, 2_000, 20);
    }

    const dayRes = await request(app).get(`${API}/transparency/days/${HIGH_PARTICIPANT_DAY}`);
    expect(dayRes.status).toBe(200);
    expect(dayRes.body.suppressed).toBe(false);
    expect(dayRes.body.eventCount).toBe(5);
    expect(dayRes.body.verifiedKg).toBe(10);
    expect(dayRes.body.pointsEarned).toBe(100);
    expect(dayRes.body.pointsRedeemed).toBe(0);
    expect(dayRes.body.merkleRoot).toMatch(/^[0-9a-f]{64}$/);

    const summaryRes = await request(app).get(`${API}/transparency/summary`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.suppressed).toBe(false);
    expect(summaryRes.body.eventCount).toBe(5);
    expect(summaryRes.body.verifiedKg).toBe(10);
    expect(summaryRes.body.co2eAvoidedKg).toBe(6);
    expect(summaryRes.body.energyKwh).toBe(8.5);
  });
});
