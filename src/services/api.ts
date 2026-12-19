// API istemcisi: contracts/openapi.yaml ile uyumlu. Tum istekler /api/v1 altinda, cookie ile.

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const BASE = '/api/v1';
const GENERIC_MESSAGE = 'Beklenmeyen bir hata oluştu.';
const UNREACHABLE_MESSAGE = 'Sunucuya ulaşılamıyor. Bağlantıyı kontrol edip tekrar deneyin.';

/** Tek tip hata govdesini ({ error: { code, message } }) ApiError'a cevirir. */
export function toApiError(status: number, body: unknown): ApiError {
  const err = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error;
  const code = typeof err?.code === 'string' ? err.code : 'HTTP_' + status;
  // Backend kapaliyken Vite proxy govdesiz 5xx doner.
  const fallback = status >= 500 ? UNREACHABLE_MESSAGE : GENERIC_MESSAGE;
  const message = typeof err?.message === 'string' ? err.message : fallback;
  return new ApiError(status, code, message);
}

/** Kullaniciya gosterilecek metin; teknik hata ayrintisi sizdirmaz. */
export const errorMessage = (e: unknown): string => (e instanceof ApiError ? e.message : GENERIC_MESSAGE);

let onUnauthorized: () => void = () => {};

/** Oturum dustugunde (401) cagrilir; AuthProvider kaydeder. */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', UNREACHABLE_MESSAGE);
  }
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (res.status === 401) onUnauthorized();
  if (!res.ok) throw toApiError(res.status, data);
  if (data === null) throw new ApiError(res.status, 'INVALID_RESPONSE', GENERIC_MESSAGE);
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
};
