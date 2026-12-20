import { z } from 'zod';

export const redeemVoucherInSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Kupon kodu bos olamaz.')
    .max(32, 'Kupon kodu en fazla 32 karakter olmalidir.')
    .transform((v) => v.toUpperCase()),
  // Yalniz UTILITY_BILL kuponlarinda zorunlu (serviste denetlenir); duz metin saklanmaz.
  subscriberRef: z
    .string()
    .trim()
    .regex(/^\d{6,20}$/, 'Abone numarasi 6-20 haneli rakam olmalidir.')
    .optional(),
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
