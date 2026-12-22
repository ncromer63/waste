import { readFileSync, writeFileSync } from 'node:fs';
const base = 'http://127.0.0.1:3001/api/v1';
if (process.argv[2] === 'login') {
  const pw = readFileSync('prisma/seed.ts', 'utf8').match(/const DEMO_PASSWORD = '([^']+)'/)[1];
  const r = await fetch(base + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'yonetici@demo.waste', password: pw }) });
  writeFileSync(process.argv[3], r.headers.getSetCookie().map(c => c.split(';')[0]).join('; '));
  console.log('login', r.status);
} else {
  const ck = readFileSync(process.argv[3], 'utf8');
  const r = await fetch(base + '/admin/dashboard', { headers: { cookie: ck } });
  console.log('eski cookie ile dashboard', r.status);
}
