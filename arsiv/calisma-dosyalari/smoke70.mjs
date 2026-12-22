// Canli duman: seed hesaplariyla /admin/dashboard. Parola seed dosyasindan okunur, yazdirilmaz.
import { readFileSync } from 'node:fs';
const seed = readFileSync(process.argv[2], 'utf8');
const pw = /DEMO_PASSWORD = '([^']+)'/.exec(seed)[1];
const base = 'http://127.0.0.1:3000/api/v1';
async function login(email) {
  const r = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: pw }) });
  return r.headers.get('set-cookie')?.split(';')[0];
}
const anon = await fetch(`${base}/admin/dashboard`);
console.log('oturumsuz:', anon.status);
for (const email of ['vatandas@demo.waste', 'gorevli@demo.waste']) {
  const r = await fetch(`${base}/admin/dashboard`, { headers: { cookie: await login(email) } });
  console.log(email.split('@')[0], ':', r.status);
}
const r = await fetch(`${base}/admin/dashboard`, { headers: { cookie: await login('yonetici@demo.waste') } });
const body = await r.json();
console.log('yonetici:', r.status, JSON.stringify(body));
