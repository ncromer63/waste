import { z } from 'zod';

export const redeemVoucherInSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Kupon kodu bos olamaz.')
    .max(32, 'Kupon kodu en fazla 32 karakter olmalidir.')
    .transform((v) => v.toUpperCase()),
});
export type RedeemVoucherIn = z.infer<typeof redeemVoucherInSchema>;

/** contracts/openapi.yaml: PartnerVoucher. Kisisel veri yok; UTILITY_BILL icin yalniz maske. */
export const partnerVoucherOutSchema = z.object({
  code: z.string(),
  type: z.enum(['GIFT_CARD', 'UTILITY_BILL', 'DISCOUNT_CODE']),
  faceValueTry: z.number().int().positive(),
  subscriberMask: z.string().optional(),
  usedAt: z.string(),
});
export type PartnerVoucherOut = z.infer<typeof partnerVoucherOutSchema>;
