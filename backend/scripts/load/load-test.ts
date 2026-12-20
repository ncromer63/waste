// T-118: WASTE yuk testi betigi. Yeni bagimlilik yok: Node 22 fetch, perf_hooks, AbortController.
// Kullanim:
//   node --import tsx backend/scripts/load/load-test.ts --base http://127.0.0.1:3005/api/v1 \
//     --users 100 --duration 30 --concurrency 50 [--out sonuc.json] [--timeout 10000]
// Parola DEMO_PASSWORD ortam degiskeninden okunur. Parola ve cookie asla loga yazilmaz.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

interface Options {
  base: string;
  users: number;
  duration: number;
  concurrency: number;
  timeoutMs: number;
  out: string | null;
}

interface TierProfile {
  label: string;
  concurrency: number;
  durationSec: number;
  representative: boolean;
}

interface Sample {
  name: string;
  status: number; // 0 = ag hatasi / zaman asimi
  ms: number;
}

interface EndpointStats {
  count: number;
  errors: number;
  rateLimited: number;
  p50: number;
  p95: number;
  p99: number;
  statusCounts: Record<string, number>;
}

const HERE = dirname(fileURLToPath(import.meta.url));
const SEED_PATH = resolve(HERE, '../../prisma/seed.ts');
const DEFAULT_TIMEOUT_MS = 10_000;
const SMOKE_100K_SEC = 10;
const PUBLIC_SHARE = 0.5; // isteklerin yarisi girissiz senaryo

function parseArgs(argv: string[]): Options {
  const map = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (key?.startsWith('--')) {
      map.set(key.slice(2), argv[i + 1] ?? '');
      i += 1;
    }
  }
  const num = (k: string, d: number): number => {
    const v = Number(map.get(k) ?? d);
    if (!Number.isFinite(v) || v <= 0) throw new Error(`Gecersiz --${k}`);
    return v;
  };
  return {
    base: (map.get('base') ?? 'http://127.0.0.1:3005/api/v1').replace(/\/+$/, ''),
    users: num('users', 100),
    duration: num('duration', 30),
    concurrency: num('concurrency', 50),
    timeoutMs: num('timeout', DEFAULT_TIMEOUT_MS),
    out: map.get('out') ?? null,
  };
}

// Sanal kullanici sayisi gercek baglanti sayisina dogrudan cevrilmez; esz. baglanti ve sure ile temsil edilir.
function profileFor(opts: Options): TierProfile {
  const u = opts.users;
  if (u >= 100_000) {
    return { label: '100k', concurrency: Math.max(opts.concurrency, 500), durationSec: SMOKE_100K_SEC, representative: true };
  }
  if (u >= 10_000) return { label: '10k', concurrency: Math.max(opts.concurrency, 200), durationSec: opts.duration, representative: true };
  if (u >= 1_000) return { label: '1k', concurrency: Math.max(opts.concurrency, 100), durationSec: opts.duration, representative: false };
  return { label: '100', concurrency: opts.concurrency, durationSec: opts.duration, representative: false };
}

function readSeedEmails(): string[] {
  const src = readFileSync(SEED_PATH, 'utf8');
  const block = /const users = \[([\s\S]*?)\] as const;/.exec(src)?.[1] ?? '';
  const emails = [...block.matchAll(/email:\s*'([^']+)'/g)].map((m) => m[1] as string);
  if (emails.length === 0) throw new Error('seed.ts icinde demo e-posta bulunamadi');
  return emails;
}

async function timedFetch(url: string, init: RequestInit, timeoutMs: number): Promise<{ status: number; ms: number; res: Response | null }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    await res.arrayBuffer(); // govdeyi tuket ki baglanti yeniden kullanilsin
    return { status: res.status, ms: performance.now() - t0, res };
  } catch {
    return { status: 0, ms: performance.now() - t0, res: null };
  } finally {
    clearTimeout(timer);
  }
}

function extractCookie(res: Response): string | null {
  const list = res.headers.getSetCookie?.() ?? [];
  const parts = list.map((c) => c.split(';')[0]).filter((c): c is string => Boolean(c));
  return parts.length > 0 ? parts.join('; ') : null;
}

// Giris rate limit'e takilmamak icin her demo hesap bir kez giris yapar; oturumlar sanal kullanicilarca paylasilir.
async function loginAll(opts: Options, samples: Sample[]): Promise<string[]> {
  const password = process.env.DEMO_PASSWORD;
  if (!password) {
    console.error('UYARI: DEMO_PASSWORD yok; girisli senaryo atlanacak.');
    return [];
  }
  const cookies: string[] = [];
  for (const email of readSeedEmails()) {
    const r = await timedFetch(
      `${opts.base}/auth/login`,
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) },
      opts.timeoutMs,
    );
    samples.push({ name: 'POST /auth/login', status: r.status, ms: r.ms });
    const c = r.res && r.status === 200 ? extractCookie(r.res) : null;
    if (c) cookies.push(c);
    else console.error(`Giris basarisiz (durum ${r.status}) hesap #${cookies.length + 1}`);
  }
  return cookies;
}

const PUBLIC_PATHS = ['/transparency/summary', '/transparency/days', '/transparency/stats'] as const;
const AUTH_PATHS = ['/me/loyalty', '/me/receipts', '/rewards/offers'] as const;

async function worker(id: number, opts: Options, deadline: number, cookies: string[], samples: Sample[]): Promise<void> {
  let i = id;
  while (performance.now() < deadline) {
    const usePublic = cookies.length === 0 || (i % 100) / 100 < PUBLIC_SHARE;
    const path = usePublic ? PUBLIC_PATHS[i % PUBLIC_PATHS.length] : AUTH_PATHS[i % AUTH_PATHS.length];
    const headers: Record<string, string> = {};
    if (!usePublic) headers.cookie = cookies[i % cookies.length] as string;
    const r = await timedFetch(`${opts.base}${path}`, { headers }, opts.timeoutMs);
    samples.push({ name: `GET ${path}`, status: r.status, ms: r.ms });
    i += 1;
  }
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Math.round((sorted[Math.max(0, idx)] as number) * 100) / 100;
}

function summarize(samples: Sample[]): EndpointStats {
  const sorted = samples.map((s) => s.ms).sort((a, b) => a - b);
  const statusCounts: Record<string, number> = {};
  let errors = 0;
  let rateLimited = 0;
  for (const s of samples) {
    const key = s.status === 0 ? 'network' : String(s.status);
    statusCounts[key] = (statusCounts[key] ?? 0) + 1;
    if (s.status === 429) rateLimited += 1;
    else if (s.status === 0 || s.status >= 400) errors += 1;
  }
  return { count: samples.length, errors, rateLimited, p50: percentile(sorted, 50), p95: percentile(sorted, 95), p99: percentile(sorted, 99), statusCounts };
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2));
  const tier = profileFor(opts);
  const samples: Sample[] = [];
  const cookies = await loginAll(opts, samples);

  const start = performance.now();
  const deadline = start + tier.durationSec * 1000;
  await Promise.all(Array.from({ length: tier.concurrency }, (_, k) => worker(k, opts, deadline, cookies, samples)));
  const elapsedSec = (performance.now() - start) / 1000;

  const byEndpoint: Record<string, EndpointStats> = {};
  for (const name of new Set(samples.map((s) => s.name))) {
    byEndpoint[name] = summarize(samples.filter((s) => s.name === name));
  }
  const total = summarize(samples);
  const report = {
    tool: 'waste-load-test T-118',
    startedAt: new Date(Date.now() - elapsedSec * 1000).toISOString(),
    base: opts.base,
    tier: tier.label,
    virtualUsers: opts.users,
    concurrency: tier.concurrency,
    durationSec: tier.durationSec,
    note: tier.representative ? 'yerelde temsili: sanal kullanici esz. baglanti ve istek hiziyla olceklendi' : null,
    sessions: cookies.length,
    elapsedSec: Math.round(elapsedSec * 100) / 100,
    requests: total.count,
    rps: Math.round((total.count / Math.max(elapsedSec, 0.001)) * 100) / 100,
    latencyMs: { p50: total.p50, p95: total.p95, p99: total.p99 },
    errorRate: total.count ? Math.round((total.errors / total.count) * 10_000) / 10_000 : 0,
    rateLimitedRate: total.count ? Math.round((total.rateLimited / total.count) * 10_000) / 10_000 : 0,
    statusCounts: total.statusCounts,
    byEndpoint,
  };
  const json = JSON.stringify(report, null, 2);
  console.log(json);
  if (opts.out) writeFileSync(opts.out, json + '\n', 'utf8');
}

main().catch((err: unknown) => {
  console.error('Yuk testi hatasi:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
