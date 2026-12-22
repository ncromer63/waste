import { createRequire } from 'node:module';
const require = createRequire(process.argv[2]);
const { z } = require('zod');
const s = z.object({ a: z.number() });
console.log('zod strip:', JSON.stringify(s.parse({ a: 1, collection_priority: { w_fill: 0.45 } })));
console.log('zod version:', require('zod/package.json').version);
console.log('sum weights:', 0.45 + 0.35 + 0.2, (0.45 + 0.35 + 0.2) === 1);
// Ornek vaka: kapasite 100 kg, 60 kg PENDING, en eski 12 saat
const kwhPerKg = 0.25 * 0.85 * 0.4 * 9.97;
const fill = Math.min(100, (60 / 100) * 100);
const wait = Math.min(100, (12 / 48) * 100);
const energy = Math.min(100, ((60 * kwhPerKg) / 100) * 100);
const raw = 0.45 * fill + 0.35 * wait + 0.2 * energy;
console.log('kwhPerKg', kwhPerKg, 'fill', fill, 'wait', wait, 'energy', energy, 'raw', raw, 'score', Math.round(raw));
// HIGH vaka: kapasite 80, 90 kg PENDING, en eski 60 saat
const f2 = Math.min(100, (90 / 80) * 100), w2 = Math.min(100, (60 / 48) * 100), e2 = Math.min(100, ((90 * kwhPerKg) / 100) * 100);
const r2 = 0.45 * f2 + 0.35 * w2 + 0.2 * e2;
console.log('high', f2, w2, e2, r2, Math.round(r2));
// Sinir vakasi: 74.5 civari
const f3 = 100, w3 = 50, e3 = Math.min(100, ((60 * kwhPerKg) / 100) * 100);
console.log('b3', 0.45 * f3 + 0.35 * w3 + 0.2 * e3);
