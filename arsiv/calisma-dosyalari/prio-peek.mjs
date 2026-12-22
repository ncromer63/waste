import { readFileSync } from 'node:fs';
const pw = /DEMO_PASSWORD = '([^']+)'/.exec(readFileSync(process.argv[2], 'utf8'))[1];
const base = 'http://127.0.0.1:3001/api/v1';
for (const email of ['gorevli@demo.waste', 'yonetici@demo.waste']) {
  const r = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: pw }) });
  const c = r.headers.get('set-cookie').split(';')[0];
  const rows = await (await fetch(`${base}/operator/collection-priority`, { headers: { cookie: c } })).json();
  console.log(email.split('@')[0], rows.map((x) => `${x.name}: ${x.score} ${x.level}/${x.levelReason} F${x.components?.fill} T${x.components?.wait} E${x.components?.energy} bekleyen=${x.pendingCount} ${x.pendingDeclaredKg}kg v=${x.coefficientVersion}`).join(' | '));
}
