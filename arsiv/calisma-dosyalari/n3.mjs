import fs from 'node:fs';
const r = 'backend/src/modules/scale/routes.ts';
let s = fs.readFileSync(r, 'utf8');
s = s.replace(`export function createScaleRouter({ deviceKey }: { deviceKey?: string } = {}): Router {
  const router = Router();
  const readingLimiter = ipLimiter(
    15 * 60 * 1000,
    600,`, `export const SCALE_READING_LIMIT = 600;
export const SCALE_READING_WINDOW_MS = 15 * 60 * 1000;

export interface ScaleRouterOptions {
  deviceKey?: string;
  /** Test icin; varsayilan SCALE_READING_LIMIT. */
  readingLimit?: number;
}

export function createScaleRouter({ deviceKey, readingLimit = SCALE_READING_LIMIT }: ScaleRouterOptions = {}): Router {
  const router = Router();
  const readingLimiter = ipLimiter(
    SCALE_READING_WINDOW_MS,
    readingLimit,`);
fs.writeFileSync(r, s);
const a = 'backend/src/app.ts';
let t = fs.readFileSync(a, 'utf8');
t = t.replace(`  scaleDeviceKey?: string;
}`, `  scaleDeviceKey?: string;
  scaleReadingLimit?: number;
}`).replace(`createScaleRouter({ deviceKey: options.scaleDeviceKey ?? process.env.SCALE_DEVICE_KEY })`,
`createScaleRouter({
      deviceKey: options.scaleDeviceKey ?? process.env.SCALE_DEVICE_KEY,
      readingLimit: options.scaleReadingLimit,
    }),
  `);
fs.writeFileSync(a, t);
const f = 'backend/tests/scale.test.ts';
fs.appendFileSync(f, `
describe('POST /scale/readings hiz limiti (N-3)', () => {
  it('limit anahtar kontrolunden once: yanlis anahtarlar sayilir, sonra dogru anahtar da 429', async () => {
    const limited = (await import('../src/app.ts')).createApp({ scaleDeviceKey: KEY, scaleReadingLimit: 3 });
    for (let i = 0; i < 3; i++) {
      const res = await post(validBody(), WRONG_SAME_LEN, limited);
      expect(res.status).toBe(401);
    }
    const blocked = await post(validBody(), KEY, limited);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(JSON.stringify(blocked.body)).not.toContain(KEY);
  });

  it('limit uygulama ornegine ozel: varsayilan uygulama etkilenmez', async () => {
    const res = await post(validBody({ eventId: nextEvent() }));
    expect(res.status).toBe(201);
  });
});
`);
