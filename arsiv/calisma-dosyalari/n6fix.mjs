import fs from 'node:fs';
const s = 'scripts/setup.ps1';
let a = fs.readFileSync(s, 'utf8');
a = a.replace('Frontend: npm run dev:frontend', 'Frontend: ../waste-frontend klasorunde npm run dev');
fs.writeFileSync(s, a);
const r = 'README.md';
let b = fs.readFileSync(r, 'utf8');
const old = '> İlk `npm install` sonrası oluşan `package-lock.json` commit edilir (T-01). Paket sürümleri aralık olarak yazıldı ve bu kurulumda doğrulanacak.';
if (!b.includes(old)) throw new Error('not bulunamadi');
b = b.replace(old, `Kurulum \`npm ci\` ile \`package-lock.json\`'daki sürümleri kurar. Temiz klonda \`setup.ps1\` yaklaşık 25 saniye sürer (2026-12-19 denemesi, N-6). Migration sonrası seed bir kez otomatik çalışır, ardından \`db:seed\` bir kez daha çalışır; bu zararsızdır.

**Tartı (P1, isteğe bağlı):** \`backend/.env\` içindeki \`SCALE_DEVICE_KEY\` boşsa \`POST /scale/readings\` her isteği 401 ile reddeder. Tartıyı açmak için en az 32 karakterlik rastgele bir değer yaz. Aynı değer cihazın \`device/scale/secrets.h\` dosyasına girer. İki dosya da git'e girmez.`);
fs.writeFileSync(r, b);
