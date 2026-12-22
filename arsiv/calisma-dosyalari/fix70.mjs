import { readFileSync, writeFileSync } from 'node:fs';
const repo = 'backend/src/modules/admin/repository.ts';
let r = readFileSync(repo, 'utf8');
r = r.replace(
  `  const [verifiedTotals, userCount, pendingCount, groupedWeights, wasteTypes, verifiedDemoCount] =`,
  `  const [verifiedTotals, userCount, pendingCount, groupedWeights, wasteTypes, demoCitizenCount, demoDepositCount] =`,
);
r = r.replace(
  `      prisma.deposit.count({
        where: { status: 'VERIFIED', user: { isDemo: true } },
      }),`,
  `      // Demo bayragi, ayni yanitta sayilan her seye bakar: vatandas sayisi ile VERIFIED/PENDING teslimler.
      prisma.user.count({
        where: { role: 'CITIZEN', isDemo: true },
      }),
      prisma.deposit.count({
        where: { status: { in: ['VERIFIED', 'PENDING'] }, user: { isDemo: true } },
      }),`,
);
r = r.replace(`    includesDemoData: verifiedDemoCount > 0,`, `    includesDemoData: demoCitizenCount > 0 || demoDepositCount > 0,`);
writeFileSync(repo, r);

const t = 'backend/tests/admin-dashboard.test.ts';
let s = readFileSync(t, 'utf8');
s = s.replace(
  `  it('isDemo kullanicinin VERIFIED teslimi varsa true (prisma ile hesaplanan beklenti)', async () => {
    const exp =
      (await prisma.deposit.count({ where: { status: 'VERIFIED', user: { isDemo: true } } })) > 0;`,
  `  it('demo vatandas ya da demo VERIFIED/PENDING teslim varsa true (prisma ile hesaplanan beklenti)', async () => {
    const exp =
      (await prisma.user.count({ where: { role: 'CITIZEN', isDemo: true } })) > 0 ||
      (await prisma.deposit.count({
        where: { status: { in: ['VERIFIED', 'PENDING'] }, user: { isDemo: true } },
      })) > 0;`,
);
s = s.replace(
  `  it('gercek (isDemo=false) kullanicinin PENDING teslimi demo bayragini degistirmez', async () => {
    const before = (await dashboard(adminCookie)).body.includesDemoData;
    const real = await prisma.user.create({
      data: { name: 'Gercek Sentetik', email: 'gercek@test.waste', passwordHash: 'x-not-a-real-hash', role: 'CITIZEN', isDemo: false },
    });
    await prisma.deposit.create({
      data: { userId: real.id, wasteTypeId: wasteTypeIds[0] ?? '', pointId, declaredWeightG: 5_000 },
    });
    expect((await dashboard(adminCookie)).body.includesDemoData).toBe(before);
  });`,
  `  it('seed demo vatandasi userCount icinde sayildigi icin bayrak true', async () => {
    // On kosul: seed demo vatandas olusturur; yoksa test bos gecmesin.
    expect(await prisma.user.count({ where: { role: 'CITIZEN', isDemo: true } })).toBeGreaterThan(0);
    expect((await dashboard(adminCookie)).body.includesDemoData).toBe(true);
  });`,
);
writeFileSync(t, s);
