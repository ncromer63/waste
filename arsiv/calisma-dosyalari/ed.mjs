import fs from 'node:fs';
const f = 'prisma/seed.ts';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('yok: ' + a.slice(0, 40)); s = s.replace(a, b); };
rep(`import { appendEvent } from '../src/modules/ledger/service.ts';`,
`import { utcDayString } from '../src/modules/ledger/crypto.ts';
import { appendEvent, sealUnsealedPastDays } from '../src/modules/ledger/service.ts';`);
rep(`const SEED_ORG = {`, `// Seffaflik sayfasi icin: her gecmis gunde >=5 farkli katilimci (gizlilik esigi); vatandas + 5 demo katilimci.
const DEMO_PARTICIPANT_COUNT = 5;
const DEMO_PARTICIPANT_DAYS = 7;
const PARTICIPANT_QUALITIES: readonly VerifiedQuality[] = ['good', 'normal', 'low'];

const SEED_ORG = {`);
rep(`  operatorId: string,
  now: Date,
): Promise<VerifiedSeedSummary> {`, `  operatorId: string,
  now: Date,
  deposits: readonly VerifiedDemoSpec[] = VERIFIED_DEMO_DEPOSITS,
): Promise<VerifiedSeedSummary> {`);
rep(`for (const [index, item] of VERIFIED_DEMO_DEPOSITS.entries())`, `for (const [index, item] of deposits.entries())`);
rep(`          isDemo: true,
          points: estimate.points,`, `          isDemo: true,
          backfillDay: utcDayString(createdAt),
          points: estimate.points,`);
rep(`    verifiedCount: VERIFIED_DEMO_DEPOSITS.length,
    earnCount: VERIFIED_DEMO_DEPOSITS.length,`, `    verifiedCount: deposits.length,
    earnCount: deposits.length,`);
rep(`async function seedPoints(`, `/** Gunde 1-3 kg (gunluk 3 teslim / 10 kg / haftalik 35 kg sinirlarinin cok altinda), katilimci basina gunde 1 teslim. */
function participantSpecs(n: number): VerifiedDemoSpec[] {
  const specs: VerifiedDemoSpec[] = [];
  for (let daysAgo = 1; daysAgo <= DEMO_PARTICIPANT_DAYS; daysAgo += 1) {
    specs.push({
      id: \`demo-dep-k\${n}-d\${daysAgo}\`,
      daysAgo,
      hour: 9 + ((n * 2 + daysAgo) % 8),
      minute: (n * 7 + daysAgo * 3) % 60,
      weightKg: 1 + ((n * 3 + daysAgo * 2) % 5) * 0.5,
      quality: PARTICIPANT_QUALITIES[(n + daysAgo) % PARTICIPANT_QUALITIES.length] ?? 'normal',
    });
  }
  return specs;
}

async function seedParticipants(): Promise<string[]> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const ids: string[] = [];
  for (let n = 1; n <= DEMO_PARTICIPANT_COUNT; n += 1) {
    const email = \`demo-katilimci-\${n}@demo.waste\`;
    const name = \`Demo Katilimci \${n}\`;
    const row = await prisma.user.upsert({
      where: { email },
      update: { name, role: 'CITIZEN', passwordHash, isDemo: true },
      create: { email, name, role: 'CITIZEN', passwordHash, isDemo: true },
    });
    ids.push(row.id);
  }
  return ids;
}

async function seedPoints(`);
rep(`  const pendingCount = await seedPendingDeposits`, `  const participantIds = await seedParticipants();
  for (const [i, userId] of participantIds.entries()) {
    const extra = await seedVerifiedDeposits(
      coefficients, activeWasteTypes, userId, operatorId, now, participantSpecs(i + 1),
    );
    verifiedSummary.verifiedCount += extra.verifiedCount;
    verifiedSummary.earnCount += extra.earnCount;
  }
  // Gecmis gunleri muhurle: seffaflik sayfasi (DailyRoot) bos kalmasin.
  await sealUnsealedPastDays(now);
  const pendingCount = await seedPendingDeposits`);
fs.writeFileSync(f, s);
