// Demo verisi. Tekrar calistirilinca cift kayit olusturmaz (upsert).
// Demo parolalari sadece yerel demo icindir; gercek ortamda kullanilmaz.
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { loadCoefficients } from '../src/config/coefficients.ts';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'Demo1234!';

const users = [
  { email: 'vatandas@demo.waste', name: 'Demo Vatandas', role: 'CITIZEN' },
  { email: 'gorevli@demo.waste', name: 'Demo Gorevli', role: 'OPERATOR' },
  { email: 'yonetici@demo.waste', name: 'Demo Yonetici', role: 'ADMIN' },
] as const;

async function seedWasteTypes(): Promise<void> {
  const c = loadCoefficients();
  for (const t of c.waste_types) {
    const data = {
      name: t.name,
      pointFactor: t.point_factor,
      ts: t.ts,
      vs: t.vs,
      bmp: t.bmp,
      climateFactorKey: t.climate_factor_key,
    };
    await prisma.wasteType.upsert({ where: { code: t.code }, update: data, create: { code: t.code, ...data } });
  }
}

async function seedUsers(): Promise<Record<string, string>> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const ids: Record<string, string> = {};
  for (const u of users) {
    const row = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, isDemo: true },
      create: { ...u, passwordHash, isDemo: true },
    });
    ids[u.role] = row.id;
  }
  return ids;
}

async function seedPoints(operatorId: string | undefined): Promise<void> {
  const points = [
    { id: 'point-kampus-yemekhane', name: 'Kampus Yemekhane', address: 'Demo kampus', capacityKg: 200 },
    { id: 'point-kafeterya', name: 'Merkez Kafeterya', address: 'Demo kampus', capacityKg: 80 },
  ];
  for (const p of points) {
    await prisma.collectionPoint.upsert({
      where: { id: p.id },
      update: { ...p, operatorId },
      create: { ...p, operatorId },
    });
  }
}

async function main(): Promise<void> {
  await seedWasteTypes();
  const ids = await seedUsers();
  await seedPoints(ids.OPERATOR);
  console.log(`Seed tamam. Demo hesaplar: ${users.map((u) => u.email).join(', ')} / parola: ${DEMO_PASSWORD}`);
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
