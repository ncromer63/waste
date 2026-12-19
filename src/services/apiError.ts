export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const GENERIC_MESSAGE = 'Beklenmeyen bir hata oluştu.';
export const UNREACHABLE_MESSAGE = 'Sunucuya ulaşılamıyor. Bağlantıyı kontrol edip tekrar deneyin.';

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
