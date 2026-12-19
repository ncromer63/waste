import { z } from 'zod';

export const pointTransactionTypeSchema = z.enum(['EARN', 'REVERSAL']);
export type PointTransactionType = z.infer<typeof pointTransactionTypeSchema>;

/** contracts/openapi.yaml: PointTransaction. */
export const pointTransactionOutSchema = z.object({
  id: z.string(),
  depositId: z.string(),
  amount: z.number().int(),
  type: pointTransactionTypeSchema,
  createdAt: z.string(),
});
export type PointTransactionOut = z.infer<typeof pointTransactionOutSchema>;

/** contracts/openapi.yaml: Methodology. */
export const methodologyOutSchema = z.object({
  coefficientVersion: z.string(),
  climateSource: z.string(),
  note: z.string(),
});
export type MethodologyOut = z.infer<typeof methodologyOutSchema>;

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
