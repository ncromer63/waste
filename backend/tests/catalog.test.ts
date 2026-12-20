import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Gecici, kendi kendine yeten veritabani: migrate + seed, sonra uygulama yuklenir.
const tmpDir = mkdtempSync(join(tmpdir(), 'waste-catalog-'));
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

type App = import('express').Express;
let app: App;
let cookie: string;
let prismaClient: typeof import('../src/shared/db.ts').prisma;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);
  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');
  prismaClient = prisma;
  app = createApp();
  const user = await prisma.user.findFirstOrThrow({ where: { role: 'CITIZEN' } });
  const token = newToken();
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + 3_600_000) },
  });
  cookie = `${SESSION_COOKIE}=${token}`;
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

describe('katalog uclari', () => {
  it('oturumsuz -> 401', async () => {
    for (const path of ['/api/v1/waste-types', '/api/v1/collection-points']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  });

  it('GET /waste-types -> 3 aktif tur, yalniz sozlesme alanlari', async () => {
    const res = await request(app).get('/api/v1/waste-types').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    for (const t of res.body) {
      expect(Object.keys(t).sort()).toEqual(['code', 'id', 'name', 'pointFactor']);
    }
  });

  it('GET /collection-points -> 2 aktif nokta, kg biriminde', async () => {
    const res = await request(app).get('/api/v1/collection-points').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    for (const p of res.body) {
      expect(Object.keys(p).sort()).toEqual(['address', 'capacityKg', 'id', 'name']);
    }
    expect(res.body.map((p: { capacityKg: number }) => p.capacityKg).sort((a: number, b: number) => a - b)).toEqual([80, 200]);
  });

  it('pasif kayitlar donmez', async () => {
    const point = await prismaClient.collectionPoint.findFirstOrThrow();
    await prismaClient.collectionPoint.update({ where: { id: point.id }, data: { active: false } });
    const res = await request(app).get('/api/v1/collection-points').set('Cookie', cookie);
    expect(res.body).toHaveLength(1);
    await prismaClient.collectionPoint.update({ where: { id: point.id }, data: { active: true } });
  });
});
