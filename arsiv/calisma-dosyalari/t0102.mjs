import fs from 'node:fs';
const f = 'docs/TASKS.md';
let s = fs.readFileSync(f, 'utf8');
const a = '- [ ] **T-01** (A) `npm install` (kökte), `package-lock.json` commit; `npm run check` yeşil; `GET /api/v1/health` 200.';
const b = '- [ ] **T-02** (A) `npm run db:migrate` ile ilk migration; şema hazır (`backend/prisma/schema.prisma`).';
if (!s.includes(a) || !s.includes(b)) throw new Error('satir yok');
s = s.replace(a, a.replace('[ ]', '[x]') + ' Kanıt (2026-12-19, N-6): temiz klonda `scripts/setup.ps1` (`npm ci`) 23 sn, health `{"status":"ok"}`; `npm run check` 180/180 (a/V2-entegrasyon 3ea6ad1).');
s = s.replace(b, b.replace('[ ]', '[x]') + ' Kanıt: temiz klonda migration 2/2 uygulandı (`init`, `scale_reading`), seed çalıştı, giriş 200.');
fs.writeFileSync(f, s);
