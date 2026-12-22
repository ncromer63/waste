import fs from 'node:fs';
const rw = (f, fn) => { const a = fs.readFileSync(f, 'utf8'); const b = fn(a); if (a === b) throw new Error('degismedi: ' + f); fs.writeFileSync(f, b); };
// 1) Tipler engine'den (tek kaynak)
fs.writeFileSync('backend/src/modules/priority/types.ts', `import type { PendingTypeLoad, PriorityResult } from '../../engine/index.ts';

export type { PendingTypeLoad, PriorityLevel, PriorityLevelReason, PriorityResult } from '../../engine/index.ts';

/** Uca enjekte edilen hesap: server.ts engine'in calculateCollectionPriority fonksiyonunu katsayilarla baglar. */
export type CollectionPriorityCalculator = (
  capacityKg: number,
  loads: PendingTypeLoad[],
  now: Date,
) => PriorityResult;
`);
// 2) server.ts baglama
rw('backend/src/server.ts', (s) => s
  .replace("import { loadEnv } from './config/env.ts';", "import { loadEnv } from './config/env.ts';\nimport { calculateCollectionPriority } from './engine/index.ts';")
  .replace('createApp({ scaleDeviceKey: env.SCALE_DEVICE_KEY })', `createApp({
  scaleDeviceKey: env.SCALE_DEVICE_KEY,
  // T-71 (ADR-0009): toplama onceligi ucu engine ile acilir.
  collectionPriorityCalculator: (capacityKg, loads, now) =>
    calculateCollectionPriority(coefficients, capacityKg, loads, now),
})`));
// 3) Sozlesme 0.1.0
rw('contracts/openapi.yaml', (s) => {
  s = s.replace('  version: 0.0.0\n', '  version: 0.1.0\n');
  const pathBlock = `  /operator/collection-priority:
    get:
      summary: "P1 - Toplama onceligi (ADR-0009). Tahmini; yalniz PENDING beyan agirligi. Toplamlara ve iklim hesabina girmez. OPERATOR kendi noktalari, ADMIN tum aktif noktalar. Hesaplanamayan nokta listeden dusmez, level UNKNOWN ve error ile doner."
      responses:
        "200": { description: "score azalan (null sonda), oldestPendingAt artan (null sonda), name artan", content: { application/json: { schema: { type: array, items: { $ref: "#/components/schemas/CollectionPriority" } } } } }
        "401": { $ref: "#/components/responses/Error" }
        "403": { $ref: "#/components/responses/Error" }
        "500": { $ref: "#/components/responses/Error" }
`;
  if (!s.includes('  /me/summary:\n')) throw new Error('me/summary yok');
  s = s.replace('  /me/summary:\n', pathBlock + '  /me/summary:\n');
  s = s.replace(/\n*$/, '\n') + `    PriorityLevel: { type: string, enum: [HIGH, MEDIUM, LOW, UNKNOWN] }
    PriorityLevelReason: { type: string, enum: [SCORE, FULL, WAIT_CAP] }
    CollectionPriority:
      type: object
      required: [pointId, name, score, level, levelReason, pendingCount, pendingDeclaredKg, oldestPendingAt, components, includesDemoData, coefficientVersion, basis, error]
      properties:
        pointId: { type: string }
        name: { type: string }
        score: { type: [integer, "null"], minimum: 0, maximum: 100, description: "S.9.4 formulu. level UNKNOWN ise null." }
        level: { $ref: "#/components/schemas/PriorityLevel" }
        levelReason: { oneOf: [{ $ref: "#/components/schemas/PriorityLevelReason" }, { type: "null" }], description: "FULL/WAIT_CAP: taban kurali seviyeyi skorun ustune cikardi. UNKNOWN ise null." }
        pendingCount: { type: integer, minimum: 0 }
        pendingDeclaredKg: { type: number, minimum: 0, description: "Beyan edilen, dogrulanmamis agirlik. Toplam veya sonuc degildir." }
        oldestPendingAt: { type: [string, "null"], format: date-time }
        components:
          type: [object, "null"]
          required: [fill, wait, energy]
          description: "Her biri 0-100, 1 ondalik. energy normalize bir sayidir, kWh degildir. UNKNOWN ise null."
          properties:
            fill: { type: number, minimum: 0, maximum: 100 }
            wait: { type: number, minimum: 0, maximum: 100 }
            energy: { type: number, minimum: 0, maximum: 100 }
        includesDemoData: { type: boolean }
        coefficientVersion: { type: string }
        basis: { type: string, const: DECLARED_PENDING }
        error:
          type: [object, "null"]
          required: [code, message]
          description: "Yalniz level UNKNOWN iken dolu (INVALID_CAPACITY, UNKNOWN_WASTE_TYPE, INVALID_WEIGHT, INVALID_DATE, MISSING_COEFFICIENT)."
          properties: { code: { type: string }, message: { type: string } }
`;
  return s;
});
// 4) ADR durumu
rw('docs/decisions/0009-toplama-onceligi.md', (s) => s.replace('- **Durum:** Önerildi', '- **Durum:** Kabul edildi (2026-12-20, A, B, C; kullanıcı bildirdi)'));
// 5) TASKS
rw('docs/TASKS.md', (s) => s.replace('- [ ] **T-71** (P1) Toplama önceliği ucu.', '- [x] **T-71** (P1) Toplama önceliği ucu. Kanıt (2026-12-20): ADR-0009 kabul; engine + uç + sözleşme 0.1.0; `npm run check` ve canlı `npm run smoke` (öncelik 200).'));
console.log('ok');
