/** Tek tip API hatasi: { error: { code, message } } */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'AppError';
  }
}

export const Errors = {
  unauthorized: () => new AppError(401, 'UNAUTHORIZED', 'Oturum acmaniz gerekiyor.'),
  forbidden: () => new AppError(403, 'FORBIDDEN', 'Bu islem icin yetkiniz yok.'),
  notFound: (what = 'Kayit') => new AppError(404, 'NOT_FOUND', `${what} bulunamadi.`),
  alreadyVerified: () =>
    new AppError(409, 'DEPOSIT_ALREADY_VERIFIED', 'Bu atik teslimi daha once dogrulanmistir.'),
  alreadyRejected: () =>
    new AppError(409, 'DEPOSIT_ALREADY_REJECTED', 'Bu atik teslimi daha once reddedilmistir.'),
} as const;
