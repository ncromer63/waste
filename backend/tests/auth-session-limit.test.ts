import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { hashToken, SESSION_COOKIE } from '../src/middleware/auth.ts';
import { AUTH_LOGIN_ACCOUNT_LIMIT } from '../src/modules/auth/routes.ts';
import { MAX_SESSIONS_PER_USER } from '../src/modules/auth/repository.ts';
import { prisma } from '../src/shared/db.ts';

const BASE = '/api/v1/auth';
const PASSWORD = 'Test1234!x'; // gitleaks:allow (sentetik test parolasi)
type App = ReturnType<typeof createApp>;

// auth-limit.test.ts gibi ortak Vitest gecici SQLite veritabanini kullanir.
async function register(app: App) {
  const email = `s${Date.now()}${Math.random().toString(36).slice(2)}@test.waste`;
  const res = await request(app)
    .post(`${BASE}/register`)
    .send({ name: 'Test Kisi', email, password: PASSWORD });
  expect(res.status).toBe(201);
  return { email, userId: res.body.id as string };
}

function login(app: App, email: string) {
  return request(app).post(`${BASE}/login`).send({ email, password: PASSWORD });
}

function sessionCookie(res: request.Response): string {
  const raw: unknown = res.headers['set-cookie'];
  const cookies = Array.isArray(raw) ? (raw as string[]) : raw ? [String(raw)] : [];
  const cookie = cookies.find((value) => value.startsWith(`${SESSION_COOKIE}=`));
  expect(cookie).toBeDefined();
  return cookie!.split(';')[0]!;
}

describe('Auth: hesap ve aktif oturum sinirlari', () => {
  it('3 basarili giris sonrasi 429; normalize hesap ayni, farkli hesap etkilenmez', async () => {
    expect(AUTH_LOGIN_ACCOUNT_LIMIT).toBe(30);
    const app = createApp({ authLoginAccountLimit: 3 });
    const a = await register(app);
    const b = await register(app);
    for (const email of [a.email, a.email.toUpperCase(), a.email]) {
      expect((await login(app, email)).status).toBe(200);
    }
    const blocked = await login(app, `  ${a.email.toUpperCase()}  `);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(await prisma.session.count({ where: { userId: a.userId } })).toBe(3);
    expect((await login(app, b.email)).status).toBe(200);
  });

  it('hesap limiti yalniz basarili girisleri sayar: yanlis denemeler hesabi kilitlemez', async () => {
    const app = createApp({ authLoginAccountLimit: 3 });
    const victim = await register(app);
    for (let i = 0; i < 5; i++) {
      const res = await request(app).post(`${BASE}/login`).send({ email: victim.email, password: 'yanlis-parola-1' });
      expect(res.status).toBe(401);
    }
    // Limiter etkin: yanlislar sayilmadi, 3 basarili giris sonrasi 4. giris 429.
    for (let i = 0; i < 3; i++) expect((await login(app, victim.email)).status).toBe(200);
    expect((await login(app, victim.email)).status).toBe(429);
  }, 30_000);

  it('12 giris sonrasi 10 oturum kalir; en eski iki cookie 401, kalanlar 200', async () => {
    expect(MAX_SESSIONS_PER_USER).toBe(10);
    const app = createApp();
    const user = await register(app);
    const other = await register(app);
    const otherCookie = sessionCookie(await login(app, other.email));
    const cookies: string[] = [];
    for (let i = 0; i < 12; i++) {
      const res = await login(app, user.email);
      expect(res.status).toBe(200);
      cookies.push(sessionCookie(res));
    }
    expect(await prisma.session.count({ where: { userId: user.userId } })).toBe(10);
    for (const [index, cookie] of cookies.entries()) {
      const me = await request(app).get(`${BASE}/me`).set('Cookie', cookie);
      expect(me.status).toBe(index < 2 ? 401 : 200);
    }
    expect((await request(app).get(`${BASE}/me`).set('Cookie', otherCookie)).status).toBe(200);
  }, 30_000);

  it('suresi gecmis oturum yeni giriste silinir, yeni oturum gecerlidir', async () => {
    const app = createApp();
    const user = await register(app);
    const first = await login(app, user.email);
    expect(first.status).toBe(200);
    const oldCookie = sessionCookie(first);
    const tokenHash = hashToken(oldCookie.slice(`${SESSION_COOKIE}=`.length));
    await prisma.session.update({
      where: { tokenHash },
      data: { expiresAt: new Date(Date.now() - 1_000) },
    });
    const next = await login(app, user.email);
    expect(next.status).toBe(200);
    expect(await prisma.session.findUnique({ where: { tokenHash } })).toBeNull();
    expect(await prisma.session.count({ where: { userId: user.userId } })).toBe(1);
    expect((await request(app).get(`${BASE}/me`).set('Cookie', oldCookie)).status).toBe(401);
    expect((await request(app).get(`${BASE}/me`).set('Cookie', sessionCookie(next))).status).toBe(200);
  });
});
