import type { CookieOptions, Request, RequestHandler, Response } from 'express';
import { TtlCache } from '../../shared/ttl-cache.ts';
import { SESSION_COOKIE } from '../../middleware/auth.ts';
import {
  eraseInSchema,
  receiptsQuerySchema,
  transparencyDaysQuerySchema,
} from './schemas.ts';
import {
  eraseMyAccount,
  getMyReceipt,
  getTransparencyDay,
  getLedgerGeneration,
  getTransparencySummary,
  listMyReceipts,
  listPublicStats,
  listTransparencyDays,
} from './service.ts';

export const SUMMARY_TTL_MS = 30_000;
export const STATS_TTL_MS = 10 * 60_000;

export interface LedgerControllerOptions {
  statsPath?: string;
  /** false: istek yolu muhurleme yapmaz (sunucu arka plan muhurleyiciyle calisir). */
  sealOnRequest?: boolean;
}

interface CachedEndpoint {
  /** Onbellek isabeti varsa yaniti verir (rate limit sayacina girmeden); yoksa siradakine gecer. */
  hit: RequestHandler;
  /** Hesaplar, onbellege yazar ve yanitlar. */
  handler: RequestHandler;
}

function sendPublic(res: Response, body: unknown, ttlMs: number): void {
  res.set('Cache-Control', `public, max-age=${Math.floor(ttlMs / 1000)}`);
  res.json(body);
}

/**
 * Girissiz ve herkes icin ayni yanitlar: surec ici TTL onbellek. Anahtar bos donerse (gecersiz
 * sorgu) onbellek atlanir ve hata normal yoldan uretilir.
 */
function cachedEndpoint<V>(
  now: () => Date,
  ttlMs: number,
  generation: () => number,
  keyOf: (req: Request) => string | null,
  compute: (req: Request) => Promise<V> | V,
): CachedEndpoint {
  const cache = new TtlCache<V>(ttlMs, generation);
  const hit: RequestHandler = (req, res, next) => {
    const key = keyOf(req);
    const cached = key === null ? undefined : cache.get(key, now().getTime());
    if (cached === undefined) return next();
    sendPublic(res, cached, ttlMs);
  };
  const handler: RequestHandler = async (req, res) => {
    const startedAt = generation(); // hesap sirasinda gelen olay sonucu bayat sayilsin diye once okunur
    const value = await compute(req);
    const key = keyOf(req);
    if (key !== null) cache.set(key, value, now().getTime(), startedAt);
    sendPublic(res, value, ttlMs);
  };
  return { hit, handler };
}

function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  };
}

function daysKey(req: Request): string | null {
  const parsed = transparencyDaysQuerySchema.safeParse(req.query);
  return parsed.success ? `days:${parsed.data.limit}` : null;
}

export function createLedgerControllers(now: () => Date, options: LedgerControllerOptions = {}) {
  const sealOnRequest = options.sealOnRequest ?? true;

  const days = cachedEndpoint(now, SUMMARY_TTL_MS, getLedgerGeneration, daysKey, (req) => {
    const { limit } = transparencyDaysQuerySchema.parse(req.query);
    return listTransparencyDays(limit, now(), { sealOnRequest });
  });
  const summary = cachedEndpoint(
    now,
    SUMMARY_TTL_MS,
    getLedgerGeneration,
    () => 'summary',
    () => getTransparencySummary(now(), { sealOnRequest }),
  );
  const stats = cachedEndpoint(
    now,
    STATS_TTL_MS,
    () => 0,
    () => 'stats',
    () => listPublicStats(options.statsPath),
  );

  const getTransparencyDayByDate: RequestHandler = async (req, res) => {
    res.json(await getTransparencyDay(String(req.params.date), now(), { sealOnRequest }));
  };

  const getMyReceipts: RequestHandler = async (req, res) => {
    const { cursor, limit } = receiptsQuerySchema.parse(req.query);
    res.json(await listMyReceipts(req.user!, cursor, limit));
  };

  const getMyReceiptById: RequestHandler = async (req, res) => {
    res.json(await getMyReceipt(req.user!, String(req.params.eventId)));
  };

  const postMeErase: RequestHandler = async (req, res) => {
    eraseInSchema.parse(req.body);
    await eraseMyAccount(req.user!, now());
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
    res.status(204).end();
  };

  return {
    days,
    summary,
    stats,
    getTransparencyDayByDate,
    getMyReceipts,
    getMyReceiptById,
    postMeErase,
  };
}
