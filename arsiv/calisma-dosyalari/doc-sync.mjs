import { readFileSync, writeFileSync } from 'node:fs';
const rd = f => readFileSync(f, 'utf8'); const wr = (f, s) => writeFileSync(f, s);
let tasks = rd('docs/TASKS.md'), waste = rd('WASTE.md'), mim = rd('MIMARI.md');
const one = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('not unique: ' + a.slice(0, 50)); return s.replace(a, b); };
// T-05 kart kaniti var
tasks = one(tasks, '- [ ] **T-05**', '- [x] **T-05**');
tasks = one(tasks, 've canlı `npm run smoke` (öncelik 200)', 've canlı `npm run smoke -w backend` (öncelik 200)');
// WASTE.md gorev satirlarini TASKS ile esitle (ayni ID satiri TASKS'taki haliyle)
const tl = new Map();
for (const line of tasks.split('\n')) { const m = line.match(/^- \[[ x]\] \*\*(T-\d+)\*\*/); if (m) tl.set(m[1], line); }
let n = 0;
waste = waste.split('\n').map(line => { const m = line.match(/^- \[[ x]\] \*\*(T-\d+)\*\*/); if (m && tl.has(m[1]) && tl.get(m[1]) !== line) { n++; return tl.get(m[1]); } return line; }).join('\n');
// K-09 satiri WASTE.md'ye
const k09 = mim.split('\n').find(l => l.startsWith('| K-09 |'));
const k08 = waste.split('\n').find(l => l.startsWith('| K-08 |'));
if (!waste.includes('| K-09 |')) waste = one(waste, k08, k08 + '\n' + k09);
// uc tablosu
const adm = '| `GET /admin/dashboard` | ADMIN | V3 |';
const pr = '| `GET /operator/collection-priority` | OPERATOR | V3 (P1, ADR-0009) |';
for (const k of ['m', 'w']) { let s = k === 'm' ? mim : waste; if (!s.includes(pr)) s = one(s, adm, adm + '\n' + pr); s = one(s, 'decisions/0001..0007         # ADR', 'decisions/0001..0009         # ADR'); if (k === 'm') mim = s; else waste = s; }
wr('docs/TASKS.md', tasks); wr('WASTE.md', waste); wr('MIMARI.md', mim);
console.log('WASTE gorev satiri esitlendi:', n);
