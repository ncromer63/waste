// Uc basina Prisma sorgu sayisi ve sure olcumu (PRISMA_QUERY_COUNT=1 gerekir; sorgu metni tutulmaz).
// Kullanim: PRISMA_QUERY_COUNT=1 DEMO_PASSWORD=... node --import tsx scripts/load/count-queries.ts
import type { AddressInfo } from 'node:net';
import { performance } from 'node:perf_hooks';

process.env.PRISMA_QUERY_COUNT = '1';
const { createApp } = await import('../../src/app.ts');
const { queryStats, prisma } = await import('../../src/shared/db.ts');

const password = process.env.DEMO_PASSWORD;
if (!password) throw new Error('DEMO_PASSWORD gerekli');

const server = createApp({ scaleDeviceKey: undefined }).listen(0, '127.0.0.1');
await new Promise<void>((resolve) => server.once('listening', resolve));
const base =`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;

async function login(email: string): Promise<string> {
  const res = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const cookie = (res.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
  if (res.status !== 200 || !cookie) throw new Error(`Giris basarisiz (${res.status})`);
  return cookie;
}

async function measure(label: string, path: string, cookie: string | null): Promise<void> {
  const headers: Record<string, string> = cookie ? { cookie } : {};
  await fetch(`${base}${path}`, { headers }); // isinma
  const rounds = 5;
  const before = queryStats.count;
  const t0 = performance.now();
  for (let i = 0; i < rounds; i += 1) {
    const res = await fetch(`${base}${path}`, { headers });
    await res.arrayBuffer();
  }
  const ms = (performance.now() - t0) / rounds;
  const queries = (queryStats.count - before) / rounds;
  console.log(`${label.padEnd(28)} sorgu/istek=${queries.toFixed(1).padStart(5)}  ort ms=${ms.toFixed(1)}`);
}

const citizen = await login('vatandas@demo.waste');
const operator = await login('gorevli@demo.waste');
for (const [label, path] of [
  ['GET /transparency/summary', '/transparency/summary'],
  ['GET /transparency/days', '/transparency/days'],
  ['GET /transparency/stats', '/transparency/stats'],
] as const) await measure(label, path, null);
for (const [label, path] of [
  ['GET /me/loyalty', '/me/loyalty'],
  ['GET /me/summary', '/me/summary'],
  ['GET /me/receipts', '/me/receipts'],
  ['GET /rewards/offers', '/rewards/offers'],
  ['GET /rewards/transactions', '/rewards/transactions'],
  ['GET /rewards/redemptions', '/rewards/redemptions'],
  ['GET /deposits/me', '/deposits/me'],
] as const) await measure(label, path, citizen);
await measure('GET /operator/deposits', '/operator/deposits', operator);

server.close();
await prisma.$disconnect();
