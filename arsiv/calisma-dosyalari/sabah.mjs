import fs from 'node:fs';
const f = '.claude/devir/NOBET-GUNLUK.md';
let s = fs.readFileSync(f, 'utf8');
s = s.replace('## SABAH KULLANICIYA\n', `## SABAH KULLANICIYA
- [KARAR, en ustte] N-2,N-3(+N-7),N-6,N-8,N-9,N-10 dallari hazir; a/N-toplu-deneme'de V2 uzerine cakismasiz birlesti, 180/180 (+605/-70, 18 dosya). Onerim: "V2'ye birlestir" de, tek merge commit ile a/V2-entegrasyon'a alayim. N-10 warning: bekleyen tavan ve hiz limiti ayni 429 kodunu donuyor (istemci ayiramaz); sozlesmeye 429 ekleme [S] isine bagli.
`);
s = s.replace(/- zod 3 -> 4 yukseltmesi.*\n- _wt\/t72.*\n/, '- zod 4 (1 high acik, govde 100 KB ile hafifletildi) ve eski _wt worktree temizligi izin bekliyor.\n');
fs.writeFileSync(f, s);
console.log((s.split('## Kayit')[0].match(/^- /gm) || []).length, 'madde');
