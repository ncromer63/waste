import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('docs/TASKS.md', 'utf8');
const FE = 'Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend)';
const marks = {
  'T-03': `${FE}: Vite 5173 açılıyor, /api proxy 3000'e gidiyor, logo görünüyor.`,
  'T-04': 'Kanıt (2026-12-20): engine testleri E-01…E-11 yeşil (backend 218/218).',
  'T-20': `${FE}: giriş sonrası vatandaş /vatandas, görevli /gorevli, yönetici /yonetim.`,
  'T-21': `${FE}: 4 kg teslim oluşturuldu (PENDING), geçmişte durum etiketleri.`,
  'T-22': `${FE}: tart + doğrula (3,85 kg, 55 WP), gerekçeyle ret (3 karakterden kısa engelli).`,
  'T-24': `${FE}: altbilgide KVKK bağlantısı, teslim formunda yenilebilir gıda uyarısı.`,
  'T-30': 'Kanıt (2026-12-20): E-01…E-05 testleri yeşil (T-96 sonucu).',
  'T-31': 'Kanıt (2026-12-20): A-01…A-04, A-06 testleri yeşil; A-05 canlı (T-96 sonucu).',
  'T-50': `${FE}: CO₂e büyük sayı, puan, kg, kWh, son teslimler, kaynak satırı; değerler /me/summary ile aynı.`,
  'T-51': `${FE}: formda tahmini puan (~36 WP, 3 kg kahve posası).`,
  'T-52': `${FE}: DEMO etiketleri ve "puanların parasal değeri yoktur" notu.`,
  'T-60': 'Kanıt (2026-12-20): A-07, A-08 testleri yeşil; arayüzde çift doğrulama 409.',
  'T-80': `${FE}: kartlar + tür dağılımı grafiği; 64,85 kg / 36,94 kg CO₂e / 52,6 kWh = /admin/dashboard.`,
  'T-82': `${FE}: "Tartıdan al" ESP32 okumasını (3,85 kg) getirip kaynağı SCALE yaptı.`,
  'T-96': 'Kanıt (2026-12-20): sonuç dosyanın sonunda.',
};
let n = 0;
for (const [id, note] of Object.entries(marks)) {
  const re = new RegExp(`^- \\[ \\] (\\*\\*${id}\\*\\*.*)$`, 'm');
  if (!re.test(s)) throw new Error('bulunamadi ' + id);
  s = s.replace(re, (_, rest) => `- [x] ${rest} ${note}`); n++;
}
s = s.trimEnd() + `

## T-96 sonucu (2026-12-20)

Komut: \`npx vitest run --root backend --reporter=verbose\` (V2) → 218/218. Frontend \`npm run check\` (b/frontend 5a31aa8) → 83/83 + build.

| ID | Sonuç | Kanıt |
|---|---|---|
| E-01 … E-05 | Geçti | otomatik test (ID adlı testler, kalan 0) |
| A-01 … A-04, A-06 | Geçti | otomatik test |
| A-05 | Geçti | canlı: giriş → sunucu kapatıldı (health 000) → yeniden açıldı; aynı cookie /auth/me 200, puan/kg/bekleyen aynı |
| A-07 | Geçti | otomatik test (eşzamanlı dahil) + arayüzde ikinci doğrulama 409 |
| A-08 | Geçti | otomatik test |
| A-09 | Geçti | otomatik test + canlı: yönetici paneli = /admin/dashboard |

Başarısız senaryo yok. Denenmeyen: ESP32 donanımı (tartı ucu cihaz yerine curl ile beslendi), mobil görünüm (B'nin V3 kanıtı var, A denemedi).
`;
writeFileSync('docs/TASKS.md', s + '\n');
console.log('isaretlendi', n);
