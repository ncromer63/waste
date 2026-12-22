// Writes V0 task cards and marks V0 as started. Usage: node v0-cards.mjs <waste-backend root>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];
const health = 'GET /api/v1/health -> 200 {"status":"ok"} (canli sunucu, 2026-12-19)';
const seed = 'seed 2x: {"user":3,"wasteType":3,"collectionPoint":2,"deposit":0} -> degismedi';
const check = "npm run check: backend 13/13 test yesil (waste-backend), frontend 3/3 + build (waste-frontend)";

const cards = [
  ["T-00", "Ekip WASTE.md okur; yığın ve kapsam itirazı", "Hepsi", "–", "–", "Yapılacak", ["Üç kişi WASTE.md ve ADR-0008'i okudu", "İtiraz varsa ADR ile kayda geçti"], ""],
  ["T-01", "npm install, lockfile, npm run check, health 200", "A", "backend-gelistirici", "a/backend", "Bitti", ["package-lock.json commit edildi", "npm run check yeşil", "health 200"], `${check}\n${health}`],
  ["T-02", "İlk migration", "A", "backend-gelistirici", "a/backend", "Bitti", ["prisma/migrations/20261219150442_init"], "prisma migrate dev --name init: Your database is now in sync with your schema."],
  ["T-03", "Frontend açılıyor, marka teması, /api proxy", "B", "frontend-gelistirici", "b/frontend (waste-frontend)", "Yapılacak", ["npm run dev açılıyor", "Açılış sayfası 'Backend: Çalışıyor' gösteriyor"], ""],
  ["T-04", "Engine testleri yeşil, katsayılar gözden geçirildi", "C", "engine-gelistirici", "c/engine", "Sürüyor", ["engine.test.ts ve coefficients.test.ts yeşil", "katsayi-inceleme ile coefficients.json kaynakları kontrol edildi"], "engine.test.ts 9/9, coefficients.test.ts 2/2 yesil (katsayi incelemesi bekliyor)"],
  ["T-05", "Seed çalışıyor, çift kayıt yok", "C", "engine-gelistirici", "c/engine", "Bitti", ["npm run db:seed iki kez çalıştı, kayıt sayısı değişmedi"], seed],
  ["T-06", "Sözleşme gözden geçirilir ve dondurulur", "Hepsi", "mimari", "main", "Yapılacak", ["Üç kişi contracts/openapi.yaml'ı onayladı", "contract-v0.0 etiketi atıldı, waste-frontend kopyası aynı"], ""],
];

for (const [id, title, owner, agent, branch, status, criteria, evidence] of cards) {
  const path = join(root, "tasks", `${id}.md`);
  if (existsSync(path)) continue;
  const done = status === "Bitti";
  const body = `# ${id} — ${title}

| Alan | Değer |
|---|---|
| Sürüm | V0 |
| Öncelik | P0 |
| Sahip | ${owner} |
| Yazan ajan | ${agent} |
| Test ajanı | test-gelistirici |
| İnceleyen | yazandan farklı kişi |
| Dal | ${branch} |
| Bağımlılık | – |
| Durum | ${status} |

## Kabul ölçütleri
${criteria.map((c) => `- [${done ? "x" : " "}] ${c}`).join("\n")}

## Kanıt
\`\`\`
${evidence || "(henüz yok)"}
\`\`\`
`;
  writeFileSync(path, body, "utf8");
  console.log(`kart ${id}`);
}

const v0Path = join(root, "docs/sprints/V0.md");
let v0 = readFileSync(v0Path, "utf8");
const swaps = [
  ["**Durum:** Başlamadı · **Başlangıç:** S?", "**Durum:** Başladı · **Başlangıç:** S0 (2026-12-19, yarışma öncesi hazırlık)"],
  ["- [ ] `npm run check` yeşil (kanıt: çıktı)", "- [x] `npm run check` yeşil (kanıt: çıktı)"],
  ["- [ ] `GET /api/v1/health` → 200", "- [x] `GET /api/v1/health` → 200"],
  ["- [ ] `npm run db:seed` iki kez çalıştı, çift kayıt yok", "- [x] `npm run db:seed` iki kez çalıştı, çift kayıt yok"],
  ["## Kanıt\n(komut çıktıları buraya)", `## Kanıt\n\`\`\`\n${check}\n${health}\n${seed}\n\`\`\``],
];
for (const [a, b] of swaps) {
  if (!v0.includes(a)) throw new Error(`V0.md: bulunamadi: ${a}`);
  v0 = v0.replace(a, b);
}
writeFileSync(v0Path, v0, "utf8");
console.log("V0.md guncel");
