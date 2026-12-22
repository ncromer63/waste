import fs from 'node:fs';
const f = 'backend/src/modules/priority/service.ts';
let s = fs.readFileSync(f, 'utf8');
s = s.replace(`import type { CollectionPriorityCalculator, PendingTypeLoad } from './types.ts';
`, `import type { CollectionPriorityCalculator, PendingTypeLoad } from './types.ts';

/** Cikis semasi sunucu tarafli bir sozlesmedir: ihlal istemci hatasi (422) degil, 500 olur. */
function toCollectionPriorityOut(value: unknown, pointId: string): CollectionPriorityOut {
  const parsed = collectionPriorityOutSchema.safeParse(value);
  if (!parsed.success) throw new Error(\`collection-priority output invalid: pointId=\${pointId}\`);
  return parsed.data;
}
`);
let n = 0;
s = s.replace(/return collectionPriorityOutSchema\.parse\(\{([\s\S]*?)\n    \}\);/g, (_m, body) => { n++; return `return toCollectionPriorityOut(\n      {${body}\n      },\n      point.id,\n    );`; });
if (n !== 2) throw new Error('parse sayisi ' + n);
fs.writeFileSync(f, s);
const t = 'backend/tests/collection-priority.test.ts';
let u = fs.readFileSync(t, 'utf8');
const old = `      const logged = errSpy.mock.calls.map((c) => JSON.stringify(c)).join('\\n');
      expect(logged).toContain(ids.bozuk!);
      expect(logged).toContain('INVALID_CAPACITY');`;
if (!u.includes(old)) throw new Error('log testi yok');
u = u.replace(old, `      // Tam olarak tek satir: pointId ve kod; hata mesaji ya da kisisel veri yok.
      expect(errSpy.mock.calls).toEqual([[\`collection-priority error: pointId=\${ids.bozuk!} code=INVALID_CAPACITY\`]]);`);
fs.writeFileSync(t, u);
console.log('ok');
