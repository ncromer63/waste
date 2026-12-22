import fs from 'node:fs';
const f = 'backend/src/modules/auth/routes.ts';
let s = fs.readFileSync(f, 'utf8');
const old = `    options.authLoginAccountLimit ?? AUTH_LOGIN_ACCOUNT_LIMIT,
    loginMessage,
    true,
    loginAccountKey,`;
if (!s.includes(old)) throw new Error('routes');
s = s.replace(old, `    options.authLoginAccountLimit ?? AUTH_LOGIN_ACCOUNT_LIMIT,
    loginMessage,
    false,
    loginAccountKey,`);
fs.writeFileSync(f, s);
const r = 'backend/src/modules/auth/repository.ts';
let t = fs.readFileSync(r, 'utf8');
const oldDel = `      where: { userId: input.userId, expiresAt: { lte: input.revokedAt } },`;
if (!t.includes(oldDel)) throw new Error('repo');
t = t.replace(oldDel, `      // Suresi gecmis ve daha once iptal edilmis oturumlar tabloda birikmez.
      where: { userId: input.userId, OR: [{ expiresAt: { lte: input.revokedAt } }, { revokedAt: { not: null } }] },`);
fs.writeFileSync(r, t);
const tf = 'backend/tests/auth-session-limit.test.ts';
let u = fs.readFileSync(tf, 'utf8');
const oldT = `    expect((await login(app, victim.email)).status).toBe(200);
  });`;
if (!u.includes(oldT)) throw new Error('test');
u = u.replace(oldT, `    // Limiter etkin: yanlislar sayilmadi, 3 basarili giris sonrasi 4. giris 429.
    for (let i = 0; i < 3; i++) expect((await login(app, victim.email)).status).toBe(200);
    expect((await login(app, victim.email)).status).toBe(429);
  });`);
fs.writeFileSync(tf, u);
