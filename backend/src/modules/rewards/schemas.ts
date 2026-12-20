import { z } from 'zod';
import { cursorQuerySchema } from '../../shared/pagination.ts';
import { methodologyOutSchema } from '../../shared/methodology.ts';

export { methodologyOutSchema, type MethodologyOut } from '../../shared/methodology.ts';

export const pointTransactionTypeSchema = z.enum(['EARN', 'REVERSAL', 'SPEND']);
export type PointTransactionType = z.infer<typeof pointTransactionTypeSchema>;

/** contracts/openapi.yaml: PointTransaction. */
export const pointTransactionOutSchema = z.object({
  id: z.string(),
  depositId: z.string().nullable(),
  amount: z.number().int(),
  type: pointTransactionTypeSchema,
  createdAt: z.string(),
});
export type PointTransactionOut = z.infer<typeof pointTransactionOutSchema>;

/** contracts/openapi.yaml: CitizenSummary. */
export const citizenSummaryOutSchema = z.object({
  pointsBalance: z.number().int(),
  verifiedKg: z.number(),
  co2eAvoidedKg: z.number(),
  energyKwh: z.number(),
  pendingCount: z.number().int().nonnegative(),
  methodology: methodologyOutSchema,
});
export type CitizenSummaryOut = z.infer<typeof citizenSummaryOutSchema>;

/** contracts/openapi.yaml: Loyalty. */
export const loyaltyOutSchema = z.object({
  balance: z.number().int().nonnegative(),
  level: z.enum(['FIDAN', 'FILIZ', 'AGAC', 'ORMAN']),
  nextLevel: z.enum(['FILIZ', 'AGAC', 'ORMAN']).nullable(),
  nextLevelKg: z.number().nullable(),
  verifiedKg: z.number(),
  expiringPoints: z.number().int().nonnegative(),
  expiringAt: z.string().nullable(),
  coefficientVersion: z.string(),
});
export type LoyaltyOut = z.infer<typeof loyaltyOutSchema>;

export const rewardTypeSchema = z.enum(['DISCOUNT_CODE', 'GIFT_CARD', 'UTILITY_BILL']);
export type RewardType = z.infer<typeof rewardTypeSchema>;

/** contracts/openapi.yaml: RewardOffer. */
export const rewardOfferOutSchema = z.object({
  id: z.string(),
  partnerName: z.string(),
  title: z.string(),
  description: z.string(),
  type: rewardTypeSchema,
  pointCost: z.number().int().min(1),
  stock: z.number().int().nonnegative(),
  validUntil: z.string(),
  enabled: z.boolean(),
  disabledReason: z.string().nullable(),
  faceValueTry: z.number().int().positive().nullable(),
});
export type RewardOfferOut = z.infer<typeof rewardOfferOutSchema>;

export const redeemInSchema = z.object({
  idempotencyKey: z
    .string()
    .trim()
    .min(8, 'Islem anahtari en az 8 karakter olmalidir.')
    .max(64, 'Islem anahtari en fazla 64 karakter olmalidir.'),
  // Yalniz UTILITY_BILL tekliflerinde zorunlu (serviste denetlenir); duz metin saklanmaz.
  subscriberRef: z
    .string()
    .trim()
    .regex(/^\d{6,20}$/, 'Abone numarasi 6-20 haneli rakam olmalidir.')
    .optional(),
});
export type RedeemIn = z.infer<typeof redeemInSchema>;

/** contracts/openapi.yaml: Redemption.voucher (partner kuponu). */
export const voucherOutSchema = z.object({
  code: z.string(),
  faceValueTry: z.number().int().positive(),
  expiresAt: z.string(),
  subscriberMask: z.string().optional(),
});
export type VoucherOut = z.infer<typeof voucherOutSchema>;

/** contracts/openapi.yaml: Redemption. */
export const redemptionOutSchema = z.object({
  id: z.string(),
  offer: rewardOfferOutSchema,
  pointCost: z.number().int(),
  code: z.string(),
  createdAt: z.string(),
  eventId: z.string(),
  voucher: voucherOutSchema.optional(),
});
export type RedemptionOut = z.infer<typeof redemptionOutSchema>;

/** GET /rewards/transactions ve /rewards/redemptions: istege bagli cursor + limit (varsayilan 200). */
export const listPageQuerySchema = z.object({
  cursor: cursorQuerySchema,
  limit: z.coerce.number().int().min(1).max(200).default(200),
});
