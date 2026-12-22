import fs from 'node:fs';
let f = 'prisma/seed.ts', s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('yok ' + a.slice(0,30)); s = s.replace(a, b); };
rep(`const DEMO_PARTICIPANT_COUNT = 5;`, `// SEED_HISTORY=off: eski davranis (olaylar bugune, katilimci/muhur yok); testler sabit tarihli oldugu icin kullanir.
const SEED_HISTORY = process.env.SEED_HISTORY !== 'off';
const DEMO_PARTICIPANT_COUNT = 5;`);
rep(`          backfillDay: utcDayString(createdAt),`, `          ...(SEED_HISTORY ? { backfillDay: utcDayString(createdAt) } : {}),`);
rep(`  const participantIds = await seedParticipants();
  for (const [i, userId] of participantIds.entries()) {`, `  const participantIds = SEED_HISTORY ? await seedParticipants() : [];
  for (const [i, userId] of participantIds.entries()) {`);
rep(`  await sealUnsealedPastDays(now);`, `  if (SEED_HISTORY) await sealUnsealedPastDays(now);`);
fs.writeFileSync(f, s);
f = 'tests/global-setup.ts'; s = fs.readFileSync(f, 'utf8');
rep(`DATABASE_URL: databaseUrl }`, `DATABASE_URL: databaseUrl, SEED_HISTORY: 'off' }`);
fs.writeFileSync(f, s);
