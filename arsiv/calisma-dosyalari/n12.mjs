import fs from 'node:fs';
const files = {
  'backend/src/modules/admin/service.ts': '../../shared/output.ts',
  'backend/src/modules/rewards/service.ts': '../../shared/output.ts',
  'backend/src/modules/scale/service.ts': '../../shared/output.ts',
  'backend/src/modules/waste/service.ts': '../../shared/output.ts',
  'backend/src/shared/methodology.ts': './output.ts',
};
let total = 0;
for (const [f, imp] of Object.entries(files)) {
  let s = fs.readFileSync(f, 'utf8');
  let n = 0;
  s = s.replace(/\b(\w+OutSchema)\.parse\(/g, (_m, name) => { n++; return `parseOutput(${name}, `; });
  // ilk import satirindan sonra ekle
  const lines = s.split('\n');
  let last = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i].startsWith('import ') || (last >= 0 && i === last + 1 && /^\s/.test(lines[i]))) last = i; else if (last >= 0 && !lines[i].startsWith('import ') && !/^[ }]/.test(lines[i])) break;
  // basit: tum importlarin bittigi yeri bul (from ... ; ile biten son satir)
  let end = 0;
  for (let i = 0; i < lines.length; i++) { if (/from '.*';$/.test(lines[i])) end = i; if (/^(export|const|function|let|\/\*\*)/.test(lines[i])) break; }
  lines.splice(end + 1, 0, `import { parseOutput } from '${imp}';`);
  fs.writeFileSync(f, lines.join('\n'));
  console.log(f, n); total += n;
}
console.log('toplam', total);
