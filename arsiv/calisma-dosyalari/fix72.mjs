import { readFileSync, writeFileSync } from 'node:fs';
const root = process.argv[2];
function edit(path, pairs) {
  const p = `${root}/${path}`;
  let s = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (!s.includes(a)) throw new Error(`${path}: bulunamadi: ${a.slice(0, 60)}`);
    s = s.replace(a, b);
  }
  writeFileSync(p, s);
}

// W1: eventId nokta basina tekil.
edit('backend/prisma/schema.prisma', [
  ['  eventId    String          @unique\n', '  eventId    String\n'],
  ['  @@index([pointId, receivedAt])\n}', '  @@unique([pointId, eventId])\n  @@index([pointId, receivedAt])\n}'],
]);
edit('backend/prisma/migrations/20261219220000_scale_reading/migration.sql', [
  ['CREATE UNIQUE INDEX "ScaleReading_eventId_key" ON "ScaleReading"("eventId");',
   'CREATE UNIQUE INDEX "ScaleReading_pointId_eventId_key" ON "ScaleReading"("pointId", "eventId");'],
]);
edit('backend/src/modules/scale/repository.ts', [
  ['export function findReadingByEventId(eventId: string): Promise<ScaleReading | null> {\n  return prisma.scaleReading.findUnique({ where: { eventId } });',
   '/** eventId nokta basina tekildir: cihaz yeniden baslayinca ya da iki cihaz cakisinca okuma kaybolmaz. */\nexport function findReadingByEventId(pointId: string, eventId: string): Promise<ScaleReading | null> {\n  return prisma.scaleReading.findUnique({ where: { pointId_eventId: { pointId, eventId } } });'],
]);
edit('backend/src/modules/scale/service.ts', [
  ['const existing = await findReadingByEventId(input.eventId);', 'const existing = await findReadingByEventId(input.pointId, input.eventId);'],
  ['const current = await findReadingByEventId(input.eventId);', 'const current = await findReadingByEventId(input.pointId, input.eventId);'],
]);
// W4: gram yuvarlamasi 0 g uretmesin (teslim semasiyla ayni alt sinir).
edit('backend/src/modules/scale/schemas.ts', [
  ['weightKg: z.number().finite().positive().max(50),', 'weightKg: z.number().finite().min(0.001).max(50),'],
]);
// W3: env anahtari en az 32 karakter; bos deger tanimsiz sayilir; ozet kirpilmis degerden.
edit('backend/src/config/env.ts', [
  ["  SCALE_DEVICE_KEY: z.string().optional(),",
   "  // Bos birakilirsa tarti ucu kapali kalir (fail-closed); doluysa kaba kuvvete karsi en az 32 karakter.\n  SCALE_DEVICE_KEY: z.preprocess(\n    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : typeof v === 'string' ? v.trim() : v),\n    z.string().min(32, 'SCALE_DEVICE_KEY en az 32 karakter olmali').optional(),\n  ),"],
]);
edit('backend/src/modules/scale/routes.ts', [
  ["  const expected = deviceKey?.trim() ? createHash('sha256').update(deviceKey).digest() : undefined;",
   "  const key = deviceKey?.trim();\n  const expected = key ? createHash('sha256').update(key).digest() : undefined;"],
]);
// Testler: bilesik anahtar, farkli nokta ayni eventId, env'siz createApp.
edit('backend/tests/scale.test.ts', [
  ['await prisma.scaleReading.findUniqueOrThrow({ where: { eventId } });',
   'await prisma.scaleReading.findUniqueOrThrow({ where: { pointId_eventId: { pointId: ownPointId, eventId } } });'],
]);
console.log('tamam');
