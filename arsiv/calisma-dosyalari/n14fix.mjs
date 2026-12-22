import fs from 'node:fs';
const r = 'backend/src/shared/rate-limit.ts';
let s = fs.readFileSync(r, 'utf8');
s = s.replace(`  keyGenerator?: Options['keyGenerator'],
) {`, `  keyGenerator?: Options['keyGenerator'],
  skipFailedRequests = false,
) {`).replace(`    skipSuccessfulRequests,
    keyGenerator,`, `    skipSuccessfulRequests,
    skipFailedRequests,
    keyGenerator,`);
if (!s.includes('skipFailedRequests,')) throw new Error('rate-limit');
fs.writeFileSync(r, s);
const f = 'backend/src/modules/auth/routes.ts';
let t = fs.readFileSync(f, 'utf8');
const old = `    loginMessage,
    false,
    loginAccountKey,
  );`;
if (!t.includes(old)) throw new Error('routes');
t = t.replace(old, `    loginMessage,
    false,
    loginAccountKey,
    // Yalniz basarili girisler sayilir: baskasinin e-postasiyla yanlis deneme hesabi kilitleyemez.
    true,
  );`);
fs.writeFileSync(f, t);
