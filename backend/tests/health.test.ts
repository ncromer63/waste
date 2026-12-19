import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';

describe('API iskeleti', () => {
  const app = createApp();

  it('GET /api/v1/health -> 200 ok', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('bilinmeyen uc -> tek tip 404 hatasi', async () => {
    const res = await request(app).get('/api/v1/yok');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
