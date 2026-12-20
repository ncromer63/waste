import type { CookieOptions, RequestHandler } from 'express';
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
  getTransparencySummary,
  listMyReceipts,
  listPublicStats,
  listTransparencyDays,
} from './service.ts';

function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  };
}

export function createLedgerControllers(now: () => Date, statsPath?: string) {
  const getTransparencyDays: RequestHandler = async (req, res) => {
    const { limit } = transparencyDaysQuerySchema.parse(req.query);
    res.json(await listTransparencyDays(limit, now()));
  };

  const getTransparencyDayByDate: RequestHandler = async (req, res) => {
    res.json(await getTransparencyDay(String(req.params.date), now()));
  };

  const getTransparencySummaryHandler: RequestHandler = async (_req, res) => {
    res.json(await getTransparencySummary(now()));
  };

  const getTransparencyStats: RequestHandler = (_req, res) => {
    res.json(listPublicStats(statsPath));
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
    getTransparencyDays,
    getTransparencyDayByDate,
    getTransparencySummaryHandler,
    getTransparencyStats,
    getMyReceipts,
    getMyReceiptById,
    postMeErase,
  };
}
