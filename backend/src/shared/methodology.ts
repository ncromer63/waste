import { z } from 'zod';
import { loadCoefficients } from '../config/coefficients.ts';

/** contracts/openapi.yaml: Methodology. */
export const methodologyOutSchema = z.object({
  coefficientVersion: z.string(),
  climateSource: z.string(),
  note: z.string(),
});
export type MethodologyOut = z.infer<typeof methodologyOutSchema>;

let cachedMethodology: MethodologyOut | null = null;

/** Katsayi dosyasindan metodoloji bilgisini tek seferde okuyup onbellekler. */
export function getMethodology(): MethodologyOut {
  if (!cachedMethodology) {
    const coefficients = loadCoefficients();
    cachedMethodology = methodologyOutSchema.parse({
      coefficientVersion: coefficients.version,
      climateSource: coefficients.climate.source,
      note: coefficients.climate.note,
    });
  }
  return { ...cachedMethodology };
}
