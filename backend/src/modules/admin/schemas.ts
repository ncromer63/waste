import { z } from 'zod';
import { methodologyOutSchema } from '../../shared/methodology.ts';

/** contracts/openapi.yaml: AdminDashboard.byWasteType ogesi. */
export const adminWasteTypeBreakdownSchema = z.object({
  code: z.string(),
  name: z.string(),
  verifiedKg: z.number(),
});
export type AdminWasteTypeBreakdown = z.infer<typeof adminWasteTypeBreakdownSchema>;

/** contracts/openapi.yaml: AdminDashboard. */
export const adminDashboardOutSchema = z.object({
  verifiedKg: z.number(),
  co2eAvoidedKg: z.number(),
  energyKwh: z.number(),
  userCount: z.number().int().nonnegative(),
  pendingCount: z.number().int().nonnegative(),
  byWasteType: z.array(adminWasteTypeBreakdownSchema),
  includesDemoData: z.boolean(),
  methodology: methodologyOutSchema,
});
export type AdminDashboardOut = z.infer<typeof adminDashboardOutSchema>;
