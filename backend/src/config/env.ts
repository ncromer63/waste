import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('127.0.0.1'), // ESP32 (P1) icin LAN IP'si verilir
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET en az 32 karakter olmali'),
  // Ters vekil arkasinda: atlama sayisi veya CIDR listesi; bos = kapali (bkz. shared/trust-proxy.ts).
  TRUST_PROXY: z.string().optional(),
  FRONTEND_URL: z.string().url().default('http://127.0.0.1:5173'),
  // Bos birakilirsa tarti ucu kapali kalir (fail-closed); doluysa kaba kuvvete karsi en az 32 karakter.
  SCALE_DEVICE_KEY: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : typeof v === 'string' ? v.trim() : v),
    z.string().min(32, 'SCALE_DEVICE_KEY en az 32 karakter olmali').optional(),
  ),
  // Bos birakilirsa partner ucu kapali kalir (503); doluysa en az 32 karakter.
  PARTNER_DEMO_KEY: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : typeof v === 'string' ? v.trim() : v),
    z.string().min(32, 'PARTNER_DEMO_KEY en az 32 karakter olmali').optional(),
  ),
});

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Ortam degiskenleri gecersiz: ${issues}`);
  }
  return parsed.data;
}
