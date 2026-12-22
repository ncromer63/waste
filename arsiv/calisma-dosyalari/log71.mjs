import fs from 'node:fs';
const f = '.claude/devir/NOBET-GUNLUK.md';
let s = fs.readFileSync(f, 'utf8');
s = s.replace('## SABAH KULLANICIYA\n', `## SABAH KULLANICIYA
- [C icin, T-71] A payi hazir: taslak PR #5 (a/T-71-uc), 201/201, Codex+agy temiz. Uc C'nin PR-1 (katsayi) + PR-2 (calculateCollectionPriority) gelince server.ts'te tek satirla acilir; o zamana kadar 404. Sozlesme 0.1.0 eki ADR onayini bekliyor. Onerim: C'ye PR #3 + PR #5'i goster.
`);
s = s.replace(/- \[BULGU\] T-51.*\n/, (m) => m); // dokunma
s += `- ${new Date().toTimeString().slice(0,5)} | T-71 A payi (kullanici "Evet, T-71 basla"): priority modulu, hesap enjekte (engine C'de yok); yazan agy + test Sonnet (21, koda bakmadan); Codex 1 error (cikis semasi 422 -> 500) duzeltildi, mutasyonla dogrulandi; agy 2. tur temiz; check 201/201; a/T-71-uc push, taslak PR #5 | Codex 5s %94 | ders: tsx watch agaci kapatilmazsa prisma dll kilitli kalir (EPERM); komut zinciri yarida kalirsa dosya yok -> ajana vermeden test -s
`;
fs.writeFileSync(f, s);
const n = (s.split('## Kayit')[0].match(/^- /gm) || []).length;
console.log(n, 'sabah maddesi');
