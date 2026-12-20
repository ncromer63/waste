import { z } from 'zod';
import { methodologyOutSchema } from '../../shared/methodology.ts';

export { methodologyOutSchema, type MethodologyOut } from '../../shared/methodology.ts';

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
