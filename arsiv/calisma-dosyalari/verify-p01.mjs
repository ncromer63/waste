import { readFileSync } from 'node:fs';
const pw = readFileSync(process.argv[2], 'utf8').match(/const DEMO_PASSWORD = '([^']+)'/)[1];
const base = 'http://127.0.0.1:3001/api/v1';
const r = await fetch(base + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'gorevli@demo.waste', password: pw }) });
const ck = r.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
const v = await fetch(base + '/operator/deposits/demo-dep-p01/verify', { method: 'POST', headers: { cookie: ck, 'content-type': 'application/json', origin: 'http://127.0.0.1:3001' }, body: JSON.stringify({ verifiedWeightKg: 50, quality: 'good', weightSource: 'MANUAL' }) });
console.log('verify', v.status, (await v.text()).slice(0, 200));
