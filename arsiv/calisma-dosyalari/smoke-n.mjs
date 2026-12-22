// N-7/N-10 canli: tarti gecersiz govde 422, vatandas bekleyen teslim sayisi. Parola/anahtar yazdirilmaz.
import { readFileSync } from 'node:fs';
const pw = /DEMO_PASSWORD = '([^']+)'/.exec(readFileSync(process.argv[2], 'utf8'))[1];
const base = 'http://127.0.0.1:3000/api/v1';
const J = { 'content-type': 'application/json' };
const r1 = await fetch(`${base}/scale/readings`, { method: 'POST', headers: { ...J, 'x-device-key': process.env.SMOKE_KEY }, body: JSON.stringify({ pointId: 'x', weightKg: 999 }) });
console.log('tarti gecersiz:', r1.status, (await r1.json()).error.code);
const lr = await fetch(`${base}/auth/login`, { method: 'POST', headers: J, body: JSON.stringify({ email: 'vatandas@demo.waste', password: pw }) });
const c = lr.headers.get('set-cookie').split(';')[0];
const mine = await (await fetch(`${base}/deposits/me?limit=100`, { headers: { cookie: c } })).json();
console.log('vatandas teslim:', mine.length, 'PENDING:', mine.filter((d) => d.status === 'PENDING').length, '/ tavan 20');
