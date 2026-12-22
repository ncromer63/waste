import { readFileSync, writeFileSync } from 'node:fs';
const root = process.argv[2];
function edit(path, pairs) {
  const p = `${root}/${path}`;
  let s = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (!s.includes(a)) throw new Error(`${path}: bulunamadi: ${a.slice(0, 70)}`);
    s = s.replace(a, b);
  }
  writeFileSync(p, s);
}
edit('backend/src/app.ts', [[
  "  // X-Forwarded-For icin yalniz loopback proxy'lerine guven.\n  app.set('trust proxy', 'loopback');\n",
  "  // trust proxy bilerek kapali: Vite proxy'si (xfwd yok) istemcinin X-Forwarded-For basligini\n  // oldugu gibi iletir; guvenmek limit atlatmaya yol acar (security-auditor N-9).\n",
]]);
edit('backend/src/modules/auth/routes.ts', [
  ["  const email = body.email.trim().toLowerCase();\n  // 7.5.1'de ipKeyGenerator yok; IP, Express'in proxy ayarindan gelir.\n  return email ? JSON.stringify([ip, email]) : ip;",
   "  const email = body.email.trim().toLowerCase();\n  // Gecerli e-posta en fazla 254 karakter; daha uzunu anahtara alinmaz (limit bellegini sisirmesin).\n  return email && email.length <= EMAIL_KEY_MAX ? JSON.stringify([ip, email]) : ip;"],
  ["function loginKey(req: Request): string {", "const EMAIL_KEY_MAX = 254;\n\nfunction loginKey(req: Request): string {"],
]);
edit('backend/tests/auth-limit.test.ts', [[
  "  it('farkli istemci IP si ayni e-postaya ayri sayac kullanir', async () => {",
  "  it('uydurulmus X-Forwarded-For yeni sayac acmaz (trust proxy kapali)', async () => {",
], [
  "    expect((await login(app, email, WRONG, '10.0.0.2')).status).toBe(401);\n  });",
  "    // Baslik degistirmek limiti atlatmamali.\n    expect((await login(app, email, WRONG, '10.0.0.2')).status).toBe(429);\n  });\n\n  it('254 karakterden uzun e-posta ayri sayac acmaz, IP sayacina duser', async () => {\n    const app = createApp({ authLoginLimit: 2, authLoginIpLimit: 100 });\n    for (let i = 0; i < 2; i++) {\n      expect((await login(app, `${'x'.repeat(300 + i)}@x.waste`, WRONG)).status).not.toBe(429);\n    }\n    expect((await login(app, `${'y'.repeat(400)}@x.waste`, WRONG)).status).toBe(429);\n  });",
]]);
console.log('ok');
