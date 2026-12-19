import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.ts';
import { errorHandler } from '../src/middleware/error.ts';

const LOGIN_PATH = '/api/v1/auth/login';

// body-parser ve http-errors 4xx hatalarinin 500 yerine genel istemci hatasi dondugunu dogrular.
describe('Hata isleyici: istemci HTTP hatalari', () => {
  const app = createApp();

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('150 KB gecerli JSON govdesi -> 413 PAYLOAD_TOO_LARGE ve console.error cagrilmaz', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const largeBody = JSON.stringify({
      email: 'test@test.waste',
      password: 'a'.repeat(150 * 1024),
    });

    const res = await request(app)
      .post(LOGIN_PATH)
      .set('Content-Type', 'application/json')
      .send(largeBody);

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    expect(typeof res.body.error.message).toBe('string');
    expect(res.body.error.message.length).toBeGreaterThan(0);
    expect(res.body.error.message).not.toContain('aaaa');
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('desteklenmeyen charset (latin1) -> 415 UNSUPPORTED_MEDIA_TYPE ve console.error cagrilmaz', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app)
      .post(LOGIN_PATH)
      .set('Content-Type', 'application/json; charset=latin1')
      .send('{"email":"test@test.waste","password":"Test1234!x"}');

    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(typeof res.body.error.message).toBe('string');
    expect(res.body.error.message.length).toBeGreaterThan(0);
    expect(res.body.error.message.toLowerCase()).not.toContain('latin1');
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('bozuk JSON -> hala 400 VALIDATION_ERROR ve console.error cagrilmaz', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app)
      .post(LOGIN_PATH)
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(typeof res.body.error.message).toBe('string');
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('expose=true diger 4xx (statusCode) -> BAD_REQUEST doner, hata mesajini yansitmaz ve loglamaz', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const miniApp = express();
    miniApp.get('/client-err', (_req, _res, next) => {
      next(Object.assign(new Error('gizli ic detay'), { statusCode: 406, expose: true }));
    });
    miniApp.use(errorHandler);

    const res = await request(miniApp).get('/client-err');

    expect(res.status).toBe(406);
    expect(res.body.error.code).toBe('BAD_REQUEST');
    expect(typeof res.body.error.message).toBe('string');
    expect(res.body.error.message).not.toContain('gizli ic detay');
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('expose=false 4xx hatasi -> 500 INTERNAL_ERROR doner ve console.error ile loglanir', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const miniApp = express();
    miniApp.get('/unexposed-err', (_req, _res, next) => {
      next(Object.assign(new Error('gizli hata'), { status: 400, expose: false }));
    });
    miniApp.use(errorHandler);

    const res = await request(miniApp).get('/unexposed-err');

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});
