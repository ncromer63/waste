import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const tmpDir = mkdtempSync(join(tmpdir(), 'waste-erase-'));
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

describe('T-113 & L-04: POST /me/erase kripto-parcalama', () => {
  it('confirm eksik veya yanlissa 422 doner ve veri degismez', async () => {
    const empty = await request(app)
      .post(`${API}/me/erase`)
      .set('Cookie', citizenCookie)
      .send({});
    expect(empty.status).toBe(422);

    const wrong = await request(app)
      .post(`${API}/me/erase`)
      .set('Cookie', citizenCookie)
      .send({ confirm: 'EVET' });
    expect(wrong.status).toBe(422);

    expect(await prismaClient.userKey.findUnique({ where: { userId: citizenId } })).not.toBeNull();
  });

  it('confirm="SIL" ile 204: eski cookie 401, UserKey yok, ledgerSeq null, LedgerEvent sayisi ayni', async () => {
    const ledgerCountBefore = await prismaClient.ledgerEvent.count();
    expect(ledgerCountBefore).toBeGreaterThan(0);

    // Once gecmis gunleri muhurle ki toplamlarin korunmasi da dogrulansin
    const summaryBefore = await request(app).get(`${API}/transparency/summary`);
    expect(summaryBefore.status).toBe(200);

    const res = await request(app)
      .post(`${API}/me/erase`)
      .set('Cookie', citizenCookie)
      .send({ confirm: 'SIL' });
    expect(res.status).toBe(204);

    // Eski cookie artik 401
    const meAfter = await request(app).get(`${API}/auth/me`).set('Cookie', citizenCookie);
    expect(meAfter.status).toBe(401);

    // UserKey silinmis
    expect(await prismaClient.userKey.findUnique({ where: { userId: citizenId } })).toBeNull();

    // PointTransaction.ledgerSeq baglari kesilmis
    const linkedCount = await prismaClient.pointTransaction.count({
      where: { userId: citizenId, ledgerSeq: { not: null } },
    });
    expect(linkedCount).toBe(0);

    // Uyelikler silinmis
    expect(await prismaClient.membership.count({ where: { userId: citizenId } })).toBe(0);

    // Kullanici anonimlestirilmis
    const erasedUser = await prismaClient.user.findUniqueOrThrow({ where: { id: citizenId } });
    expect(erasedUser.name).toBe('Silinmis kullanici');
    expect(erasedUser.email).toMatch(/^erased-.+@invalid$/);

    // Defter kayitlari degismemis
    const ledgerCountAfter = await prismaClient.ledgerEvent.count();
    expect(ledgerCountAfter).toBe(ledgerCountBefore);

    // AuditLog kisisiz kayit
    const eraseAudit = await prismaClient.auditLog.findFirst({ where: { action: 'ERASE' } });
    expect(eraseAudit).not.toBeNull();
    expect(eraseAudit!.actorId).toBeNull();
    expect(eraseAudit!.entityId).not.toBe(citizenId);

    // Muhurlu toplamlar degismemis
    const summaryAfter = await request(app).get(`${API}/transparency/summary`);
    expect(summaryAfter.status).toBe(200);
    expect(summaryAfter.body).toEqual(summaryBefore.body);
  });
});
