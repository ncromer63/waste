import fs from 'node:fs';
const f = 'backend/src/modules/priority/service.ts';
let s = fs.readFileSync(f, 'utf8');
// Elle girinti: toCollectionPriorityOut({ ... }) govdesini 2 bosluk iceri al.
s = s.replace(/return toCollectionPriorityOut\(\n      \{\n([\s\S]*?)\n      \},\n      point\.id,\n    \);/g, (_m, body) =>
  `return toCollectionPriorityOut(\n      {\n${body.split('\n').map((l) => '  ' + l).join('\n')}\n      },\n      point.id,\n    );`);
fs.writeFileSync(f, s);
const t = 'backend/tests/collection-priority.test.ts';
let u = fs.readFileSync(t, 'utf8');
const anchor = `  it('EngineError disi hata yutulmaz: 500', async () => {`;
u = u.replace(anchor, `  it('hesap gecersiz sonuc donerse (score 150) 500, 422 degil', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      app = createApp({
        collectionPriorityCalculator: () => ({
          score: 150,
          level: 'HIGH',
          levelReason: 'SCORE',
          components: { fill: 0, wait: 0, energy: 0 },
          coefficientVersion: 'test-v',
        }),
        clock: () => NOW,
      });
      const res = await get(opACookie);
      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_ERROR');
    } finally {
      errSpy.mockRestore();
    }
  });

` + anchor);
fs.writeFileSync(t, u);
