import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';

const BASE = '/api/v1';
const SESSION_COOKIE = 'waste_session';
const PASSWORD = 'Test1234!x';
const verifyBody = { verifiedWeightKg: 1.5, quality: 'good', weightSource: 'MANUAL' };

describe('Roller (A-02)', () => {
  const app = createApp();

  async function citizenCookie(): Promise<string> {
    const email = `t${Date.now()}${Math.random().toString(36).slice(2)}@test.waste`;
    await request(app).post(`${BASE}/auth/register`).send({ name: 'Test Vatandas', email, password: PASSWORD });
    const login = await request(app).post(`${BASE}/auth/login`).send({ email, password: PASSWORD });
    const raw = login.headers['set-cookie'] as unknown;
    const list = Array.isArray(raw) ? (raw as string[]) : raw ? [String(raw)] : [];
    const c = list.find((x) => x.startsWith(`${SESSION_COOKIE}=`));
    expect(c, 'vatandas girisi cookie vermeli').toBeDefined();
    return (c as string).split(';')[0] ?? '';
  }

  it('vatandas cookiesi ile verify -> 403 ve Error semasi', async () => {
    const cookie = await citizenCookie();
    const res = await request(app)
      .post(`${BASE}/operator/deposits/herhangi-id/verify`)
      .set('Cookie', cookie)
      .send(verifyBody);
    expect(res.status).toBe(403);
    expect(typeof res.body.error.code).toBe('string');
    expect(typeof res.body.error.message).toBe('string');
  });

  it('oturumsuz verify -> 401', async () => {
    const res = await request(app).post(`${BASE}/operator/deposits/herhangi-id/verify`).send(verifyBody);
    expect(res.status).toBe(401);
    expect(typeof res.body.error.code).toBe('string');
  });
});
