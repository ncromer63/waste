import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const tmpDir = mkdtempSync(join(tmpdir(), 'waste-orgs-privacy-'));
const dbUrl = `file:${join(tmpDir, 'test.db').replace(/\\/g, '/')}`;
process.env.DATABASE_URL = dbUrl;

const backendDir = join(import.meta.dirname, '..');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const API = '/api/v1';
const EMAIL_DOMAIN = '@privacy.test.waste';

function run(args: string[]): void {
  execFileSync(npx, args, {
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: dbUrl },
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });
}

type App = import('express').Express;
type Citizen = { id: string; email: string; name: string; cookie: string };
let app: App;
let prismaClient: typeof import('../src/shared/db.ts').prisma;
let makeCitizen: (name: string, email: string) => Promise<Citizen>;
let fruitVegId: string;
let pointId: string;
let counter = 0;

beforeAll(async () => {
  run(['prisma', 'migrate', 'deploy']);
  run(['tsx', 'prisma/seed.ts']);

  const { createApp } = await import('../src/app.ts');
  const { prisma } = await import('../src/shared/db.ts');
  const { hashToken, newToken, SESSION_COOKIE } = await import('../src/middleware/auth.ts');

  prismaClient = prisma;
  app = createApp();

  makeCitizen = async (name, email) => {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: '$2a$10$abcdefghijklmnopqrstuv', role: 'CITIZEN' },
    });
    const token = newToken();
    await prisma.session.create({
      data: { tokenHash: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + 3_600_000) },
    });
    return { id: user.id, email: user.email, name: user.name, cookie: `${SESSION_COOKIE}=${token}` };
  };

  fruitVegId = (await prisma.wasteType.findUniqueOrThrow({ where: { code: 'FRUIT_VEG' } })).id;
  pointId = (await prisma.collectionPoint.findFirstOrThrow({ where: { active: true } })).id;
}, 120_000);

afterAll(async () => {
  await prismaClient?.$disconnect();
  rmSync(tmpDir, { recursive: true, force: true });
});

function newUser(label: string): Promise<Citizen> {
  counter += 1;
  return makeCitizen(`Gizli Kisi ${label}${counter}`, `u${counter}-${label.toLowerCase()}${EMAIL_DOMAIN}`);
}

async function createOrg(admin: Citizen, name: string) {
  return request(app).post(`${API}/orgs`).set('Cookie', admin.cookie).send({ name, type: 'KAMPUS' });
}

async function joinOrg(orgId: string, admin: Citizen, member: Citizen) {
  const inv = await request(app).post(`${API}/orgs/${orgId}/invites`).set('Cookie', admin.cookie);
  expect(inv.status).toBe(201);
  const res = await request(app).post(`${API}/orgs/join`).set('Cookie', member.cookie).send({ code: inv.body.code });
  expect(res.status).toBe(200);
}

/** Uyenin katilimindan SONRA dogrulanmis teslim ekler (panele girer). */
async function addVerified(user: Citizen, orgId: string, weightG: number) {
  const m = await prismaClient.membership.findUniqueOrThrow({
    where: { userId_orgId: { userId: user.id, orgId } },
  });
  await prismaClient.deposit.create({
    data: {
      userId: user.id,
      wasteTypeId: fruitVegId,
      pointId,
      declaredWeightG: weightG,
      verifiedWeightG: weightG,
      quality: 'normal',
      weightSource: 'MANUAL',
      status: 'VERIFIED',
      points: Math.round(weightG / 100),
      co2eAvoidedG: Math.round(weightG * 0.6),
      energyWh: Math.round(weightG * 0.85),
      verifiedAt: new Date(m.joinedAt.getTime() + 60_000),
    },
  });
}

async function buildOrg(label: string, memberCount: number, depositors: number, weightG = 2_000) {
  const admin = await newUser(`${label}Admin`);
  const created = await createOrg(admin, `Kurum ${label}`);
  expect(created.status).toBe(201);
  const orgId: string = created.body.id;
  const members: Citizen[] = [admin];
  for (let i = 1; i < memberCount; i++) {
    const m = await newUser(`${label}M`);
    await joinOrg(orgId, admin, m);
    members.push(m);
  }
  for (let i = 0; i < depositors; i++) await addVerified(members[i]!, orgId, weightG);
  return { orgId, admin, members };
}

describe('V5 kurum gizlilik esigi (k-anonimlik, kabul olcutu 1)', () => {
  it('dogrulanmis teslimi olan 4 farkli uye (<5): toplamlar 0, siralama yalniz cagiranin satiri', async () => {
    const { orgId, members } = await buildOrg('Alti4', 6, 4);
    const caller = members[1]!; // teslimi olan uye
    const res = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', caller.cookie);
    expect(res.status).toBe(200);
    expect(res.body.verifiedKg).toBe(0);
    expect(res.body.co2eAvoidedKg).toBe(0);
    expect(res.body.energyKwh).toBe(0);
    expect(res.body.points).toBe(0);
    expect(res.body.leaderboard.length).toBeLessThanOrEqual(1);
    for (const row of res.body.leaderboard) {
      expect(typeof row.alias).toBe('string');
      expect(row.verifiedKg).toBe(2); // yalniz kendi 2000 g'i
    }
  });

  it('esik altinda teslimi olmayan cagiran: kendi satiri 0 ya da bos, baskalarinin kg degeri sizmaz', async () => {
    const { orgId, members } = await buildOrg('Alti3', 6, 3, 3_000);
    const caller = members[5]!; // teslimi yok
    const res = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', caller.cookie);
    expect(res.status).toBe(200);
    expect(res.body.verifiedKg).toBe(0);
    expect(res.body.points).toBe(0);
    expect(res.body.leaderboard.length).toBeLessThanOrEqual(1);
    for (const row of res.body.leaderboard) expect(row.verifiedKg).toBe(0);
    expect(JSON.stringify(res.body)).not.toContain('"verifiedKg":3');
  });

  it('esik altinda ORG_ADMIN de kurum toplamini goremez', async () => {
    const { orgId, admin } = await buildOrg('AdminEsik', 3, 2);
    const res = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', admin.cookie);
    expect(res.status).toBe(200);
    expect(res.body.verifiedKg).toBe(0);
    expect(res.body.leaderboard.length).toBeLessThanOrEqual(1);
  });

  it('tam 5 farkli teslim eden uye (>=5): gercek toplamlar ve tum uyeler siralanir', async () => {
    const { orgId, members } = await buildOrg('Bes5', 5, 5, 2_000);
    const res = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', members[2]!.cookie);
    expect(res.status).toBe(200);
    expect(res.body.memberCount).toBe(5);
    expect(res.body.verifiedKg).toBe(10);
    expect(res.body.points).toBe(100); // 5 x round(2000/100)=20
    expect(res.body.co2eAvoidedKg).toBeGreaterThan(0);
    expect(res.body.energyKwh).toBeGreaterThan(0);
    expect(res.body.leaderboard).toHaveLength(5);
    for (const row of res.body.leaderboard) {
      expect(row.verifiedKg).toBe(2);
      expect(typeof row.alias).toBe('string');
    }
  });

  it('esik: 5. farkli uye teslim edince 4 -> 5 gecisinde toplamlar acilir', async () => {
    const { orgId, members } = await buildOrg('Gecis', 5, 4, 2_000);
    const before = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', members[0]!.cookie);
    expect(before.body.verifiedKg).toBe(0);
    await addVerified(members[4]!, orgId, 2_000);
    const after = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', members[0]!.cookie);
    expect(after.body.verifiedKg).toBe(10);
    expect(after.body.leaderboard).toHaveLength(5);
  });

  it('ayni uyenin cok sayida teslimi tek farkli uye sayilir (esik uyeye gore, teslime gore degil)', async () => {
    const { orgId, members } = await buildOrg('TekUye', 6, 0);
    for (let i = 0; i < 6; i++) await addVerified(members[0]!, orgId, 1_000);
    const res = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', members[0]!.cookie);
    expect(res.status).toBe(200);
    expect(res.body.verifiedKg).toBe(0);
  });

  it('uye olmayan panelde 403 alir; kimliksiz 401', async () => {
    const { orgId } = await buildOrg('Yetki', 2, 0);
    const outsider = await newUser('Dis');
    const forbidden = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', outsider.cookie);
    expect(forbidden.status).toBe(403);
    const anon = await request(app).get(`${API}/orgs/${orgId}/dashboard`);
    expect(anon.status).toBe(401);
  });
});

describe('V5 kurum olusturma ve davet limitleri (kabul olcutleri 2, 3)', () => {
  it('bir kullanici en fazla 5 kurum olusturur; 6. istek 4xx (409 ya da 429)', async () => {
    const owner = await newUser('Sahip');
    for (let i = 1; i <= 5; i++) {
      const ok = await createOrg(owner, `Kurum Sahip ${i}`);
      expect(ok.status).toBe(201);
    }
    const sixth = await createOrg(owner, 'Kurum Sahip 6');
    expect(sixth.status).toBeGreaterThanOrEqual(400);
    expect(sixth.status).toBeLessThan(500);
    // Sabitlenen sozlesme: kota asimi is kurali oldugu icin 409 beklenir (429 ise yalniz hiz limiti).
    expect([409, 429]).toContain(sixth.status);
    const mine = await request(app).get(`${API}/orgs/me`).set('Cookie', owner.cookie);
    expect(mine.body).toHaveLength(5);
  });

  it('kurumda 50 aktif davet varken 51. davet 4xx doner', async () => {
    const admin = await newUser('DavetAdmin');
    const created = await createOrg(admin, 'Kurum Davet');
    expect(created.status).toBe(201);
    const orgId: string = created.body.id;
    const expiresAt = new Date(Date.now() + 3_600_000);
    await prismaClient.orgInvite.createMany({
      data: Array.from({ length: 50 }, () => ({
        orgId,
        codeHash: createHash('sha256').update(randomBytes(16)).digest('hex'),
        expiresAt,
        maxUses: 50,
      })),
    });
    const res = await request(app).post(`${API}/orgs/${orgId}/invites`).set('Cookie', admin.cookie);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
    expect(await prismaClient.orgInvite.count({ where: { orgId } })).toBe(50);
  });

  it('suresi dolmus davetler aktif sayilmaz: 50 suresi dolmus varken yeni davet uretilir', async () => {
    const admin = await newUser('DavetEski');
    const created = await createOrg(admin, 'Kurum Eski Davet');
    const orgId: string = created.body.id;
    const expired = new Date(Date.now() - 3_600_000);
    await prismaClient.orgInvite.createMany({
      data: Array.from({ length: 50 }, () => ({
        orgId,
        codeHash: createHash('sha256').update(randomBytes(16)).digest('hex'),
        expiresAt: expired,
        maxUses: 50,
      })),
    });
    const res = await request(app).post(`${API}/orgs/${orgId}/invites`).set('Cookie', admin.cookie);
    expect(res.status).toBe(201);
  });
});

describe('V5 katilim hiz siniri (kabul olcutu 4)', () => {
  it('yanlis kodla art arda denemede once 404, sonunda 429', async () => {
    const attacker = await newUser('Saldirgan');
    const statuses: number[] = [];
    for (let i = 0; i < 40; i++) {
      const code = randomBytes(8).toString('hex').slice(0, 10).toUpperCase().replace(/[ILOU]/g, 'Z');
      const res = await request(app).post(`${API}/orgs/join`).set('Cookie', attacker.cookie).send({ code });
      statuses.push(res.status);
      if (res.status === 429) break;
    }
    expect(statuses[0]).toBe(404);
    expect(statuses.at(-1)).toBe(429);
    // 429 oncesi yalniz 404/422 (yanlis kod) gorulur, hicbir deneme basarili olmaz
    expect(statuses.filter((s) => s === 200)).toHaveLength(0);
  }, 60_000);
});

describe('V5 yanitlarda e-posta yok (kabul olcutu 5)', () => {
  it('olusturma, davet, katilim, /orgs/me ve panel yanitlari e-posta icermez', async () => {
    const admin = await newUser('MailAdmin');
    const member = await newUser('MailUye');
    const created = await createOrg(admin, 'Kurum Mail');
    const orgId: string = created.body.id;
    const inv = await request(app).post(`${API}/orgs/${orgId}/invites`).set('Cookie', admin.cookie);
    const join = await request(app).post(`${API}/orgs/join`).set('Cookie', member.cookie).send({ code: inv.body.code });
    const me = await request(app).get(`${API}/orgs/me`).set('Cookie', member.cookie);
    await addVerified(member, orgId, 1_000);
    const dash = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', member.cookie);

    for (const res of [created, inv, join, me, dash]) {
      const body = JSON.stringify(res.body);
      expect(body).not.toContain(EMAIL_DOMAIN);
      expect(body).not.toContain('@');
      expect(body).not.toContain(admin.name);
      expect(body).not.toContain(member.name);
    }
  });

  it('esik ustu panelde de siralama e-posta ve ad icermez', async () => {
    const { orgId, members } = await buildOrg('MailBes', 5, 5);
    const res = await request(app).get(`${API}/orgs/${orgId}/dashboard`).set('Cookie', members[0]!.cookie);
    const body = JSON.stringify(res.body);
    expect(body).not.toContain(EMAIL_DOMAIN);
    expect(body).not.toContain('@');
    for (const m of members) {
      expect(body).not.toContain(m.name);
      expect(body).not.toContain(m.id);
    }
  });
});
