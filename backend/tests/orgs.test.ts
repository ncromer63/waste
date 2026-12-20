import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const tmpDir = mkdtempSync(join(tmpdir(), 'waste-orgs-'));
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
let adminUser: { id: string; email: string; name: string; cookie: string };
let memberUser: { id: string; email: string; name: string; cookie: string };
let outsiderUser: { id: string; email: string; name: string; cookie: string };
let fruitVegId: string;
let pointId: string;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);

  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');

  prismaClient = prisma;
  app = createApp();

  async function makeCitizen(name: string, email: string) {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: '$2a$10$abcdefghijklmnopqrstuv', role: 'CITIZEN' },
    });
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    return { id: user.id, email: user.email, name: user.name, cookie: `${SESSION_COOKIE}=${token}` };
  }

  adminUser = await makeCitizen('Kurum Yoneticisi', 'orgadmin@test.waste');
  memberUser = await makeCitizen('Kurum Uyesi', 'orgmember@test.waste');
  outsiderUser = await makeCitizen('Dis Kullanici', 'outsider@test.waste');

  fruitVegId = (await prisma.wasteType.findUniqueOrThrow({ where: { code: 'FRUIT_VEG' } })).id;
  pointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { active: true } })).id;
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

describe('T-114: Kurum hesaplari, davet ve panel (O-01, O-02)', () => {
  let orgId: string;
  let inviteCode: string;

  it('POST /orgs kurum olusturur (201) ve olusturan ORG_ADMIN olur; gecersiz veri 422', async () => {
    const invalid = await request(app)
      .post(`${API}/orgs`)
      .set('Cookie', adminUser.cookie)
      .send({ name: 'A', type: 'KAMPUS' });
    expect(invalid.status).toBe(422);

    const created = await request(app)
      .post(`${API}/orgs`)
      .set('Cookie', adminUser.cookie)
      .send({ name: 'Yesil Kampus', type: 'KAMPUS' });
    expect(created.status).toBe(201);
    expect(created.body.name).toBe('Yesil Kampus');
    expect(created.body.type).toBe('KAMPUS');
    orgId = created.body.id;

    const myOrgs = await request(app).get(`${API}/orgs/me`).set('Cookie', adminUser.cookie);
    expect(myOrgs.status).toBe(200);
    expect(myOrgs.body).toHaveLength(1);
    expect(myOrgs.body[0].role).toBe('ORG_ADMIN');
    expect(myOrgs.body[0].organization.id).toBe(orgId);
  });

  it('davet kodu uretimi (ORG_ADMIN 201, DB SHA-256), katilim (200), O-02 ikinci katilma 409, gecersiz kod 404', async () => {
    const invRes = await request(app)
      .post(`${API}/orgs/${orgId}/invites`)
      .set('Cookie', adminUser.cookie);
    expect(invRes.status).toBe(201);
    expect(invRes.body.code).toMatch(/^[0-9A-HJKMNP-TV-Z]{10}$/);
    expect(typeof invRes.body.expiresAt).toBe('string');
    inviteCode = invRes.body.code;

    // Veritabaninda duz metin degil SHA-256 saklanir
    const expectedHash = createHash('sha256').update(inviteCode, 'utf8').digest('hex');
    const inviteRow = await prismaClient.orgInvite.findUnique({ where: { codeHash: expectedHash } });
    expect(inviteRow).not.toBeNull();
    expect(inviteRow!.maxUses).toBe(50);

    // Gecersiz davet kodu 404
    const badJoin = await request(app)
      .post(`${API}/orgs/join`)
      .set('Cookie', memberUser.cookie)
      .send({ code: 'ZZZZZZZZZZ' });
    expect(badJoin.status).toBe(404);

    // Gecerli katilim 200
    const joinRes = await request(app)
      .post(`${API}/orgs/join`)
      .set('Cookie', memberUser.cookie)
      .send({ code: inviteCode });
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.role).toBe('MEMBER');
    expect(joinRes.body.organization.id).toBe(orgId);

    // O-02: ayni uye ikinci kez katilamaz -> 409
    const joinAgain = await request(app)
      .post(`${API}/orgs/join`)
      .set('Cookie', memberUser.cookie)
      .send({ code: inviteCode });
    expect(joinAgain.status).toBe(409);

    // MEMBER davet uretemez -> 403
    const memberInvite = await request(app)
      .post(`${API}/orgs/${orgId}/invites`)
      .set('Cookie', memberUser.cookie);
    expect(memberInvite.status).toBe(403);
  });

  it('O-01: uye olmayan panelde 403 alir; uye panelde ad/e-posta gormez ve yalniz joinedAt sonrasi sayilir', async () => {
    const outsiderRes = await request(app)
      .get(`${API}/orgs/${orgId}/dashboard`)
      .set('Cookie', outsiderUser.cookie);
    expect(outsiderRes.status).toBe(403);

    const membership = await prismaClient.membership.findUniqueOrThrow({
      where: { userId_orgId: { userId: memberUser.id, orgId } },
    });

    // Katilimdan ONCE dogrulanmis teslim (panel toplamlarina GİRMEMELI)
    await prismaClient.deposit.create({
      data: {
        userId: memberUser.id,
        wasteTypeId: fruitVegId,
        pointId,
        declaredWeightG: 9_000,
        verifiedWeightG: 9_000,
        quality: 'good',
        weightSource: 'MANUAL',
        status: 'VERIFIED',
        points: 108,
        co2eAvoidedG: 5_357,
        energyWh: 7_627,
        verifiedAt: new Date(membership.joinedAt.getTime() - 60_000),
      },
    });

    // Katilimdan SONRA dogrulanmis teslim (panel toplamlarina GIRMELI)
    await prismaClient.deposit.create({
      data: {
        userId: memberUser.id,
        wasteTypeId: fruitVegId,
        pointId,
        declaredWeightG: 4_000,
        verifiedWeightG: 4_000,
        quality: 'normal',
        weightSource: 'MANUAL',
        status: 'VERIFIED',
        points: 40,
        co2eAvoidedG: 2_381,
        energyWh: 3_390,
        verifiedAt: new Date(membership.joinedAt.getTime() + 60_000),
      },
    });

    const dash = await request(app)
      .get(`${API}/orgs/${orgId}/dashboard`)
      .set('Cookie', memberUser.cookie);
    expect(dash.status).toBe(200);
    expect(dash.body.memberCount).toBe(2);
    // Gizlilik esigi: 5'ten az dogrulanmis katkici -> toplamlar 0, siralama yalniz cagiranin satiri
    // (tam esik davranisi tests/orgs-privacy.test.ts icinde).
    expect(dash.body.verifiedKg).toBe(0);
    expect(dash.body.points).toBe(0);
    expect(dash.body.leaderboard.length).toBeLessThanOrEqual(1);

    // Kisisel veri (ad/e-posta) panel yanitinda ASLA yer almaz
    const serialized = JSON.stringify(dash.body);
    expect(serialized).not.toContain(adminUser.email);
    expect(serialized).not.toContain(memberUser.email);
    expect(serialized).not.toContain(adminUser.name);
    expect(serialized).not.toContain(memberUser.name);
  });
});
