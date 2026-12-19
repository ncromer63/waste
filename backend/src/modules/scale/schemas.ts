import { z } from 'zod';

export const scaleReadingInSchema = z
  .object({
    pointId: z.string().min(1).max(64),
    weightKg: z.number().finite().positive().max(50),
    eventId: z.string().min(1).max(100),
  })
  .strict();
export type ScaleReadingIn = z.infer<typeof scaleReadingInSchema>;

export const scaleLatestQuerySchema = z.object({
  pointId: z.string().min(1),
});

export const scaleLatestOutSchema = z.object({
  weightKg: z.number().finite(),
  receivedAt: z.string().datetime(),
});
export type ScaleLatestOut = z.infer<typeof scaleLatestOutSchema>;

export const scaleReadingOutSchema = scaleLatestOutSchema.extend({
  id: z.string(),
  pointId: z.string(),
  eventId: z.string(),
});
export type ScaleReadingOut = z.infer<typeof scaleReadingOutSchema>;
