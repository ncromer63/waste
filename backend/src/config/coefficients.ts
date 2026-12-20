import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { Coefficients } from '../engine/index.ts';

const positive = z.number().finite().positive();
const nonNegative = z.number().finite().min(0);

const CollectionPrioritySchema = z
  .object({
    w_fill: nonNegative,
    w_wait: nonNegative,
    w_energy: nonNegative,
    high: positive.max(100),
    medium: positive.max(100),
    wait_cap_hours: positive,
    energy_cap_kwh: positive,
  })
  .refine((p) => Math.abs(p.w_fill + p.w_wait + p.w_energy - 1) <= 1e-9, {
    message: 'collection_priority agirliklari toplami 1 olmali',
  })
  .refine((p) => p.medium < p.high, {
    message: 'collection_priority.medium, high degerinden kucuk olmali',
  });

const LoyaltySchema = z
  .object({
    expiryMonths: z.number().int().positive(),
    levels: z.object({
      FIDAN: nonNegative,
      FILIZ: nonNegative,
      AGAC: nonNegative,
      ORMAN: nonNegative,
    }),
    note: z.string(),
  })
  .refine(
    (l) =>
      l.levels.FIDAN <= l.levels.FILIZ &&
      l.levels.FILIZ < l.levels.AGAC &&
      l.levels.AGAC < l.levels.ORMAN,
    { message: 'loyalty.levels artan sirada olmali' },
  );

const LimitsSchema = z.object({
  max_weight_kg: positive,
  utcOffsetMinutes: z.number().int().min(-720).max(840),
  singleDepositReviewKg: positive,
  reviewNoteMinChars: z.number().int().positive(),
  operatorSameUserVerifyPerDay: z.number().int().positive(),
  perUser: z
    .object({
      maxDepositsPerDay: z.number().int().positive(),
      maxPointKgPerDay: positive,
      maxPointKgPerWeek: positive,
      maxPointKgPerMonth: positive,
    })
    .refine(
      (u) => u.maxPointKgPerDay <= u.maxPointKgPerWeek && u.maxPointKgPerWeek <= u.maxPointKgPerMonth,
      { message: 'limits.perUser kg sinirlari gun <= hafta <= ay olmali' },
    ),
  note: z.string(),
});

const CoefficientsSchema = z.object({
  version: z.string().min(1),
  climate: z.object({
    short_ton_kg: positive,
    source: z.string().min(1),
    source_url: z.string().url(),
    factors: z.record(z.object({ landfill: z.number(), anaerobic_digestion_dry_curing: z.number() })),
    note: z.string(),
  }),
  energy: z.object({ methane_lhv_kwh_per_m3: positive, note: z.string() }),
  quality_multipliers: z.object({ good: z.number(), normal: z.number(), low: z.number(), rejected: z.literal(0) }),
  waste_types: z
    .array(
      z.object({
        code: z.string().min(1),
        name: z.string().min(1),
        point_factor: positive,
        ts: positive.max(1),
        vs: positive.max(1),
        bmp: positive,
        climate_factor_key: z.string().min(1),
      }),
    )
    .min(1),
  limits: LimitsSchema,
  collection_priority: CollectionPrioritySchema,
  loyalty: LoyaltySchema,
});

const DEFAULT_PATH = fileURLToPath(new URL('../../../config/coefficients.json', import.meta.url));
let defaultCoefficients: Coefficients | undefined;

/** config/coefficients.json dosyasini okur ve dogrular. Gecersizse uygulama baslamaz. */
export function loadCoefficients(path: string = DEFAULT_PATH): Coefficients {
  if (path === DEFAULT_PATH && defaultCoefficients) return defaultCoefficients;
  const raw: unknown = JSON.parse(readFileSync(path, 'utf8'));
  const data = CoefficientsSchema.parse(raw);
  for (const t of data.waste_types) {
    if (!data.climate.factors[t.climate_factor_key]) {
      throw new Error(`Atik turu ${t.code} icin iklim faktoru yok: ${t.climate_factor_key}`);
    }
  }
  if (path === DEFAULT_PATH) defaultCoefficients = data;
  return data;
}
