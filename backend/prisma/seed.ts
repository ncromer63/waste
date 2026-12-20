// Demo verisi. Tekrar calistirilinca cift kayit olusturmaz (upsert).
// Demo parolalari sadece yerel demo icindir; gercek ortamda kullanilmaz.
import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { loadCoefficients } from '../src/config/coefficients.ts';
import { estimateDeposit } from '../src/engine/index.ts';
import type { Coefficients, Quality } from '../src/engine/index.ts';
import { utcDayString } from '../src/modules/ledger/crypto.ts';
import { appendEvent, sealUnsealedPastDays } from '../src/modules/ledger/service.ts';
import { gToKg, kgToG, kwhToWh, m3ToL } from '../src/shared/units.ts';
import { derivePartnerKey } from '../src/modules/partner/key.ts';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'Demo1234!';
const MIN_STAFF_PASSWORD_LEN = 12;
const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const VERIFY_DELAY_MS = 20 * MS_PER_MINUTE;

// Seffaflik sayfasi icin: her gecmis gunde >=5 farkli katilimci (gizlilik esigi); vatandas + 5 demo katilimci.
// Test kosusu (NODE_ENV=test) eski davranisi kullanir: testler sabit tarihli, bugune yazilan olay ve muhursuz gun bekler.
const SEED_HISTORY = process.env.NODE_ENV !== 'test';
const DEMO_PARTICIPANT_COUNT = 5;
const DEMO_PARTICIPANT_DAYS = 7;
const PARTICIPANT_QUALITIES: readonly VerifiedQuality[] = ['good', 'normal', 'low'];

const SEED_ORG = {
  id: 'org-growtogether-kampus',
  name: 'Growtogether Kampus',
  type: 'KAMPUS',
} as const;

const users = [
  { email: 'vatandas@demo.waste', name: 'Demo Vatandas', role: 'CITIZEN' },
  { email: 'gorevli@demo.waste', name: 'Demo Gorevli', role: 'OPERATOR' },
  { email: 'yonetici@demo.waste', name: 'Demo Yonetici', role: 'ADMIN' },
] as const;

const SEED_POINTS = [
  { id: 'point-kampus-yemekhane', name: 'Kampus Yemekhane', address: 'Demo kampus', capacityKg: 200 },
  { id: 'point-kafeterya', name: 'Merkez Kafeterya', address: 'Demo kampus', capacityKg: 80 },
] as const;

type VerifiedQuality = Exclude<Quality, 'rejected'>;

interface SeededWasteType {
  id: string;
  code: string;
}

interface SeedUserIds {
  citizenId: string;
  operatorId: string;
  adminId: string;
}

interface StaffPasswordConfig {
  password: string;
  fromEnv: boolean;
}

interface VerifiedDemoSpec {
  id: string;
  daysAgo: number;
  hour: number;
  minute: number;
  weightKg: number;
  quality: VerifiedQuality;
}

interface PendingDemoSpec {
  id: string;
  pointId: (typeof SEED_POINTS)[number]['id'];
  wasteTypeCode: string;
  weightKg: number;
  hoursAgo: number;
}

interface VerifiedSeedSummary {
  verifiedCount: number;
  earnCount: number;
  totalPoints: number;
}

// T-61: Son 7 gunde 09:00-18:00 arasi sabit 10 dogrulanmis demo teslimi.
// Gunluk 10 kg / haftalik 35 kg puan sinirini asmayacak sekilde dagitilmistir (ADR-0010).
const VERIFIED_DEMO_DEPOSITS: readonly VerifiedDemoSpec[] = [
  { id: 'demo-dep-v01', daysAgo: 7, hour: 10, minute: 15, weightKg: 2.4, quality: 'good' },
  { id: 'demo-dep-v02', daysAgo: 6, hour: 11, minute: 30, weightKg: 3.1, quality: 'normal' },
  { id: 'demo-dep-v03', daysAgo: 6, hour: 16, minute: 0, weightKg: 1.8, quality: 'good' },
  { id: 'demo-dep-v04', daysAgo: 5, hour: 9, minute: 45, weightKg: 4.2, quality: 'low' },
  { id: 'demo-dep-v05', daysAgo: 4, hour: 13, minute: 20, weightKg: 2.9, quality: 'normal' },
  { id: 'demo-dep-v06', daysAgo: 4, hour: 17, minute: 10, weightKg: 5.0, quality: 'good' },
  { id: 'demo-dep-v07', daysAgo: 3, hour: 10, minute: 40, weightKg: 1.2, quality: 'normal' },
  { id: 'demo-dep-v08', daysAgo: 2, hour: 14, minute: 15, weightKg: 3.7, quality: 'good' },
  { id: 'demo-dep-v09', daysAgo: 3, hour: 15, minute: 30, weightKg: 6.5, quality: 'low' },
  { id: 'demo-dep-v10', daysAgo: 1, hour: 11, minute: 0, weightKg: 2.2, quality: 'normal' },
];

// T-90: Toplama onceligi demosu icin eski tarihli PENDING teslimler.
const PENDING_DEMO_DEPOSITS: readonly PendingDemoSpec[] = [
  { id: 'demo-dep-p01', pointId: 'point-kafeterya', wasteTypeCode: 'FRUIT_VEG', weightKg: 50, hoursAgo: 30 },
  { id: 'demo-dep-p02', pointId: 'point-kafeterya', wasteTypeCode: 'COFFEE', weightKg: 30, hoursAgo: 6 },
  { id: 'demo-dep-p03', pointId: 'point-kampus-yemekhane', wasteTypeCode: 'FRUIT_VEG', weightKg: 3, hoursAgo: 50 },
];

function resolveStaffPassword(): StaffPasswordConfig {
  const candidate = process.env.SEED_STAFF_PASSWORD?.trim() ?? '';
  if (candidate.length >= MIN_STAFF_PASSWORD_LEN) {
    return { password: candidate, fromEnv: true };
  }
  return { password: DEMO_PASSWORD, fromEnv: false };
}

function buildDemoTimestamp(now: Date, daysAgo: number, hour: number, minute: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute, 0, 0);
}

async function seedWasteTypes(coefficients: Coefficients): Promise<SeededWasteType[]> {
  const activeTypes: SeededWasteType[] = [];
  for (const t of coefficients.waste_types) {
    const data = {
      name: t.name,
      pointFactor: t.point_factor,
      ts: t.ts,
      vs: t.vs,
      bmp: t.bmp,
      climateFactorKey: t.climate_factor_key,
    };
    const row = await prisma.wasteType.upsert({
      where: { code: t.code },
      update: data,
      create: { code: t.code, ...data },
    });
    if (row.active) {
      activeTypes.push({ id: row.id, code: row.code });
    }
  }
  return activeTypes;
}

async function seedUsers(staffPassword: StaffPasswordConfig): Promise<SeedUserIds> {
  const citizenHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const staffHash = staffPassword.fromEnv ? await bcrypt.hash(staffPassword.password, 10) : citizenHash;
  const ids: Partial<Record<(typeof users)[number]['role'], string>> = {};

  for (const u of users) {
    const passwordHash = u.role === 'CITIZEN' ? citizenHash : staffHash;
    // Parola/rol yeniden yazilirken eski oturumlar ayni islemde iptal edilir (eski parolayla acilmis cookie gecersiz kalir).
    const row = await prisma.$transaction(async (tx) => {
      const user = await tx.user.upsert({
        where: { email: u.email },
        update: { name: u.name, role: u.role, passwordHash, isDemo: true },
        create: { ...u, passwordHash, isDemo: true },
      });
      await tx.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return user;
    });
    ids[u.role] = row.id;
  }

  if (!ids.CITIZEN || !ids.OPERATOR || !ids.ADMIN) {
    throw new Error('Demo kullanicilari olusturulamadi.');
  }
  return { citizenId: ids.CITIZEN, operatorId: ids.OPERATOR, adminId: ids.ADMIN };
}

/** Gunde 1-3 kg (gunluk 3 teslim / 10 kg / haftalik 35 kg sinirlarinin cok altinda), katilimci basina gunde 1 teslim. */
function participantSpecs(n: number): VerifiedDemoSpec[] {
  const specs: VerifiedDemoSpec[] = [];
  for (let daysAgo = 1; daysAgo <= DEMO_PARTICIPANT_DAYS; daysAgo += 1) {
    specs.push({
      id: `demo-dep-k${n}-d${daysAgo}`,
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
    const email = `demo-katilimci-${n}@demo.waste`;
    const name = `Demo Katilimci ${n}`;
    const row = await prisma.user.upsert({
      where: { email },
      update: { name, role: 'CITIZEN', passwordHash, isDemo: true },
      create: { email, name, role: 'CITIZEN', passwordHash, isDemo: true },
    });
    ids.push(row.id);
  }
  return ids;
}

async function seedPoints(operatorId: string): Promise<void> {
  for (const p of SEED_POINTS) {
    await prisma.collectionPoint.upsert({
      where: { id: p.id },
      update: { ...p, operatorId },
      create: { ...p, operatorId },
    });
  }
}

async function seedVerifiedDeposits(
  coefficients: Coefficients,
  activeWasteTypes: readonly SeededWasteType[],
  citizenId: string,
  operatorId: string,
  now: Date,
  deposits: readonly VerifiedDemoSpec[] = VERIFIED_DEMO_DEPOSITS,
): Promise<VerifiedSeedSummary> {
  const fallbackType = activeWasteTypes[0];
  if (!fallbackType) {
    throw new Error('Aktif atik turu bulunamadi.');
  }

  let totalPoints = 0;
  for (const [index, item] of deposits.entries()) {
    const wasteType = activeWasteTypes[index % activeWasteTypes.length] ?? fallbackType;
    const point = SEED_POINTS[index % SEED_POINTS.length] ?? SEED_POINTS[0];
    const weightG = kgToG(item.weightKg);
    const savedWeightKg = gToKg(weightG);
    const estimate = estimateDeposit(coefficients, wasteType.code, savedWeightKg, item.quality);
    const createdAt = buildDemoTimestamp(now, item.daysAgo, item.hour, item.minute);
    const verifiedAt = new Date(createdAt.getTime() + VERIFY_DELAY_MS);

    const depositData = {
      userId: citizenId,
      wasteTypeId: wasteType.id,
      pointId: point.id,
      declaredWeightG: weightG,
      verifiedWeightG: weightG,
      pointedWeightG: kgToG(estimate.pointedKg),
      quality: item.quality,
      weightSource: 'SIMULATED',
      status: 'VERIFIED',
      rejectReason: null,
      points: estimate.points,
      co2eAvoidedG: kgToG(estimate.co2eAvoidedKg),
      methaneL: m3ToL(estimate.methaneM3),
      energyWh: kwhToWh(estimate.energyKwh),
      coefficientVersion: estimate.coefficientVersion,
      verifiedById: operatorId,
      isDemo: true,
      createdAt,
      verifiedAt,
    };

    const idempotencyKey = `deposit:${item.id}:earn`;
    const earnData = {
      userId: citizenId,
      depositId: item.id,
      amount: estimate.points,
      type: 'EARN',
      createdAt: verifiedAt,
    };

    await prisma.$transaction(async (tx) => {
      await tx.deposit.upsert({
        where: { id: item.id },
        update: depositData,
        create: { id: item.id, ...depositData },
      });
      const existingTx = await tx.pointTransaction.findUnique({
        where: { idempotencyKey },
        select: { id: true, ledgerSeq: true },
      });
      let ledgerSeq = existingTx?.ledgerSeq ?? null;
      if (ledgerSeq === null) {
        const event = await appendEvent(tx, {
          userId: citizenId,
          type: 'EARN',
          co2eAvoidedG: depositData.co2eAvoidedG,
          energyWh: depositData.energyWh,
          isDemo: true,
          ...(SEED_HISTORY ? { backfillDay: utcDayString(createdAt) } : {}),
          points: estimate.points,
          grams: weightG,
          coefficientVersion: estimate.coefficientVersion,
        });
        ledgerSeq = event.seq;
      }
      await tx.pointTransaction.upsert({
        where: { idempotencyKey },
        update: { ...earnData, ledgerSeq },
        create: { ...earnData, idempotencyKey, ledgerSeq },
      });
    });

    totalPoints += estimate.points;
  }

  return {
    verifiedCount: deposits.length,
    earnCount: deposits.length,
    totalPoints,
  };
}

async function seedPendingDeposits(
  activeWasteTypes: readonly SeededWasteType[],
  citizenId: string,
  now: Date,
): Promise<number> {
  const fallbackType = activeWasteTypes[0];
  if (!fallbackType) {
    throw new Error('Aktif atik turu bulunamadi.');
  }
  const wasteTypeByCode = new Map(activeWasteTypes.map((t) => [t.code, t]));

  for (const item of PENDING_DEMO_DEPOSITS) {
    const wasteType = wasteTypeByCode.get(item.wasteTypeCode) ?? fallbackType;
    const createdAt = new Date(now.getTime() - item.hoursAgo * MS_PER_HOUR);
    const depositData = {
      userId: citizenId,
      wasteTypeId: wasteType.id,
      pointId: item.pointId,
      declaredWeightG: kgToG(item.weightKg),
      verifiedWeightG: null,
      quality: null,
      weightSource: null,
      status: 'PENDING',
      rejectReason: null,
      points: null,
      co2eAvoidedG: null,
      methaneL: null,
      energyWh: null,
      coefficientVersion: null,
      verifiedById: null,
      isDemo: true,
      createdAt,
      verifiedAt: null,
    };

    // Demo sirasinda dogrulanmis olabilir: PENDING'e donerken defter kaydi da silinir (bakiye tutarli kalir).
    await prisma.$transaction([
      prisma.pointTransaction.deleteMany({ where: { depositId: item.id } }),
      prisma.deposit.upsert({
        where: { id: item.id },
        update: depositData,
        create: { id: item.id, ...depositData },
      }),
    ]);
  }

  return PENDING_DEMO_DEPOSITS.length;
}

const DEMO_PARTNERS = [
  { id: 'partner-demo-market', name: 'Demo Market', type: 'GIFT_CARD' },
  { id: 'partner-demo-dogalgaz', name: 'Demo Doğal Gaz Dağıtım', type: 'UTILITY_BILL' },
] as const;

/**
 * Partner anahtari PARTNER_DEMO_KEY'den HKDF(demoKey, partnerId) ile partner basina ayri turetilir;
 * DB'ye yalniz SHA-256 ozeti yazilir, anahtar loga yazilmaz (hesaplamak icin: scripts/partner-key.mjs).
 */
async function seedPartners(): Promise<void> {
  const demoKey = process.env.PARTNER_DEMO_KEY?.trim();
  for (const partner of DEMO_PARTNERS) {
    await prisma.partner.upsert({
      where: { id: partner.id },
      update: { name: partner.name, type: partner.type },
      create: partner,
    });
    if (!demoKey) continue;
    const keyHash = createHash('sha256').update(derivePartnerKey(demoKey, partner.id), 'utf8').digest('hex');
    await prisma.partnerKey.upsert({
      where: { partnerId_keyHash: { partnerId: partner.id, keyHash } },
      update: { revokedAt: null },
      create: { partnerId: partner.id, keyHash },
    });
  }
  if (!demoKey) console.warn('PARTNER_DEMO_KEY bos: partner anahtari uretilmedi, /partner/vouchers/redeem 503 doner.');
}

async function seedRewardOffers(now: Date): Promise<number> {
  await seedPartners();
  const validUntil = new Date(now.getTime() + 180 * MS_PER_DAY);
  const offers = [
    {
      id: 'offer-kampus-kafeterya-10',
      partnerName: 'Growtogether Kafeterya',
      title: 'Kampüs kafeterya %10 indirim',
      description: 'Kampüs kafeteryasında tek kullanımlık %10 indirim kodu (DEMO).',
      type: 'DISCOUNT_CODE',
      pointCost: 300,
      stock: 100,
      validUntil,
      enabled: true,
      disabledReason: null,
    },
    {
      id: 'offer-hediye-ceki',
      partnerName: 'Demo Market',
      title: 'Yeşil market hediye çeki (50 TL)',
      description: 'Demo Market kasasında geçerli 50 TL hediye çeki kuponu (DEMO). Kupon partnerde doğrulanır; WASTE nakit ödemez.',
      type: 'GIFT_CARD',
      pointCost: 500,
      stock: 50,
      validUntil,
      enabled: true,
      disabledReason: null,
      partnerId: 'partner-demo-market',
      faceValueTry: 50,
    },
    {
      id: 'offer-dogalgaz-faturasi',
      partnerName: 'Demo Doğal Gaz Dağıtım',
      title: 'Doğal gaz faturası indirimi (25 TL)',
      description: 'Abone numaranla 25 TL fatura indirimi kuponu (DEMO). İndirim dağıtım şirketinin kendi sisteminde uygulanır; WASTE fatura üzerinde işlem yapmaz.',
      type: 'UTILITY_BILL',
      pointCost: 1000,
      stock: 25,
      validUntil,
      enabled: true,
      disabledReason: null,
      partnerId: 'partner-demo-dogalgaz',
      faceValueTry: 25,
    },
  ] as const;

  for (const offer of offers) {
    const { id, ...data } = offer;
    await prisma.rewardOffer.upsert({
      where: { id },
      update: data,
      create: { id, ...data },
    });
  }
  return offers.length;
}

async function seedOrganizations(citizenId: string, now: Date): Promise<void> {
  const joinedAt = new Date(now.getTime() - 10 * MS_PER_DAY);
  await prisma.organization.upsert({
    where: { id: SEED_ORG.id },
    update: { name: SEED_ORG.name, type: SEED_ORG.type },
    create: { ...SEED_ORG, createdAt: joinedAt },
  });
  await prisma.membership.upsert({
    where: { userId_orgId: { userId: citizenId, orgId: SEED_ORG.id } },
    update: { role: 'ORG_ADMIN' },
    create: {
      userId: citizenId,
      orgId: SEED_ORG.id,
      role: 'ORG_ADMIN',
      alias: 'Fidan-1001',
      joinedAt,
    },
  });
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed uretimde calismaz.');
  }

  const now = new Date();
  const coefficients = loadCoefficients();
  const staffPassword = resolveStaffPassword();

  const activeWasteTypes = await seedWasteTypes(coefficients);
  const { citizenId, operatorId } = await seedUsers(staffPassword);
  await seedPoints(operatorId);

  const verifiedSummary = await seedVerifiedDeposits(
    coefficients,
    activeWasteTypes,
    citizenId,
    operatorId,
    now,
  );
  const participantIds = SEED_HISTORY ? await seedParticipants() : [];
  for (const [i, userId] of participantIds.entries()) {
    const extra = await seedVerifiedDeposits(
      coefficients, activeWasteTypes, userId, operatorId, now, participantSpecs(i + 1),
    );
    verifiedSummary.verifiedCount += extra.verifiedCount;
    verifiedSummary.earnCount += extra.earnCount;
  }
  // Gecmis gunleri muhurle: seffaflik sayfasi (DailyRoot) bos kalmasin.
  if (SEED_HISTORY) await sealUnsealedPastDays(now);
  const pendingCount = await seedPendingDeposits(activeWasteTypes, citizenId, now);
  const offerCount = await seedRewardOffers(now);
  await seedOrganizations(citizenId, now);

  const emails = users.map((u) => u.email).join(', ');
  if (staffPassword.fromEnv) {
    console.log(
      `Seed tamam. Demo hesaplar: ${emails} / vatandas parolasi: README (yazdirilmadi) / gorevli/yonetici parolasi: SEED_STAFF_PASSWORD (yazdirilmadi)`,
    );
  } else {
    console.log(`Seed tamam. Demo hesaplar: ${emails} / parola: README (yazdirilmadi)`);
  }
  console.log(
    `Demo ozet: ${verifiedSummary.verifiedCount} VERIFIED, ${pendingCount} PENDING, ${verifiedSummary.earnCount} EARN, ${offerCount} RewardOffer, 1 Organization, toplam puan: ${verifiedSummary.totalPoints}`,
  );
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
