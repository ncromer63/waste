import fs from 'node:fs';
const f = 'backend/tests/auth-session-limit.test.ts';
let s = fs.readFileSync(f, 'utf8');
const anchor = `  it('12 giris sonrasi 10 oturum kalir`;
if (!s.includes(anchor)) throw new Error('anchor');
s = s.replace(anchor, `  it('hesap limiti yalniz basarili girisleri sayar: yanlis denemeler hesabi kilitlemez', async () => {
    const app = createApp({ authLoginAccountLimit: 3 });
    const victim = await register(app);
    for (let i = 0; i < 5; i++) {
      const res = await request(app).post(\`\${BASE}/login\`).send({ email: victim.email, password: 'yanlis-parola-1' });
      expect(res.status).toBe(401);
    }
    expect((await login(app, victim.email)).status).toBe(200);
  });

` + anchor);
fs.writeFileSync(f, s);
