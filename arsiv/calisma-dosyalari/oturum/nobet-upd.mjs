import { readFileSync, writeFileSync } from 'node:fs';
const dir = 'C:/Users/omerncr/Desktop/WASTE/waste-backend/.claude/devir/';
const t = new Date().toTimeString().slice(0, 5);
let k = readFileSync(dir + 'NOBET-KUYRUK.md', 'utf8');
k = k.replace(/^- \[~\] N-2 /m, '- [x] N-2 (a/N2-dashboard-test dca45dc) ')
  .replace(/^- \[~\] N-5 .*$/m, '- [x] N-5 Guvenlik son tur (Opus): 1 error (seed, C alani) + 5 warning; N-8..N-10 eklendi, digerleri SABAH.')
  .replace('- [S] Sozlesmeye', [
    '- [ ] N-8 Hata isleyici: http-errors (body-parser 413/415) 500 olmasin; err.expose ise err.status + genel mesaj, stack loglanmasin (middleware/error.ts). Test: 100 KB ustu govde 413, charset=latin1 415, log yok. Dal a/N8-hata-isleyici.',
    '- [ ] N-9 Giris limiti anahtari IP+e-posta (Vite proxy arkasinda tum kullanicilar tek IP); trust proxy yalniz loopback. Guvenlik: yazan Codex, test Sonnet. Dal a/N9-giris-limiti.',
    '- [ ] N-10 POST /deposits kullanici basina limit (oturum basina 15 dk 60 istek) ve en fazla 20 acik PENDING teslim (asilirsa 429 RATE_LIMITED); sozlesme degismez (429 zaten hata deseni). Dal a/N10-teslim-limiti.',
    '- [S] Sozlesmeye',
  ].join('\n'));
writeFileSync(dir + 'NOBET-KUYRUK.md', k);

let g = readFileSync(dir + 'NOBET-GUNLUK.md', 'utf8');
g = g.replace('## SABAH KULLANICIYA\n', [
  '## SABAH KULLANICIYA',
  '- [GUVENLIK error, C alani] seed.ts gorevli/yonetici hesaplarini README\'de yazan sabit parolayla aciyor, uretim korumasi yok; LAN\'da (HOST=LAN IP) herkes gorevli olup puan sisirebilir. Onerim: C seed\'i NODE_ENV=production\'da durdursun, gorevli/yonetici parolasi rastgele uretilip yalniz konsola yazilsin. Ayrica upsert update dali passwordHash\'i ezmiyor (onceden kayit olan saldirgan rol kazanir).',
  '- [GUVENLIK warning, karar] weightSource=SCALE sunucuda ScaleReading\'e baglanmiyor; elle girilen agirlik "tarti" diye gorunebilir. Onerim: SCALE secilince son okuma kimligi sunucuda yazilsin (kucuk sema degisikligi, ADR-0003 ile).',
  '- [BULGU] T-51 "tahmini puan" icin sozlesmede uc yok (B ne gosterecek belirsiz); T-61 7 gunluk demo gecmisi seed\'de yok (C).',
  '',
].join('\n'));
g = g.trimEnd() + '\n' + [
  `- ${t} | N-2 bitti: dashboard testi on kosullu, mutasyonla dogrulandi, a/N2-dashboard-test push (dca45dc), 156/156 | - | N-7`,
  `- ${t} | N-5 bitti (Opus): 1 error (seed sabit parola, C) + 5 warning; IDOR/oturum/migration temiz, gerileme yok | N-8, N-9, N-10 kuyruga; seed ve SCALE SABAH listesine | N-7`,
].join('\n') + '\n';
writeFileSync(dir + 'NOBET-GUNLUK.md', g);
console.log('ok');
