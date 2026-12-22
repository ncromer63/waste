import fs from 'node:fs';
const p = process.argv[2];
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('yok: ' + a.slice(0, 60)); s = s.replace(a, b); };
rep(`  /transparency/stats:`, `  /transparency/summary:
    get:
      summary: "V5 - Kapanmis tum gunlerin toplam etkisi (girissiz; ana sayfa sayaclari). Toplam farkli katilimci 5'ten azsa suppressed=true ve sayilar null."
      security: []
      responses:
        "200": { description: OK, content: { application/json: { schema: { $ref: "#/components/schemas/TransparencySummary" } } } }
  /transparency/stats:`);
rep(`    PublicStat:`, `    TransparencySummary:
      type: object
      required: [suppressed, days, eventCount, verifiedKg, co2eAvoidedKg, energyKwh, lastSeq, lastHash, includesDemoData, coefficientVersion]
      properties:
        suppressed: { type: boolean }
        days: { type: integer, minimum: 0, description: "Kapanmis gun sayisi" }
        eventCount: { type: [integer, "null"] }
        verifiedKg: { type: [number, "null"] }
        co2eAvoidedKg: { type: [number, "null"], description: "Tahmini potansiyel" }
        energyKwh: { type: [number, "null"], description: "Teorik brut kimyasal enerji" }
        lastSeq: { type: [integer, "null"], description: "Zincir ucu" }
        lastHash: { type: [string, "null"] }
        includesDemoData: { type: boolean }
        coefficientVersion: { type: string }
    PublicStat:`);
fs.writeFileSync(p, s); console.log('ok');
