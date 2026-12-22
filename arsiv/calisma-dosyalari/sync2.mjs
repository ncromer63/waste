import { readFileSync, writeFileSync } from 'node:fs';
const tasks = readFileSync('docs/TASKS.md', 'utf8'); let waste = readFileSync('WASTE.md', 'utf8');
const tl = new Map(); for (const l of tasks.split('\n')) { const m = l.match(/^- \[[ x]\] \*\*(T-\d+)\*\*/); if (m) tl.set(m[1], l); }
let n = 0; waste = waste.split('\n').map(l => { const m = l.match(/^- \[[ x]\] \*\*(T-\d+)\*\*/); if (m && tl.has(m[1]) && tl.get(m[1]) !== l) { n++; return tl.get(m[1]); } return l; }).join('\n');
writeFileSync('WASTE.md', waste); console.log('WASTE esitlendi', n);
