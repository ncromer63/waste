import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';

const BASE = '/api/v1';
const PASSWORD = 'Test1234!x'; // gitleaks:allow (sentetik test parolasi)
const WRONG = 'Yanlis9999!z'; // gitleaks:allow (sentetik test parolasi)

type App = ReturnType<typeof createApp>;

const uniqueEmail = (): string => `l${Date.now()}${Math.random().toString(36).slice(2)}@test.waste`;

async function register(app: App, email: string, ip = '10.9.9.9') {
  return request(app)
    .post(`${BASE}/auth/register`)
    .set('X-Forwarded-For', ip)
    .send({ name: 'Test Kisi', email, password: PASSWORD });
}

async function login(app: App, email: string, password: string, ip = '10.0.0.1') {
  return request(app).post(`${BASE}/auth/login`).set('X-Forwarded-For', ip).send({ email, password });
}

describe('Auth: giris hiz siniri', () => {
  it('IP+e-posta basina limit: 3 yanlis sonrasi 4. istek 429; baska e-posta etkilenmez', async () => {
    const app = createApp({ authLoginLimit: 3, authLoginIpLimit: 100 });
    const a = uniqueEmail();
    const b = uniqueEmail();
    await register(app, a);
    await register(app, b);

    for (let i = 0; i < 3; i++) {
      expect((await login(app, a, WRONG)).status).toBe(401);
    }
    const blocked = await login(app, a, WRONG);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');

    const other = await login(app, b, WRONG);
    expect(other.status).toBe(401);
  });

  it('e-posta normalize edilir: bosluk ve buyuk harf ayni sayaci paylasir', async () => {
    const app = createApp({ authLoginLimit: 3, authLoginIpLimit: 100 });
    const variants = ['  A@X.COM ', 'a@x.com', 'A@x.com'];
    for (const v of variants) {
      expect((await login(app, v, WRONG)).status).not.toBe(429);
    }
    const res = await login(app, 'a@x.com', WRONG);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });

  it('uydurulmus X-Forwarded-For yeni sayac acmaz (trust proxy kapali)', async () => {
    const app = createApp({ authLoginLimit: 3, authLoginIpLimit: 100 });
    const email = uniqueEmail();
    await register(app, email);

    for (let i = 0; i < 3; i++) await login(app, email, WRONG, '10.0.0.1');
    expect((await login(app, email, WRONG, '10.0.0.1')).status).toBe(429);

    // Baslik degistirmek limiti atlatmamali.
    expect((await login(app, email, WRONG, '10.0.0.2')).status).toBe(429);
  });

  it('254 karakterden uzun e-posta ayri sayac acmaz, IP sayacina duser', async () => {
    const app = createApp({ authLoginLimit: 2, authLoginIpLimit: 100 });
    for (let i = 0; i < 2; i++) {
      expect((await login(app, `${'x'.repeat(300 + i)}@x.waste`, WRONG)).status).not.toBe(429);
    }
    expect((await login(app, `${'y'.repeat(400)}@x.waste`, WRONG)).status).toBe(429);
  });

  it('IP ust limiti: ayni IP den 5 farkli e-posta sonrasi 6. istek 429', async () => {
    const app = createApp({ authLoginLimit: 100, authLoginIpLimit: 5 });
    for (let i = 0; i < 5; i++) {
      expect((await login(app, uniqueEmail(), WRONG)).status).toBe(401);
    }
    const res = await login(app, uniqueEmail(), WRONG);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });

  it('basarili giris limite sayilmaz', async () => {
    const app = createApp({ authLoginLimit: 2, authLoginIpLimit: 100 });
    const email = uniqueEmail();
    await register(app, email);
    for (let i = 0; i < 5; i++) {
      expect((await login(app, email, PASSWORD)).status).toBe(200);
    }
  });
});

describe('Auth: kayit hiz siniri', () => {
  it('authRegisterLimit=2 -> 3. kayit 429', async () => {
    const app = createApp({ authRegisterLimit: 2 });
    expect((await register(app, uniqueEmail())).status).toBe(201);
    expect((await register(app, uniqueEmail())).status).toBe(201);
    const res = await register(app, uniqueEmail());
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
