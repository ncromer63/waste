import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { loadCoefficients } from '../src/config/coefficients.ts';
import { computeLoyalty, type LoyaltyPointEntry } from '../src/engine/index.ts';
import { prisma } from '../src/shared/db.ts';
import { getMyLoyalty } from '../src/modules/rewards/service.ts';

// Pencere/toplam yolu (100+ satir) tum satirlari FIFO ile isleyen eski hesapla birebir ayni sonucu vermeli.
const cfg = loadCoefficients();
const DAY = 86_400_000;
const createdUserIds: string[] = [];

/** Tekrarlanabilir sahte rastgele sayi uretici (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Row {
  type: 'EARN' | 'SPEND' | 'REVERSAL';
  amount: number;
  createdAt: Date;
}

function randomRows(next: () => number, now: Date, count: number, spendShare: number, spanDays: number): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < count; i += 1) {
    const offsetDays = Math.floor(next() * spanDays) - 5; // birazi gelecekte (motor yok sayar)
    const createdAt = new Date(now.getTime() - offsetDays * DAY - Math.floor(next() * DAY));
    const roll = next();
    if (roll < spendShare) {
      rows.push({ type: roll < spendShare / 6 ? 'REVERSAL' : 'SPEND', amount: -(1 + Math.floor(next() * 40)), createdAt });
    } else {
      rows.push({ type: 'EARN', amount: next() < 0.03 ? 0 : 1 + Math.floor(next() * 30), createdAt });
    }
  }
  return rows;
}

function referenceLoyalty(rows: readonly Row[], now: Date) {
  const earns: LoyaltyPointEntry[] = [];
  const spends: LoyaltyPointEntry[] = [];
  for (const r of rows) {
    if (r.type === 'EARN' && r.amount > 0) earns.push({ points: r.amount, at: r.createdAt });
    else if (r.type !== 'EARN' && r.amount !== 0) spends.push({ points: Math.abs(r.amount), at: r.createdAt });
  }
  return computeLoyalty({ earns, spends, verifiedKg: 0, now, cfg });
}

async function insertUserWithRows(rows: readonly Row[]): Promise<string> {
  const id = randomUUID();
  await prisma.user.create({
    data: { id, name: 'Esdegerlik', email: `esdeger-${id}@example.test`, passwordHash: '!', role: 'CITIZEN' },
  });
  createdUserIds.push(id);
  await prisma.pointTransaction.createMany({
    data: rows.map((r, i) => ({
      userId: id,
      amount: r.amount,
      type: r.type,
      createdAt: r.createdAt,
      idempotencyKey: `eq:${id}:${i}`,
    })),
  });
  return id;
}

afterAll(async () => {
  await prisma.pointTransaction.deleteMany({ where: { userId: { in: createdUserIds } } });
  await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
});

describe('sadakat: pencere yolu tam FIFO ile ayni (200 islem)', () => {
  // Ay sonu kirpmasi ve kesin 12. ay siniri icin zorlu "simdi" degerleri.
  const nowCandidates = [
    '2026-12-20T09:30:00.000Z',
    '2026-03-31T12:00:00.000Z',
    '2026-08-31T23:59:59.000Z',
    '2026-02-28T00:00:00.000Z',
    '2025-05-30T18:10:00.000Z',
    '2026-01-31T06:00:00.000Z',
  ];

  it.each(nowCandidates)('rastgele 200 islem, simdi=%s', async (nowIso) => {
    const now = new Date(nowIso);
    for (let seed = 1; seed <= 6; seed += 1) {
      const next = rng(seed * 7919 + Date.parse(nowIso) % 10007);
      const spendShare = [0, 0.1, 0.3, 0.45, 0.6, 0.25][seed - 1] ?? 0.3;
      const spanDays = [900, 500, 800, 1100, 420, 700][seed - 1] ?? 700;
      const rows = randomRows(next, now, 200, spendShare, spanDays);
      const userId = await insertUserWithRows(rows);

      const expected = referenceLoyalty(rows, now);
      const actual = await getMyLoyalty({ id: userId, name: 'x', email: 'x@example.test', role: 'CITIZEN' }, now);
      expect(actual, `seed ${seed}`).toEqual(expected);
    }
  });

  // [simdi, kazanclarin ortalandigi gun]: artik gun (29 Subat) kirpmasi ve ay sonu dahil.
  const denseCases: Array<[string, string]> = [
    ['2026-03-31T12:00:00.000Z', '2025-03-31T12:00:00.000Z'],
    ['2025-02-28T12:00:00.000Z', '2024-02-29T12:00:00.000Z'],
    ['2025-03-30T08:00:00.000Z', '2024-02-29T12:00:00.000Z'],
  ];
  it.each(denseCases)('sinira yakin yogun kazanclar ve tek harcama ayni sonucu verir (simdi=%s)', async (nowIso, centerIso) => {
    const now = new Date(nowIso);
    const center = Date.parse(centerIso);
    const rows: Row[] = [];
    for (let day = -45; day <= 75; day += 1) {
      rows.push({ type: 'EARN', amount: 3 + (Math.abs(day) % 5), createdAt: new Date(center + day * DAY) });
      rows.push({ type: 'EARN', amount: 2, createdAt: new Date(center + day * DAY + 15 * 3_600_000) });
    }
    rows.push({ type: 'SPEND', amount: -57, createdAt: new Date(center + 20 * DAY) });
    const userId = await insertUserWithRows(rows);
    const actual = await getMyLoyalty({ id: userId, name: 'x', email: 'x@example.test', role: 'CITIZEN' }, now);
    expect(actual).toEqual(referenceLoyalty(rows, now));
  });

  it('harcamasiz buyuk hesap tamamen toplamla hesaplanir ve esittir', async () => {
    const now = new Date('2026-12-20T09:30:00.000Z');
    const next = rng(42);
    const rows = randomRows(next, now, 250, 0, 800).filter((r) => r.type === 'EARN');
    const userId = await insertUserWithRows(rows);
    const actual = await getMyLoyalty({ id: userId, name: 'x', email: 'x@example.test', role: 'CITIZEN' }, now);
    expect(actual).toEqual(referenceLoyalty(rows, now));
  });
});
