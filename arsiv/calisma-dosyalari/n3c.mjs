import fs from 'node:fs';
const f = 'backend/tests/scale.test.ts';
let s = fs.readFileSync(f, 'utf8');
const old = `  it('limit uygulama ornegine ozel: varsayilan uygulama etkilenmez', async () => {
    const res = await post(validBody({ eventId: nextEvent() }));
    expect(res.status).toBe(201);
  });`;
if (!s.includes(old)) throw new Error('yok');
s = s.replace(old, `  it('sayac uygulama ornegine ozel: dolan ornek digerini etkilemez', async () => {
    const { createApp } = await import('../src/app.ts');
    const first = createApp({ scaleDeviceKey: KEY, scaleReadingLimit: 1 });
    const second = createApp({ scaleDeviceKey: KEY, scaleReadingLimit: 1 });
    expect((await post(validBody(), KEY, first)).status).toBe(201);
    expect((await post(validBody(), KEY, first)).status).toBe(429);
    expect((await post(validBody(), KEY, second)).status).toBe(201);
  });`);
fs.writeFileSync(f, s);
