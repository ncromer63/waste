import { z } from 'zod';
import { cursorQuerySchema } from '../../shared/pagination.ts';

/** contracts/openapi.yaml: WasteType. Motor katsayilari (ts/vs/bmp) bilerek yok. */
export const wasteTypeOutSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  pointFactor: z.number(),
});
export type WasteTypeOut = z.infer<typeof wasteTypeOutSchema>;

/** contracts/openapi.yaml: CollectionPoint. address bos ise alan hic donmez. */
export const collectionPointOutSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string().optional(),
  capacityKg: z.number(),
});
export type CollectionPointOut = z.infer<typeof collectionPointOutSchema>;

/** En az 1 gram (0.001 kg), en fazla 50 kg; gram altina yuvarlanip 0 olmasin. */
const weightKgSchema = z
  .number()
  .finite()
  .min(0.001, 'Agirlik en az 0.001 kg olmalidir.')
  .max(50, 'Agirlik en fazla 50 kg olmalidir.');

/** contracts/openapi.yaml: DepositIn. Bilinmeyen alanlar (userId, status...) yok sayilir. */
export const depositInSchema = z.object({
  wasteTypeId: z.string().min(1),
  collectionPointId: z.string().min(1),
  declaredWeightKg: weightKgSchema,
});
export type DepositIn = z.infer<typeof depositInSchema>;

/** GET /deposits/me?limit= : 1..100, varsayilan 20. */
export const depositListQuerySchema = z.object({
  cursor: cursorQuerySchema,
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const depositStatusSchema = z.enum(['PENDING', 'VERIFIED', 'REJECTED']);
export type DepositStatus = z.infer<typeof depositStatusSchema>;

export const operatorDepositListQuerySchema = z.object({
  status: depositStatusSchema.optional(),
  cursor: cursorQuerySchema,
  limit: z.coerce.number().int().min(1).max(200).default(200),
});

export const verifyInSchema = z.object({
  verifiedWeightKg: weightKgSchema,
  quality: z.enum(['good', 'normal', 'low']),
  weightSource: z.enum(['MANUAL', 'SCALE', 'SIMULATED']),
  // Sozlesmede var; mevcut Deposit semasinda saklanacak notes alani yok.
  notes: z.string().max(300).optional(),
  // Esigin ustundeki teslimlerde zorunlu (uzunluk esigi config/coefficients.json limits).
  // Kisisel veri (ad, telefon, abone no vb.) yazilmaz; hesap silinirken temizlenir.
  reviewNote: z.string().trim().max(300).optional(),
});
export type VerifyIn = z.infer<typeof verifyInSchema>;

export const rejectInSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'Gerekce en az 3 karakter olmalidir.')
    .max(300, 'Gerekce en fazla 300 karakter olmalidir.'),
});
export type RejectIn = z.infer<typeof rejectInSchema>;

/** contracts/openapi.yaml: Deposit. Hesap alanlari dogrulamada doldurulur. */
export const depositOutSchema = z.object({
  id: z.string(),
  wasteType: wasteTypeOutSchema,
  collectionPoint: collectionPointOutSchema,
  declaredWeightKg: z.number(),
  verifiedWeightKg: z.number().nullable(),
  pointedKg: z.number().nullable(),
  capped: z.boolean(),
  quality: z.enum(['good', 'normal', 'low']).nullable(),
  weightSource: z.enum(['MANUAL', 'SCALE', 'SIMULATED']).nullable(),
  status: depositStatusSchema,
  rejectReason: z.string().nullable(),
  points: z.number().int().nullable(),
  co2eAvoidedKg: z.number().nullable(),
  energyKwh: z.number().nullable(),
  coefficientVersion: z.string().nullable(),
  isDemo: z.boolean(),
  createdAt: z.string(),
  verifiedAt: z.string().nullable(),
});
export type DepositOut = z.infer<typeof depositOutSchema>;

/** contracts/openapi.yaml: Limits. GET /me/limits */
const periodUsageSchema = z.object({ usedKg: z.number(), maxKg: z.number() });
export const limitsOutSchema = z.object({
  day: periodUsageSchema.extend({ deposits: z.number().int(), maxDeposits: z.number().int() }),
  week: periodUsageSchema,
  month: periodUsageSchema,
  coefficientVersion: z.string(),
});
export type LimitsOut = z.infer<typeof limitsOutSchema>;
