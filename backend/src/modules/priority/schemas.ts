import { z } from 'zod';

/** ADR-0009: PriorityLevel (hesaplanamayan nokta UNKNOWN olur). */
export const priorityLevelSchema = z.enum(['HIGH', 'MEDIUM', 'LOW', 'UNKNOWN']);

/** ADR-0009: PriorityLevelReason. */
export const priorityLevelReasonSchema = z.enum(['SCORE', 'FULL', 'WAIT_CAP']);

/** ADR-0009: CollectionPriority.components (0-100, 1 ondalik). */
export const priorityComponentsSchema = z.object({
  fill: z.number().min(0).max(100),
  wait: z.number().min(0).max(100),
  energy: z.number().min(0).max(100),
});

/** ADR-0009: CollectionPriority.error (yalniz UNKNOWN satirinda dolu). */
export const priorityErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
});

/** ADR-0009: CollectionPriority yanit ogesi. */
export const collectionPriorityOutSchema = z.object({
  pointId: z.string(),
  name: z.string(),
  score: z.number().int().min(0).max(100).nullable(),
  level: priorityLevelSchema,
  levelReason: priorityLevelReasonSchema.nullable(),
  pendingCount: z.number().int().nonnegative(),
  pendingDeclaredKg: z.number().nonnegative(),
  oldestPendingAt: z.string().datetime().nullable(),
  components: priorityComponentsSchema.nullable(),
  includesDemoData: z.boolean(),
  coefficientVersion: z.string(),
  basis: z.literal('DECLARED_PENDING'),
  error: priorityErrorSchema.nullable(),
});
export type CollectionPriorityOut = z.infer<typeof collectionPriorityOutSchema>;
