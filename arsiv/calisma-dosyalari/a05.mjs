import { readFileSync, writeFileSync } from 'node:fs';
const base = 'http://127.0.0.1:3000/api/v1';
const f = process.argv[3];
if (process.argv[2] === 'login') {
  const pw = readFileSync('prisma/seed.ts', 'utf8').match(/const DEMO_PASSWORD = '([^']+)'/)[1];
  const r = await fetch(base + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'vatandas@demo.waste', password: pw }) });
  writeFileSync(f, r.headers.getSetCookie().map(c => c.split(';')[0]).join('; '));
}
const ck = readFileSync(f, 'utf8');
const me = await fetch(base + '/auth/me', { headers: { cookie: ck } });
const s = await fetch(base + '/me/summary', { headers: { cookie: ck } }).then(r => r.json());
console.log(process.argv[2], 'me', me.status, 'puan', s.pointsBalance, 'kg', s.verifiedKg, 'bekleyen', s.pendingCount);
