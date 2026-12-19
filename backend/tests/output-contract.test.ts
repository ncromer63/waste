import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z, ZodError } from 'zod';
import { errorHandler } from '../src/middleware/error.ts';
import { OutputContractError, parseOutput } from '../src/shared/output.ts';

// N-12: cikis semasi ihlali sunucu hatasidir; istemci 422 degil 500 gorur.
const schema = z.object({ score: z.number().int().max(100), secretish: z.string() }).strict();

describe('parseOutput', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('gecerli deger: ayni veriyi doner', () => {
    expect(parseOutput(schema, { score: 5, secretish: 'x' })).toEqual({ score: 5, secretish: 'x' });
  });

  it('gecersiz deger: ZodError degil OutputContractError; mesajda yalniz alan yolu var', () => {
    let thrown: unknown;
    try {
      parseOutput(schema, { score: 150, secretish: 'gizli-deger-123' });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(OutputContractError);
    expect(thrown).not.toBeInstanceOf(ZodError);
    expect((thrown as Error).message).toContain('score');
    expect((thrown as Error).message).not.toContain('150');
    expect((thrown as Error).message).not.toContain('gizli-deger-123');
  });

  it('hata isleyicide 500 INTERNAL_ERROR (422 VALIDATION_ERROR degil), deger loga gitmez', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = express();
    app.get('/x', () => {
      parseOutput(schema, { score: 150, secretish: 'gizli-deger-123' });
    });
    app.use(errorHandler);

    const res = await request(app).get('/x');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: expect.any(String) } });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const logged = errorSpy.mock.calls
      .flat()
      .map((arg) => (arg instanceof Error ? `${arg.message} ${arg.stack ?? ''}` : String(arg)))
      .join(' ');
    expect(logged).toContain('output contract violated');
    expect(logged).not.toContain('gizli-deger-123');
  });
});
