// Writes V1 task cards and marks V1 as started. Usage: node v1-cards.mjs <waste-backend root>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];
const A = ["A", "backend-gelistirici", "a/T-XX-... → a/backend", "guvenlik-denetci + C"];
const B = ["B", "frontend-gelistirici", "b/T-XX-... → b/frontend (waste-frontend)", "A"];
const C = ["C", "engine-gelistirici", "c/T-XX-... → c/engine", "A"];

const cards = [
  ["T-10", "Auth: register/login/logout/me, bcrypt, HttpOnly cookie, giriş rate limit", A, "P0", "POST /auth/register, POST /auth/login, POST /auth/logout, GET /auth/me", ["Kayıt ve giriş çalışıyor, parola bcrypt özetiyle saklanıyor", "Oturum HttpOnly cookie ile", "A-06: yanlış parola tekrarında 429", "Olumlu ve olumsuz testler yeşil"]],
  ["T-11", "Rol ve sahiplik middleware'i", A, "P0", "requireAuth / requireRole (tüm korumalı uçlar)", ["Oturumsuz istek 401", "A-02: yanlış rol 403", "A-03: başkasının kaydı 404/403"]],
  ["T-12", "Atık türleri ve toplama noktaları uçları", A, "P0", "GET /waste-types, GET /collection-points", ["Seed verisi dönüyor", "Oturum gerekiyorsa 401 testi"]],
  ["T-13", "Teslim oluştur / listele / detay", A, "P0", "POST /deposits, GET /deposits/me, GET /deposits/{id}", ["A-01: ağırlık ≤ 0 veya > 50 kg → 422, kayıt yok", "Kendi teslimleri listeleniyor"]],
  ["T-14", "Görevli listesi, doğrula (hesapsız), reddet", A, "P0", "GET /operator/deposits, POST /operator/deposits/{id}/verify, POST /operator/deposits/{id}/reject", ["A-04: gerekçesiz ret 422", "Yalnız OPERATOR erişir"]],
  ["T-15", "Sadece PENDING değişir; aksi 409", A, "P0", "verify / reject", ["İkinci doğrulama 409", "Koşullu güncelleme (yarış durumu yok)"]],
  ["T-20", "Giriş / kayıt ekranları, rol yönlendirmesi", B, "P0", "/auth/*", ["Rol bazlı yönlendirme", "Ekranda elle denendi"]],
  ["T-21", "Teslim formu ve geçmiş", B, "P0", "/deposits*", ["Durum etiketleri", "Ekranda elle denendi"]],
  ["T-22", "Görevli paneli", B, "P0", "/operator/deposits*", ["Doğrula (kg + kalite + kaynak), reddet (gerekçe)"]],
  ["T-23", "Boş/yükleniyor/hata durumları, çift tıklama engeli", B, "P0", "–", ["Her ekranda üç durum", "Çift gönderim yok"]],
  ["T-24", "KVKK aydınlatma sayfası, yenilebilir gıda uyarısı", B, "P0", "–", ["/kvkk sayfası ve kayıt ekranında bağlantı"]],
  ["T-30", "Engine tamam (E-01…E-05)", C, "P0", "backend/src/engine", ["E-01…E-05 testleri yeşil"]],
  ["T-31", "API testleri A-01…A-06 (Supertest)", ["C", "test-gelistirici", "c/T-31-api-testleri → c/engine", "A"], "P0", "A-01…A-06", ["A-01…A-06 yeşil", "Uygulama kodu okunmadan sözleşmeden yazıldı"]],
  ["T-32", "(P1) ESP32 tartı; S12'de çalışmıyorsa bırak", C, "P1", "POST /scale/readings (V3)", ["Kalibrasyon kaydı", "S12'de karar"]],
];

for (const [id, title, [owner, agent, branch, reviewer], prio, contract, criteria] of cards) {
  const path = join(root, "tasks", `${id}.md`);
  if (existsSync(path)) continue;
  writeFileSync(
    path,
    `# ${id} — ${title}

| Alan | Değer |
|---|---|
| Sürüm | V1 |
| Öncelik | ${prio} |
| Sahip | ${owner} |
| Yazan ajan | ${agent} |
| Test ajanı | test-gelistirici |
| İnceleyen | ${reviewer} |
| Dal | ${branch} |
| Bağımlılık | ${id === "T-10" ? "–" : id.startsWith("T-1") ? "T-10" : "–"} |
| Durum | Yapılacak |

## Sözleşme
- ${contract} (\`contracts/openapi.yaml\`)

## Kabul ölçütleri
${criteria.map((c) => `- [ ] ${c}`).join("\n")}
- [ ] \`npm run check\` yeşil

## Kanıt
\`\`\`
(henüz yok)
\`\`\`
`,
    "utf8",
  );
  console.log(`kart ${id}`);
}

const p = join(root, "docs/sprints/V1.md");
let t = readFileSync(p, "utf8");
const a = "**Durum:** Başlamadı · **Başlangıç:** S?";
if (!t.includes(a)) throw new Error("V1.md durum satiri yok");
t = t.replace(
  a,
  "**Durum:** Başladı · **Başlangıç:** S2 (2026-12-19)\n\n> İstisna (A kararı, 2026-12-19): G0'ın üç ekip maddesi açıkken başladı: frontend açılış (T-03), sözleşme dondurma (T-06), yarışma kuralı (ADR-0006). G1 kapısı bunlar kapanmadan kapanmaz.",
);
writeFileSync(p, t, "utf8");
console.log("V1.md guncel");
