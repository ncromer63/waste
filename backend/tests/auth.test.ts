import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';

const BASE = '/api/v1';
const SESSION_COOKIE = 'waste_session';
const PASSWORD = 'Test1234!x';

const uniqueEmail = (): string => `t${Date.now()}${Math.random().toString(36).slice(2)}@test.waste`;

function cookiesOf(res: request.Response): string[] {
  const raw = res.headers['set-cookie'] as unknown;
  return Array.isArray(raw) ? (raw as string[]) : raw ? [String(raw)] : [];
}

function sessionCookie(res: request.Response): string {
  const c = cookiesOf(res).find((x) => x.startsWith(`${SESSION_COOKIE}=`));
  expect(c, 'oturum cookie').toBeDefined();
  return (c as string).split(';')[0] ?? '';
}

async function register(app: ReturnType<typeof createApp>, email = uniqueEmail()) {
  const res = await request(app).post(`${BASE}/auth/register`).send({ name: 'Test Kisi', email, password: PASSWORD });
  return { res, email };
}

describe('Auth: kayit', () => {
  const app = createApp();

  it('gecerli kayit -> 201, User, passwordHash yok, rol CITIZEN', async () => {
    const { res, email } = await register(app);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email, name: 'Test Kisi', role: 'CITIZEN' });
    expect(typeof res.body.id).toBe('string');
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(res.body).not.toHaveProperty('password');
  });

  it("istekte role: 'ADMIN' gonderilse bile CITIZEN", async () => {
    const res = await request(app)
      .post(`${BASE}/auth/register`)
      .send({ name: 'Sinsi Kisi', email: uniqueEmail(), password: PASSWORD, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe('CITIZEN');
  });

  it('ayni e-posta ikinci kez -> 409 ve Error semasi', async () => {
    const { email } = await register(app);
    const res = await request(app).post(`${BASE}/auth/register`).send({ name: 'Baska Kisi', email, password: PASSWORD });
    expect(res.status).toBe(409);
    expect(typeof res.body.error.code).toBe('string');
    expect(typeof res.body.error.message).toBe('string');
  });

  it.each([
    ['bos govde', {}],
    ['e-posta yok', { name: 'Test Kisi', password: PASSWORD }],
    ['gecersiz e-posta', { name: 'Test Kisi', email: 'eposta-degil', password: PASSWORD }],
    ['kisa parola (<8)', { name: 'Test Kisi', email: 'k@test.waste', password: 'kisa' }],
    ['kisa ad (<2)', { name: 'A', email: 'k2@test.waste', password: PASSWORD }],
    ['parola yok', { name: 'Test Kisi', email: 'k3@test.waste' }],
  ])('gecersiz govde (%s) -> 422', async (_ad, body) => {
    const res = await request(app).post(`${BASE}/auth/register`).send(body);
    expect(res.status).toBe(422);
    expect(typeof res.body.error.code).toBe('string');
    expect(typeof res.body.error.message).toBe('string');
  });
});

describe('Auth: giris, me, cikis', () => {
  const app = createApp();

  it('dogru bilgi -> 200 + User + HttpOnly SameSite=Lax cookie', async () => {
    const { email } = await register(app);
    const res = await request(app).post(`${BASE}/auth/login`).send({ email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ email, role: 'CITIZEN' });
    expect(res.body).not.toHaveProperty('passwordHash');
    const c = cookiesOf(res).find((x) => x.startsWith(`${SESSION_COOKIE}=`));
    expect(c).toBeDefined();
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/SameSite=Lax/i);
  });

  it('yanlis parola ve olmayan e-posta -> 401, ayni hata kodu', async () => {
    const { email } = await register(app);
    const wrongPw = await request(app).post(`${BASE}/auth/login`).send({ email, password: 'YanlisParola9!' });
    const noUser = await request(app).post(`${BASE}/auth/login`).send({ email: uniqueEmail(), password: PASSWORD });
    expect(wrongPw.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(typeof wrongPw.body.error.code).toBe('string');
    expect(noUser.body.error.code).toBe(wrongPw.body.error.code);
    expect(cookiesOf(wrongPw).find((x) => x.startsWith(`${SESSION_COOKIE}=`))).toBeUndefined();
  });

  it('/auth/me cookie ile 200, cookiesiz 401', async () => {
    const { email } = await register(app);
    const login = await request(app).post(`${BASE}/auth/login`).send({ email, password: PASSWORD });
    const cookie = sessionCookie(login);
    const me = await request(app).get(`${BASE}/auth/me`).set('Cookie', cookie);
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({ email, role: 'CITIZEN' });
    expect(me.body).not.toHaveProperty('passwordHash');

    const anon = await request(app).get(`${BASE}/auth/me`);
    expect(anon.status).toBe(401);
    expect(typeof anon.body.error.code).toBe('string');
  });

  it('cikis -> 204, sonra ayni cookie ile /auth/me 401', async () => {
    const { email } = await register(app);
    const login = await request(app).post(`${BASE}/auth/login`).send({ email, password: PASSWORD });
    const cookie = sessionCookie(login);
    const out = await request(app).post(`${BASE}/auth/logout`).set('Cookie', cookie);
    expect(out.status).toBe(204);
    const me = await request(app).get(`${BASE}/auth/me`).set('Cookie', cookie);
    expect(me.status).toBe(401);
  });

  it('sahte/bozuk cookie ile /auth/me 401', async () => {
    const me = await request(app).get(`${BASE}/auth/me`).set('Cookie', `${SESSION_COOKIE}=bozuk.token.degeri`);
    expect(me.status).toBe(401);
  });
});

describe('Auth: A-06 giris hiz siniri', () => {
  afterEach(() => {
    delete process.env.AUTH_LOGIN_LIMIT;
  });

  it('limiti asan yanlis parola denemesi -> 429 ve Error semasi', async () => {
    process.env.AUTH_LOGIN_LIMIT = '3';
    const app = createApp();
    const { email } = await register(app);
    const statuses: number[] = [];
    let last: request.Response | undefined;
    for (let i = 0; i < 6; i++) {
      last = await request(app).post(`${BASE}/auth/login`).send({ email, password: 'YanlisParola9!' });
      statuses.push(last.status);
    }
    expect(statuses.slice(0, 3)).toEqual([401, 401, 401]);
    expect(statuses).toContain(429);
    expect(statuses[statuses.length - 1]).toBe(429);
    expect(typeof last?.body.error.code).toBe('string');
    expect(typeof last?.body.error.message).toBe('string');
  });
});

describe('Auth: sertlestirme', () => {
  afterEach(() => {
    delete process.env.AUTH_LOGIN_LIMIT;
    delete process.env.AUTH_REGISTER_LIMIT;
  });

  it('basarili girisler limite sayilmaz (limit 2, 3 basarili giris -> 200)', async () => {
    process.env.AUTH_LOGIN_LIMIT = '2';
    const app = createApp();
    const { email } = await register(app);
    for (let i = 0; i < 3; i++) {
      const res = await request(app).post(`${BASE}/auth/login`).send({ email, password: PASSWORD });
      expect(res.status).toBe(200);
    }
  });

  it('kayit limiti: AUTH_REGISTER_LIMIT=2 iken 3. kayit -> 429 RATE_LIMITED', async () => {
    process.env.AUTH_REGISTER_LIMIT = '2';
    const app = createApp();
    expect((await register(app)).res.status).toBe(201);
    expect((await register(app)).res.status).toBe(201);
    const third = await register(app);
    expect(third.res.status).toBe(429);
    expect(third.res.body.error.code).toBe('RATE_LIMITED');
  });

  it('73 baytlik parola ile kayit -> 422', async () => {
    const app = createApp();
    const res = await request(app)
      .post(`${BASE}/auth/register`)
      .send({ name: 'Test Kisi', email: uniqueEmail(), password: 'a'.repeat(73) });
    expect(res.status).toBe(422);
    const ok = await request(app)
      .post(`${BASE}/auth/register`)
      .send({ name: 'Test Kisi', email: uniqueEmail(), password: 'a'.repeat(72) });
    expect(ok.status).toBe(201);
  });

  it('ikinci giriste onceki oturum iptal edilir (eski cookie 401, yeni 200)', async () => {
    const app = createApp();
    const { email } = await register(app);
    const first = await request(app).post(`${BASE}/auth/login`).send({ email, password: PASSWORD });
    const oldCookie = sessionCookie(first);
    const second = await request(app)
      .post(`${BASE}/auth/login`)
      .set('Cookie', oldCookie)
      .send({ email, password: PASSWORD });
    expect(second.status).toBe(200);
    const newCookie = sessionCookie(second);
    expect((await request(app).get(`${BASE}/auth/me`).set('Cookie', oldCookie)).status).toBe(401);
    expect((await request(app).get(`${BASE}/auth/me`).set('Cookie', newCookie)).status).toBe(200);
  });
});
