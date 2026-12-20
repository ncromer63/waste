import type { Response } from 'express';
import { z } from 'zod';

/** Yanit govdesi degismesin diye sonraki sayfa imleci yanit BASLIGINDA doner (contracts/openapi.yaml). */
export const NEXT_CURSOR_HEADER = 'X-Next-Cursor';

export interface KeysetCursor {
  createdAt: Date;
  id: string;
}

export interface KeysetPage<T> {
  items: T[];
  nextCursor: string | null;
}

/** Opak imlec: `<createdAt ms>.<id>` (base64url). Deger istemciden gelir; her zaman dogrulanir. */
export function encodeCursor(row: KeysetCursor): string {
  return Buffer.from(`${row.createdAt.getTime()}.${row.id}`, 'utf8').toString('base64url');
}

function decodeCursor(raw: string): KeysetCursor | null {
  if (!/^[A-Za-z0-9_-]{1,200}$/.test(raw)) return null;
  const text = Buffer.from(raw, 'base64url').toString('utf8');
  const match = /^(\d{1,15})\.([A-Za-z0-9_-]{1,64})$/.exec(text);
  if (!match) return null;
  const createdAt = new Date(Number(match[1]));
  return Number.isFinite(createdAt.getTime()) ? { createdAt, id: match[2] as string } : null;
}

/** Sorgu parametresi: istege bagli `cursor`; bozuksa dogrulama hatasi (422). */
export const cursorQuerySchema = z
  .string()
  .optional()
  .transform((value, ctx): KeysetCursor | undefined => {
    if (value === undefined) return undefined;
    const decoded = decodeCursor(value);
    if (!decoded) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Gecersiz cursor degeri.' });
      return z.NEVER;
    }
    return decoded;
  });

/** createdAt azalan, id azalan siralama icin "imlecten sonra" kosulu. */
export function keysetAfter(cursor: KeysetCursor | undefined):
  | { OR: [{ createdAt: { lt: Date } }, { createdAt: Date; id: { lt: string } }] }
  | Record<string, never> {
  if (!cursor) return {};
  return { OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } }] };
}

/** `limit + 1` satir okunmus olmali: fazlalik "sonraki sayfa var" demektir. */
export function toKeysetPage<T extends KeysetCursor>(rows: T[], limit: number): { rows: T[]; nextCursor: string | null } {
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];
  return { rows: page, nextCursor: hasMore && last ? encodeCursor(last) : null };
}

export function setNextCursorHeader(res: Response, nextCursor: string | null): void {
  if (nextCursor) res.set(NEXT_CURSOR_HEADER, nextCursor);
}
