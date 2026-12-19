import { z } from 'zod';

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
