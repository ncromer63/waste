import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.ts';
import { loadCoefficients } from '../src/config/coefficients.ts';
import { calculateCollectionPriority } from '../src/engine/index.ts';
import { hashToken, newToken, SESSION_COOKIE } from '../src/middleware/auth.ts';
import { prisma } from '../src/shared/db.ts';

// T-71: gercek engine ile uc (sahte hesap degil). Ortak Vitest gecici SQLite veritabani.
const coefficients = loadCoefficients();
const NOW = new Date('2026-12-20T12:00:00.000Z');
const HOUR = 3_600_000;
const tag = `eng${Date.now()}`;
let cookie: string;
const pointIds: Record<string, string> = {};

const app = createApp({
  collectionPriorityCalculator: (capacityKg, loads, now) =>
    calculateCollectionPriority(coefficients, capacityKg, loads, now),
  clock: () => NOW,
});

beforeAll(async () => {
  const operator = await prisma.user.create({
    data: { name: 'Eng Op', email: `${tag}@priority.test`, passwordHash: 'x-not-a-real-hash', role: 'OPERATOR' },
  });
  const citizen = await prisma.user.findFirstOrThrow({ where: { role: 'CITIZEN' } });
  const type = await prisma.wasteType.findFirstOrThrow({ where: { code: 'FRUIT_VEG' } });
  const token = newToken();
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId: operator.id, expiresAt: new Date(Date.now() + HOUR) },
  });
  cookie = `${SESSION_COOKIE}=${token}`;

  const point = (name: string, capacityKg: number) =>
    prisma.collectionPoint.create({ data: { name: `${tag}-${name}`, capacityKg, operatorId: operator.id, active: true } });
  const deposit = (pointId: string, declaredWeightG: number, hoursAgo: number) =>
    prisma.deposit.create({
      data: {
        userId: citizen.id,
        wasteTypeId: type.id,
        pointId,
        declaredWeightG,
        status: 'PENDING',
        createdAt: new Date(NOW.getTime() - hoursAgo * HOUR),
      },
    });

  const e06 = await point('e06', 100);
  await deposit(e06.id, 30_000, 12);
  await deposit(e06.id, 30_000, 6);
  const negative = await point('negatif', 100);
  await deposit(negative.id, 5_000, 1);
  await deposit(negative.id, -9_000, 1);
  pointIds.e06 = e06.id;
  pointIds.negative = negative.id;
});

afterAll(async () => {
  await prisma.deposit.deleteMany({ where: { pointId: { in: Object.values(pointIds) } } });
  await prisma.collectionPoint.deleteMany({ where: { id: { in: Object.values(pointIds) } } });
});

describe('T-71 gercek engine ile uc', () => {
  it('ADR E-06 vakasi uctan: 46 MEDIUM SCORE, bilesenler 60 / 25 / 50.8', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await request(app).get('/api/v1/operator/collection-priority').set('Cookie', cookie);
    expect(res.status).toBe(200);
    const row = res.body.find((r: { pointId: string }) => r.pointId === pointIds.e06);
    expect(row).toMatchObject({
      score: 46,
      level: 'MEDIUM',
      levelReason: 'SCORE',
      components: { fill: 60, wait: 25, energy: 50.8 },
      pendingCount: 2,
      pendingDeclaredKg: 60,
      coefficientVersion: coefficients.version,
      error: null,
    });
  });

  it('bozuk veri (negatif gram toplami) listeyi dusurmez: o nokta UNKNOWN INVALID_WEIGHT', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await request(app).get('/api/v1/operator/collection-priority').set('Cookie', cookie);
    expect(res.status).toBe(200);
    const row = res.body.find((r: { pointId: string }) => r.pointId === pointIds.negative);
    expect(row).toMatchObject({ level: 'UNKNOWN', score: null, pendingDeclaredKg: 0, error: { code: 'INVALID_WEIGHT' } });
    expect(res.body.find((r: { pointId: string }) => r.pointId === pointIds.e06).score).toBe(46);
    errSpy.mockRestore();
  });
});
