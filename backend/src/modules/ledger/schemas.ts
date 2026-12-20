import { z } from 'zod';

export const ledgerEventTypeSchema = z.enum(['EARN', 'REDEEM', 'EXPIRE', 'ADJUST']);
export type LedgerEventTypeOut = z.infer<typeof ledgerEventTypeSchema>;

export const transparencyDaysQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(90).default(30),
});

export const receiptsQuerySchema = z.object({
  cursor: z
    .string()
    .regex(/^\d+$/, 'Gecersiz cursor degeri.')
    .refine((v) => {
      const n = Number(v);
      return Number.isSafeInteger(n) && n > 0;
    }, 'Gecersiz cursor degeri.')
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const eraseInSchema = z.object({
  confirm: z.literal('SIL', {
    errorMap: () => ({ message: 'Silme onayi icin confirm alani "SIL" olmalidir.' }),
  }),
});
export type EraseIn = z.infer<typeof eraseInSchema>;

/** contracts/openapi.yaml: TransparencyDay. */
export const transparencyDayOutSchema = z.object({
  date: z.string(),
  suppressed: z.boolean(),
  eventCount: z.number().int().nonnegative().nullable(),
  verifiedKg: z.number().nonnegative().nullable(),
  co2eAvoidedKg: z.number().nullable(),
  energyKwh: z.number().nullable(),
  pointsEarned: z.number().int().nonnegative().nullable(),
  pointsRedeemed: z.number().int().nonnegative().nullable(),
  merkleRoot: z.string().nullable(),
  lastSeq: z.number().int().nullable(),
  lastHash: z.string().nullable(),
  publishedAt: z.string().nullable(),
  includesDemoData: z.boolean(),
  coefficientVersion: z.string(),
});
export type TransparencyDayOut = z.infer<typeof transparencyDayOutSchema>;

/** contracts/openapi.yaml: TransparencySummary. */
export const transparencySummaryOutSchema = z.object({
  suppressed: z.boolean(),
  days: z.number().int().nonnegative(),
  eventCount: z.number().int().nullable(),
  verifiedKg: z.number().nullable(),
  co2eAvoidedKg: z.number().nullable(),
  energyKwh: z.number().nullable(),
  lastSeq: z.number().int().nullable(),
  lastHash: z.string().nullable(),
  includesDemoData: z.boolean(),
  coefficientVersion: z.string(),
});
export type TransparencySummaryOut = z.infer<typeof transparencySummaryOutSchema>;

/** contracts/openapi.yaml: PublicStat. */
export const publicStatOutSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.number(),
  unit: z.string(),
  year: z.number().int(),
  source: z.string(),
  sourceUrl: z.string().url(),
  retrievedAt: z.string(),
  license: z.string(),
});
export type PublicStatOut = z.infer<typeof publicStatOutSchema>;

/** contracts/openapi.yaml: ReceiptSummary. */
export const receiptSummaryOutSchema = z.object({
  eventId: z.string(),
  seq: z.number().int(),
  type: ledgerEventTypeSchema,
  points: z.number().int(),
  createdAt: z.string(),
  day: z.string(),
  closed: z.boolean(),
});
export type ReceiptSummaryOut = z.infer<typeof receiptSummaryOutSchema>;

/** contracts/openapi.yaml: ReceiptPage. */
export const receiptPageOutSchema = z.object({
  items: z.array(receiptSummaryOutSchema),
  nextCursor: z.string().nullable(),
});
export type ReceiptPageOut = z.infer<typeof receiptPageOutSchema>;

const merkleProofStepSchema = z.object({
  position: z.enum(['L', 'R']),
  hash: z.string(),
});

/** contracts/openapi.yaml: Receipt. */
export const receiptOutSchema = z.object({
  eventId: z.string(),
  seq: z.number().int(),
  type: ledgerEventTypeSchema,
  canonical: z.string(),
  commitment: z.string(),
  hash: z.string(),
  prevHash: z.string(),
  day: z.string(),
  merkleRoot: z.string().nullable(),
  proof: z.array(merkleProofStepSchema).nullable(),
});
export type ReceiptOut = z.infer<typeof receiptOutSchema>;
