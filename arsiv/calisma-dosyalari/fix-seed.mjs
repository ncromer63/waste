import { readFileSync, writeFileSync } from 'node:fs';
const f = process.argv[2];
let s = readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not unique: ' + a.slice(0, 60)); s = s.replace(a, b); };
// verified: deposit + EARN in one transaction
rep(`    await prisma.deposit.upsert({
      where: { id: item.id },
      update: depositData,
      create: { id: item.id, ...depositData },
    });

    const idempotencyKey`, `    const idempotencyKey`);
rep(`    await prisma.pointTransaction.upsert({
      where: { idempotencyKey },
      update: earnData,
      create: { ...earnData, idempotencyKey },
    });`, `    await prisma.$transaction([
      prisma.deposit.upsert({
        where: { id: item.id },
        update: depositData,
        create: { id: item.id, ...depositData },
      }),
      prisma.pointTransaction.upsert({
        where: { idempotencyKey },
        update: earnData,
        create: { ...earnData, idempotencyKey },
      }),
    ]);`);
// pending: demo verify sonrasi kalan defter kayitlarini sil, sonra PENDING'e dondur
rep(`    await prisma.deposit.upsert({
      where: { id: item.id },
      update: depositData,
      create: { id: item.id, ...depositData },
    });
  }

  return PENDING_DEMO_DEPOSITS.length;`, `    // Demo sirasinda dogrulanmis olabilir: PENDING'e donerken defter kaydi da silinir (bakiye tutarli kalir).
    await prisma.$transaction([
      prisma.pointTransaction.deleteMany({ where: { depositId: item.id } }),
      prisma.deposit.upsert({
        where: { id: item.id },
        update: depositData,
        create: { id: item.id, ...depositData },
      }),
    ]);
  }

  return PENDING_DEMO_DEPOSITS.length;`);
rep("vatandas parolasi: ${DEMO_PASSWORD} / gorevli", "vatandas parolasi: README (yazdirilmadi) / gorevli");
rep("parola: ${DEMO_PASSWORD}`", "parola: README (yazdirilmadi)`");
writeFileSync(f, s);
console.log('ok');
