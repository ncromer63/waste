import fs from 'node:fs';
const f = 'backend/src/modules/priority/repository.ts';
let s = fs.readFileSync(f, 'utf8');
s = s.replace('/** Toplama onceligi icin', `/** Transaction icindeki groupBy _count tipini (true | {_all}) sayiya daraltir. */
function countAll(count: unknown): number {
  if (typeof count === 'object' && count !== null && '_all' in count) {
    const value = (count as { _all?: unknown })._all;
    return typeof value === 'number' ? value : 0;
  }
  return 0;
}

/** Toplama onceligi icin`);
s = s.replace('pendingCount: row._count?._all ?? 0,', 'pendingCount: countAll(row._count),');
s = s.replace('.filter((row) => (row._count?._all ?? 0) > 0)', '.filter((row) => countAll(row._count) > 0)');
fs.writeFileSync(f, s);
