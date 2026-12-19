import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { EngineError } from '../engine/index.ts';
import { AppError } from '../shared/errors.ts';

// body-parser / http-errors tarafindan uretilen 4xx istemci hatalarini guvenli daraltir.
function getExposedClientStatus(err: unknown): number | null {
  if (typeof err !== 'object' || err === null) {
    return null;
  }
  if (!('expose' in err) || err.expose !== true) {
    return null;
  }
  const status =
    'status' in err && typeof err.status === 'number'
      ? err.status
      : 'statusCode' in err && typeof err.statusCode === 'number'
        ? err.statusCode
        : null;
  if (status === null || !Number.isInteger(status) || status < 400 || status > 499) {
    return null;
  }
  return status;
}

function getClientErrorPayload(status: number): { code: string; message: string } {
  if (status === 413) {
    return { code: 'PAYLOAD_TOO_LARGE', message: 'Istek govdesi izin verilen boyutu asiyor.' };
  }
  if (status === 415) {
    return { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Desteklenmeyen icerik turu veya karakter kodlamasi.' };
  }
  return { code: 'BAD_REQUEST', message: 'Gecersiz istek.' };
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Uc nokta bulunamadi.' } });
};

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (err instanceof ZodError) {
    const message = err.issues.map((i) => `${i.path.join('.') || 'govde'}: ${i.message}`).join('; ');
    res.status(422).json({ error: { code: 'VALIDATION_ERROR', message } });
    return;
  }
  if (err instanceof EngineError) {
    res.status(422).json({ error: { code: err.code, message: err.message } });
    return;
  }
  const clientStatus = getExposedClientStatus(err);
  if (clientStatus !== null) {
    // Istemci kaynakli bilinen HTTP hatalari (413, 415 vb.) yalniz genel mesajla donulur, loglanmaz.
    res.status(clientStatus).json({ error: getClientErrorPayload(clientStatus) });
    return;
  }
  console.error(err);
  // Uretimde stack trace donulmez.
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Beklenmeyen bir hata olustu.' } });
};
