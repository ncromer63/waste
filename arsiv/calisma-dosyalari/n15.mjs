import fs from 'node:fs';
const f = 'backend/src/modules/priority/service.ts';
let s = fs.readFileSync(f, 'utf8');
const re = /\n\/\*\* Cikis semasi sunucu tarafli bir sozlesmedir[^\n]*\nfunction toCollectionPriorityOut\(value: unknown, pointId: string\): CollectionPriorityOut \{\n[\s\S]*?\n\}\n/;
if (!re.test(s)) throw new Error('yardimci yok');
s = s.replace(re, '\n');
s = s.replace("import { collectionPriorityOutSchema, type CollectionPriorityOut } from './schemas.ts';",
  "import { parseOutput } from '../../shared/output.ts';\nimport { collectionPriorityOutSchema, type CollectionPriorityOut } from './schemas.ts';");
let n = 0;
s = s.replace(/return toCollectionPriorityOut\(\n      \{([\s\S]*?)\n      \},\n      point\.id,\n    \);/g, (_m, body) => { n++; return `return parseOutput(collectionPriorityOutSchema, {${body.split('\n').map((l) => l.replace(/^  /, '')).join('\n')}\n    });`; });
if (n !== 2) throw new Error('n=' + n);
fs.writeFileSync(f, s);
