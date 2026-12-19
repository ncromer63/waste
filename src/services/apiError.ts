export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Tek tip hata govdesini ({ error: { code, message } }) ApiError'a cevirir. */
export function toApiError(status: number, body: unknown): ApiError {
  const err = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error;
  const code = typeof err?.code === 'string' ? err.code : 'HTTP_' + status;
  const message = typeof err?.message === 'string' ? err.message : 'Beklenmeyen bir hata oluştu.';
  return new ApiError(status, code, message);
}
