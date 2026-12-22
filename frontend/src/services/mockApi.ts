// Bellek ici sahte API (yalnizca DEMO modunda calisir; gercek backend'i taklit eder).
// Tum kayitlar isDemo: true ile isaretlenir. Kisisel veri tarayicida kalici saklanmaz.

import { ApiError } from './apiError.ts';
import {
  GENESIS_PREV_HASH,
  buildMerkleTree,
  computeEventHash,
  computeHmacHex,
} from './ledgerVerify.ts';
import type {
  AdminDashboard,
  CitizenSummary,
  CollectionPoint,
  CollectionPriority,
  Deposit,
  DepositIn,
  DepositStatus,
  EraseIn,
  LedgerEventType,
  LoginIn,
  Loyalty,
  LoyaltyLevel,
  Membership,
  Methodology,
  MyLimits,
  OrgDashboard,
  OrgInvite,
  OrgJoinIn,
  Organization,
  OrganizationIn,
  OrganizationType,
  PointTransaction,
  PriorityLevel,
  PublicStat,
  Quality,
  Receipt,
  ReceiptPage,
  ReceiptSummary,
  RedeemIn,
  Redemption,
  RegisterIn,
  RejectIn,
  RewardOffer,
  ScaleLatest,
  TransparencyDay,
  TransparencySummary,
  User,
  VerifyIn,
  WasteType,
} from './types.ts';

const DEMO_METHODOLOGY: Methodology = {
  coefficientVersion: 'v1.0-demo',
  climateSource: 'US EPA WARM v16 (Aralık 2023) — Karma Gıda Atığı (kuru AD + olgunlaştırma)',
  note: 'Değerler tahmini potansiyeldir; tesis teslimi doğrulanmadığı için gerçekleşmiş azaltım değildir. Enerji hesabında örnek katsayı kullanılmıştır.',
};

const CO2E_FACTOR_PER_KG = 0.5952479;
const ENERGY_KWH_PER_KG = 0.84745;
const QUALITY_MULTIPLIER: Record<Quality, number> = {
  good: 1.2,
  normal: 1.0,
  low: 0.5,
};

// DEMO sinirlari (sunucuda config/coefficients.json limits; burada yalniz taklit).
const DEMO_LIMITS = {
  maxDepositsPerDay: 3,
  maxKgPerDay: 10,
  maxKgPerWeek: 35,
  maxKgPerMonth: 100,
  singleDepositReviewKg: 8,
  minReviewNoteLength: 10,
} as const;

const VOUCHER_VALID_DAYS = 90;
const SUBSCRIBER_REF_PATTERN = /^\d{6,20}$/;
const DEMO_FACE_VALUE_TRY: Record<string, number> = { 'off-gift': 50, 'off-utility': 25 };

const VALID_ORG_TYPES: ReadonlySet<string> = new Set<OrganizationType>([
  'KAMPUS',
  'BELEDIYE',
  'ISLETME',
  'OKUL',
  'APARTMAN',
]);

interface MockUserRecord extends User {
  password: string;
}

interface MockDepositRecord extends Deposit {
  ownerId: string;
}

interface MockLedgerEvent {
  eventId: string;
  ownerId: string;
  seq: number;
  type: LedgerEventType;
  points: number;
  grams: number;
  day: string;
  createdAt: string;
  closed: boolean;
  canonical: string;
  commitment: string;
  hash: string;
  prevHash: string;
  merkleRoot: string | null;
  proof: Receipt['proof'];
}

interface MockInviteRecord {
  orgId: string;
  code: string;
  expiresAt: string;
}

interface MockRedemptionRecord extends Redemption {
  ownerId: string;
}

const WASTE_TYPES: WasteType[] = [
  { id: 'wt-veg', code: 'SEBZE_MEYVE', name: 'Sebze ve Meyve Atığı', pointFactor: 10 },
  { id: 'wt-coffee', code: 'KAHVE_POSASI', name: 'Kahve Posası', pointFactor: 12 },
  { id: 'wt-food', code: 'UYGUN_YEMEK', name: 'Uygun Yemek Atığı', pointFactor: 15 },
];

const COLLECTION_POINTS: CollectionPoint[] = [
  { id: 'cp-yemekhane', name: 'Kampüs Yemekhane', address: 'Merkez Kampüs, A Blok Yanı', capacityKg: 120 },
  { id: 'cp-kutuphane', name: 'Kütüphane Önü', address: 'Merkez Kampüs, Kütüphane Girişi', capacityKg: 80 },
];

// Backend config/public-stats.json ile ayni, birincil kaynaktan dogrulanmis kayitlar (TUIK bulten 54134).
const PUBLIC_STATS: PublicStat[] = [
  {
    key: 'tr_municipal_waste_collected_2024',
    label: "Türkiye'de belediyelerin topladığı atık",
    value: 32300000,
    unit: 'ton/yıl',
    year: 2024,
    source: 'TÜİK, Atık İstatistikleri 2024 (Haber Bülteni 54134, 10.11.2025)',
    sourceUrl: 'https://veriportali.tuik.gov.tr/tr/press/54134',
    retrievedAt: '2026-12-20',
    license: 'TÜİK resmi istatistiği; kaynak gösterilerek kullanılır'
  },
  {
    key: 'tr_municipal_waste_per_capita_2024',
    label: 'Kişi başı günlük toplanan belediye atığı',
    value: 1.09,
    unit: 'kg/kişi/gün',
    year: 2024,
    source: 'TÜİK, Atık İstatistikleri 2024 (Haber Bülteni 54134, 10.11.2025)',
    sourceUrl: 'https://veriportali.tuik.gov.tr/tr/press/54134',
    retrievedAt: '2026-12-20',
    license: 'TÜİK resmi istatistiği; kaynak gösterilerek kullanılır'
  },
  {
    key: 'tr_municipal_waste_to_dumpsites_2024',
    label: 'Belediye çöplüklerine giden toplanan atık payı',
    value: 10.9,
    unit: '%',
    year: 2024,
    source: 'TÜİK, Atık İstatistikleri 2024 (Haber Bülteni 54134, 10.11.2025)',
    sourceUrl: 'https://veriportali.tuik.gov.tr/tr/press/54134',
    retrievedAt: '2026-12-20',
    license: 'TÜİK resmi istatistiği; kaynak gösterilerek kullanılır'
  },
  {
    key: 'tr_compost_recovered_2024',
    label: 'Kompost tesislerinde geri kazanılan atık',
    value: 124000,
    unit: 'ton/yıl',
    year: 2024,
    source: 'TÜİK, Atık İstatistikleri 2024 (Haber Bülteni 54134, 10.11.2025)',
    sourceUrl: 'https://veriportali.tuik.gov.tr/tr/press/54134',
    retrievedAt: '2026-12-20',
    license: 'TÜİK resmi istatistiği; kaynak gösterilerek kullanılır'
  }
];

// Backend seed'i ile ayni parola; Canli moda gecince de calisir.
export const DEMO_PASSWORD = 'Demo1234!';

export const DEMO_ACCOUNTS = [
  { email: 'vatandas@demo.waste', password: DEMO_PASSWORD, role: 'CITIZEN' as const, label: 'Vatandaş (Ayşe Yılmaz)' },
  { email: 'gorevli@demo.waste', password: DEMO_PASSWORD, role: 'OPERATOR' as const, label: 'Görevli (Mehmet Demir)' },
  { email: 'yonetici@demo.waste', password: DEMO_PASSWORD, role: 'ADMIN' as const, label: 'Yönetici (Zeynep Kaya)' },
];

function createInitialUsers(): MockUserRecord[] {
  return [
    { id: 'u-citizen', name: 'Ayşe Yılmaz', email: 'vatandas@demo.waste', password: DEMO_PASSWORD, role: 'CITIZEN' },
    { id: 'u-operator', name: 'Mehmet Demir', email: 'gorevli@demo.waste', password: DEMO_PASSWORD, role: 'OPERATOR' },
    { id: 'u-admin', name: 'Zeynep Kaya', email: 'yonetici@demo.waste', password: DEMO_PASSWORD, role: 'ADMIN' },
  ];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function createInitialDeposits(): MockDepositRecord[] {
  const veg = WASTE_TYPES[0]!;
  const coffee = WASTE_TYPES[1]!;
  const food = WASTE_TYPES[2]!;
  const yemekhane = COLLECTION_POINTS[0]!;
  const kutuphane = COLLECTION_POINTS[1]!;

  return [
    {
      id: 'dep-1001',
      ownerId: 'u-citizen',
      wasteType: veg,
      collectionPoint: yemekhane,
      declaredWeightKg: 4.5,
      verifiedWeightKg: 4.2,
      quality: 'good',
      weightSource: 'SIMULATED',
      status: 'VERIFIED',
      rejectReason: null,
      points: 50,
      co2eAvoidedKg: round2(4.2 * CO2E_FACTOR_PER_KG),
      energyKwh: round2(4.2 * ENERGY_KWH_PER_KG),
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
      isDemo: true,
      createdAt: '2026-12-16T09:15:00.000Z',
      verifiedAt: '2026-12-16T09:22:00.000Z',
    },
    {
      id: 'dep-1002',
      ownerId: 'u-citizen',
      wasteType: coffee,
      collectionPoint: kutuphane,
      declaredWeightKg: 2.0,
      verifiedWeightKg: 1.8,
      quality: 'normal',
      weightSource: 'SIMULATED',
      status: 'VERIFIED',
      rejectReason: null,
      points: 21,
      co2eAvoidedKg: round2(1.8 * CO2E_FACTOR_PER_KG),
      energyKwh: round2(1.8 * ENERGY_KWH_PER_KG),
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
      isDemo: true,
      createdAt: '2026-12-17T13:40:00.000Z',
      verifiedAt: '2026-12-17T13:50:00.000Z',
    },
    {
      id: 'dep-1003',
      ownerId: 'u-citizen',
      wasteType: food,
      collectionPoint: yemekhane,
      declaredWeightKg: 3.5,
      verifiedWeightKg: 3.4,
      quality: 'good',
      weightSource: 'SIMULATED',
      status: 'VERIFIED',
      rejectReason: null,
      points: 61,
      co2eAvoidedKg: round2(3.4 * CO2E_FACTOR_PER_KG),
      energyKwh: round2(3.4 * ENERGY_KWH_PER_KG),
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
      isDemo: true,
      createdAt: '2026-12-18T11:10:00.000Z',
      verifiedAt: '2026-12-18T11:25:00.000Z',
    },
    {
      id: 'dep-1004',
      ownerId: 'u-citizen',
      wasteType: veg,
      collectionPoint: yemekhane,
      declaredWeightKg: 3.0,
      verifiedWeightKg: null,
      quality: null,
      weightSource: null,
      status: 'PENDING',
      rejectReason: null,
      points: null,
      co2eAvoidedKg: null,
      energyKwh: null,
      coefficientVersion: null,
      isDemo: true,
      createdAt: '2026-12-19T15:30:00.000Z',
      verifiedAt: null,
    },
  ];
}

function createInitialTransactions(): PointTransaction[] {
  return [
    { id: 'pt-1', depositId: 'dep-1001', amount: 50, type: 'EARN', createdAt: '2026-12-16T09:22:00.000Z' },
    { id: 'pt-2', depositId: 'dep-1002', amount: 21, type: 'EARN', createdAt: '2026-12-17T13:50:00.000Z' },
    { id: 'pt-3', depositId: 'dep-1003', amount: 61, type: 'EARN', createdAt: '2026-12-18T11:25:00.000Z' },
  ];
}

function createInitialOffers(): RewardOffer[] {
  return [
    {
      id: 'off-cafe',
      partnerName: 'Kampüs Kafe',
      title: 'Sıcak içeceklerde %15 indirim',
      description: 'Kendi termosunuzla geldiğinizde tüm sıcak içeceklerde tek kullanımlık indirim kodu.',
      type: 'DISCOUNT_CODE',
      pointCost: 40,
      stock: 25,
      validUntil: '2027-06-30T23:59:59.000Z',
      enabled: true,
      disabledReason: null,
    },
    {
      id: 'off-bakery',
      partnerName: 'Yerel Ekşi Maya Fırını',
      title: '100 TL alışverişte %10 indirim',
      description: 'Kampüs çevresi anlaşmalı mahalle fırınında geçerli tek kullanımlık indirim kodu.',
      type: 'DISCOUNT_CODE',
      pointCost: 60,
      stock: 12,
      validUntil: '2027-05-31T23:59:59.000Z',
      enabled: true,
      disabledReason: null,
    },
    {
      id: 'off-bike',
      partnerName: 'Pedal Atölyesi',
      title: 'Bisiklet bakımında %20 indirim',
      description: 'Mevsimlik fren, zincir ve lastik bakımında geçerli indirim kodu.',
      type: 'DISCOUNT_CODE',
      pointCost: 150,
      stock: 5,
      validUntil: '2027-08-31T23:59:59.000Z',
      enabled: true,
      disabledReason: null,
    },
    {
      id: 'off-gift',
      partnerName: 'Demo Market',
      title: '50 TL Hediye Çeki',
      description: 'Seçili gıda ve temizlik ürünlerinde geçerli hediye çeki.',
      type: 'GIFT_CARD',
      pointCost: 250,
      stock: 100,
      validUntil: '2027-12-31T23:59:59.000Z',
      enabled: true,
      disabledReason: null,
    },
    {
      id: 'off-utility',
      partnerName: 'Demo Doğal Gaz Dağıtım',
      title: '25 TL Doğal Gaz Fatura İndirimi',
      description: 'Abone numaranıza tanımlanan kupon; dağıtım şirketi kuponu kendi sisteminde faturaya uygular.',
      type: 'UTILITY_BILL',
      pointCost: 500,
      stock: 50,
      validUntil: '2027-12-31T23:59:59.000Z',
      enabled: true,
      disabledReason: null,
    },
  ];
}

function createInitialOrgs(): {
  orgs: Organization[];
  memberships: Array<{ userId: string; orgId: string; role: Membership['role']; joinedAt: string }>;
  invites: MockInviteRecord[];
} {
  const orgKampus: Organization = {
    id: 'org-kampus',
    name: 'Yeşil Kampüs Topluluğu',
    type: 'KAMPUS',
    createdAt: '2026-12-01T09:00:00.000Z',
  };
  const orgBelediye: Organization = {
    id: 'org-belediye',
    name: 'Kadıköy Pilot Mahalle',
    type: 'BELEDIYE',
    createdAt: '2026-12-05T10:30:00.000Z',
  };
  return {
    orgs: [orgKampus, orgBelediye],
    memberships: [
      { userId: 'u-citizen', orgId: orgKampus.id, role: 'ORG_ADMIN', joinedAt: '2026-12-01T09:00:00.000Z' },
    ],
    invites: [
      {
        orgId: orgBelediye.id,
        code: 'BELEDIYE2026',
        expiresAt: '2027-01-31T23:59:59.000Z',
      },
    ],
  };
}

let users: MockUserRecord[] = createInitialUsers();
let deposits: MockDepositRecord[] = createInitialDeposits();
let transactions: PointTransaction[] = createInitialTransactions();
let offers: RewardOffer[] = createInitialOffers();
let redemptions: MockRedemptionRecord[] = [];
let idempotencyMap = new Map<string, { offerId: string; redemption: MockRedemptionRecord }>();
let orgState = createInitialOrgs();
let currentUserId: string | null = 'u-citizen';
let seq = 2000;

let ledgerEvents: MockLedgerEvent[] = [];
let transparencyDays: TransparencyDay[] = [];
let ledgerReadyPromise: Promise<void> | null = null;

/** Gizlilik esigi (sozlesme 0.2.0): 5'ten az farkli katilimci. */
export const PRIVACY_MIN_PARTICIPANTS = 5;

function isBelowPrivacyThreshold(events: ReadonlyArray<{ ownerId: string }>): boolean {
  return new Set(events.map((e) => e.ownerId)).size < PRIVACY_MIN_PARTICIPANTS;
}

/** Defter olayinin isaretli puani: REDEEM/EXPIRE harcamadir, backend gibi negatif doner. */
function signedLedgerPoints(type: LedgerEventType, points: number): number {
  return type === 'REDEEM' || type === 'EXPIRE' ? -Math.abs(points) : points;
}

async function buildInitialLedger(): Promise<void> {
  const seedSpecs: Array<{
    eventId: string;
    ownerId: string;
    type: LedgerEventType;
    grams: number;
    points: number;
    day: string;
    createdAt: string;
    closed: boolean;
    nonce: string;
  }> = [
    {
      eventId: 'evt-0999',
      ownerId: 'u-community-1',
      type: 'EARN',
      grams: 2400,
      points: 24,
      day: '2026-12-15',
      createdAt: '2026-12-15T14:10:00.000Z',
      closed: true,
      nonce: 'n-0999',
    },
    {
      eventId: 'evt-1001',
      ownerId: 'u-citizen',
      type: 'EARN',
      grams: 4200,
      points: 50,
      day: '2026-12-16',
      createdAt: '2026-12-16T09:22:00.000Z',
      closed: true,
      nonce: 'n-1001',
    },
    {
      eventId: 'evt-1001b',
      ownerId: 'u-community-2',
      type: 'EARN',
      grams: 8600,
      points: 92,
      day: '2026-12-16',
      createdAt: '2026-12-16T16:45:00.000Z',
      closed: true,
      nonce: 'n-1001b',
    },
    {
      eventId: 'evt-1002',
      ownerId: 'u-citizen',
      type: 'EARN',
      grams: 1800,
      points: 21,
      day: '2026-12-17',
      createdAt: '2026-12-17T13:50:00.000Z',
      closed: true,
      nonce: 'n-1002',
    },
    {
      eventId: 'evt-1002b',
      ownerId: 'u-community-3',
      type: 'EARN',
      grams: 6100,
      points: 70,
      day: '2026-12-17',
      createdAt: '2026-12-17T15:05:00.000Z',
      closed: true,
      nonce: 'n-1002b',
    },
    {
      eventId: 'evt-1002c',
      ownerId: 'u-community-4',
      type: 'EARN',
      grams: 5300,
      points: 58,
      day: '2026-12-17',
      createdAt: '2026-12-17T18:12:00.000Z',
      closed: true,
      nonce: 'n-1002c',
    },
    {
      eventId: 'evt-1002d',
      ownerId: 'u-community-6',
      type: 'EARN',
      grams: 3900,
      points: 43,
      day: '2026-12-17',
      createdAt: '2026-12-17T19:20:00.000Z',
      closed: true,
      nonce: 'n-1002d',
    },
    {
      eventId: 'evt-1002e',
      ownerId: 'u-community-7',
      type: 'EARN',
      grams: 2700,
      points: 30,
      day: '2026-12-17',
      createdAt: '2026-12-17T20:05:00.000Z',
      closed: true,
      nonce: 'n-1002e',
    },
    {
      eventId: 'evt-1003',
      ownerId: 'u-citizen',
      type: 'EARN',
      grams: 3400,
      points: 61,
      day: '2026-12-18',
      createdAt: '2026-12-18T11:25:00.000Z',
      closed: true,
      nonce: 'n-1003',
    },
    {
      eventId: 'evt-1003b',
      ownerId: 'u-community-5',
      type: 'EARN',
      grams: 10800,
      points: 118,
      day: '2026-12-18',
      createdAt: '2026-12-18T17:30:00.000Z',
      closed: true,
      nonce: 'n-1003b',
    },
    {
      eventId: 'evt-1005',
      ownerId: 'u-citizen',
      type: 'EARN',
      grams: 1500,
      points: 15,
      day: '2026-12-19',
      createdAt: '2026-12-19T16:10:00.000Z',
      closed: false,
      nonce: 'n-1005',
    },
  ];

  const events: MockLedgerEvent[] = [];
  let prevHash = GENESIS_PREV_HASH;
  let eventSeq = 0;

  for (const spec of seedSpecs) {
    eventSeq += 1;
    const canonical = JSON.stringify({
      v: 1,
      eventId: spec.eventId,
      type: spec.type,
      grams: spec.grams,
      points: spec.points,
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
      day: spec.day,
      nonce: spec.nonce,
    });
    const commitment = await computeHmacHex(`demo-key-${spec.ownerId}`, canonical);
    const hash = await computeEventHash(prevHash, eventSeq, spec.type, commitment);
    events.push({
      eventId: spec.eventId,
      ownerId: spec.ownerId,
      seq: eventSeq,
      type: spec.type,
      points: spec.points,
      grams: spec.grams,
      day: spec.day,
      createdAt: spec.createdAt,
      closed: spec.closed,
      canonical,
      commitment,
      hash,
      prevHash,
      merkleRoot: null,
      proof: null,
    });
    prevHash = hash;
  }

  const closedDayOrder = Array.from(new Set(events.filter((e) => e.closed).map((e) => e.day))).sort((a, b) =>
    b.localeCompare(a),
  );
  const builtDays: TransparencyDay[] = [];

  for (const date of closedDayOrder) {
    const dayEvents = events.filter((e) => e.day === date && e.closed);
    if (dayEvents.length === 0) continue;
    const { root, proofs } = await buildMerkleTree(dayEvents.map((e) => e.hash));
    dayEvents.forEach((ev, idx) => {
      ev.merkleRoot = root;
      ev.proof = proofs[idx] ?? [];
    });

    const lastEvent = dayEvents[dayEvents.length - 1]!;
    // Sozlesme: gunde 5'ten az farkli katilimci varsa sayisal toplamlar ve eventCount null (kok ve zincir ucu yayimlanir).
    const suppressed = isBelowPrivacyThreshold(dayEvents);
    const totalKg = round2(dayEvents.reduce((acc, e) => acc + e.grams / 1000, 0));
    const earned = dayEvents.filter((e) => e.type === 'EARN').reduce((acc, e) => acc + e.points, 0);
    // Defterde harcama negatif tutulur; gunluk ozette harcanan puan pozitif buyukluktur.
    const redeemed = dayEvents
      .filter((e) => e.type === 'REDEEM')
      .reduce((acc, e) => acc + Math.abs(e.points), 0);

    builtDays.push({
      date,
      suppressed,
      eventCount: suppressed ? null : dayEvents.length,
      verifiedKg: suppressed ? null : totalKg,
      co2eAvoidedKg: suppressed ? null : round2(totalKg * CO2E_FACTOR_PER_KG),
      energyKwh: suppressed ? null : round2(totalKg * ENERGY_KWH_PER_KG),
      pointsEarned: suppressed ? null : earned,
      pointsRedeemed: suppressed ? null : redeemed,
      merkleRoot: root,
      lastSeq: lastEvent.seq,
      lastHash: lastEvent.hash,
      publishedAt: `${date}T23:59:59.000Z`,
      includesDemoData: true,
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
    });
  }

  ledgerEvents = events;
  transparencyDays = builtDays;
}

function ensureLedgerReady(): Promise<void> {
  if (!ledgerReadyPromise) {
    ledgerReadyPromise = buildInitialLedger();
  }
  return ledgerReadyPromise;
}

export function resetMockStore(initialUserId: string | null = 'u-citizen'): void {
  users = createInitialUsers();
  deposits = createInitialDeposits();
  transactions = createInitialTransactions();
  offers = createInitialOffers();
  redemptions = [];
  idempotencyMap = new Map();
  orgState = createInitialOrgs();
  currentUserId = initialUserId;
  seq = 2000;
  ledgerEvents = [];
  transparencyDays = [];
  ledgerReadyPromise = null;
}

function stripDeposit(d: MockDepositRecord): Deposit {
  const { ownerId: _ownerId, ...rest } = d;
  return { ...rest };
}

function stripUser(u: MockUserRecord): User {
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}

function stripRedemption(r: MockRedemptionRecord): Redemption {
  const { ownerId: _ownerId, ...rest } = r;
  return { ...rest };
}

function requireAuth(): MockUserRecord {
  const user = users.find((u) => u.id === currentUserId);
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Bu işlem için oturum açmanız gerekiyor.');
  }
  return user;
}

const toGrams = (kg: number): number => Math.round(kg * 1000) / 1000;

// Yalniz DEMO modu sahte sunucusu icindir; gercek oncelik hesabi backend'de yapilir.
// Mock PENDING teslimlerden dinamik uretilir; boylece dogrulama/ret sonrasi kart degisir.
function createDemoCollectionPriorities(): CollectionPriority[] {
  return COLLECTION_POINTS.map((point): CollectionPriority => {
    const pending = deposits.filter((d) => d.status === 'PENDING' && d.collectionPoint.id === point.id);
    const pendingCount = pending.length;
    const pendingDeclaredKg = toGrams(pending.reduce((acc, d) => acc + d.declaredWeightKg, 0));
    const oldestPendingAt = pending.reduce<string | null>(
      (oldest, d) => (!oldest || Date.parse(d.createdAt) < Date.parse(oldest) ? d.createdAt : oldest),
      null,
    );
    const score =
      pendingCount === 0 ? 0 : Math.min(100, Math.round((pendingDeclaredKg / point.capacityKg) * 100));
    const level: PriorityLevel =
      pendingCount === 0 ? 'LOW' : score >= 75 ? 'HIGH' : score >= 45 ? 'MEDIUM' : 'LOW';
    const fill =
      pendingCount === 0 ? 0 : Math.min(100, Math.round((pendingDeclaredKg / point.capacityKg) * 1000) / 10);

    return {
      pointId: point.id,
      name: point.name,
      score,
      level,
      levelReason: 'SCORE',
      pendingCount,
      pendingDeclaredKg,
      oldestPendingAt,
      components: { fill, wait: 0, energy: 0 },
      includesDemoData: pending.some((d) => d.isDemo),
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
      basis: 'DECLARED_PENDING',
      error: null,
    };
  }).sort((a, b) => {
    if (a.score !== b.score) {
      if (a.score === null) return 1;
      if (b.score === null) return -1;
      return b.score - a.score;
    }
    if (a.oldestPendingAt !== b.oldestPendingAt) {
      if (a.oldestPendingAt === null) return 1;
      if (b.oldestPendingAt === null) return -1;
      return Date.parse(a.oldestPendingAt) - Date.parse(b.oldestPendingAt);
    }
    return a.name.localeCompare(b.name, 'tr');
  });
}

function validateWeight(weightKg: number): void {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 50) {
    throw new ApiError(422, 'INVALID_WEIGHT', 'Ağırlık 0 ile 50 kg arasında olmalıdır.');
  }
}

const startOfUtcDay = (d: Date): number => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

function computeLimitsForUser(userId: string, now = new Date()): MyLimits {
  const dayStart = startOfUtcDay(now);
  const weekStart = dayStart - ((now.getUTCDay() + 6) % 7) * 86_400_000; // ISO haftasi: Pazartesi
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const mine = deposits.filter((d) => d.ownerId === userId);
  const usedSince = (from: number): number =>
    toGrams(
      mine
        .filter((d) => d.status === 'VERIFIED' && d.verifiedAt && Date.parse(d.verifiedAt) >= from)
        .reduce((acc, d) => acc + (d.pointedKg ?? d.verifiedWeightKg ?? 0), 0),
    );
  const depositsToday = mine.filter(
    (d) => (d.status === 'PENDING' || d.status === 'VERIFIED') && Date.parse(d.createdAt) >= dayStart,
  ).length;
  return {
    day: {
      usedKg: usedSince(dayStart),
      maxKg: DEMO_LIMITS.maxKgPerDay,
      deposits: depositsToday,
      maxDeposits: DEMO_LIMITS.maxDepositsPerDay,
    },
    week: { usedKg: usedSince(weekStart), maxKg: DEMO_LIMITS.maxKgPerWeek },
    month: { usedKg: usedSince(monthStart), maxKg: DEMO_LIMITS.maxKgPerMonth },
    coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
  };
}

export function maskSubscriber(ref: string): string {
  return `${'*'.repeat(Math.max(0, ref.length - 4))}${ref.slice(-4)}`;
}

function computeLoyaltyForUser(userId: string): Loyalty {
  const mine = deposits.filter((d) => d.ownerId === userId && d.status === 'VERIFIED');
  const verifiedKg = toGrams(mine.reduce((acc, d) => acc + (d.verifiedWeightKg ?? 0), 0));
  const earned = mine.reduce((acc, d) => acc + (d.points ?? 0), 0);
  const spent = redemptions.filter((r) => r.ownerId === userId).reduce((acc, r) => acc + r.pointCost, 0);
  const balance = Math.max(0, earned - spent);

  let level: LoyaltyLevel = 'FIDAN';
  let nextLevel: Loyalty['nextLevel'] = 'FILIZ';
  let nextLevelKg: number | null = 10;

  if (verifiedKg >= 200) {
    level = 'ORMAN';
    nextLevel = null;
    nextLevelKg = null;
  } else if (verifiedKg >= 50) {
    level = 'AGAC';
    nextLevel = 'ORMAN';
    nextLevelKg = 200;
  } else if (verifiedKg >= 10) {
    level = 'FILIZ';
    nextLevel = 'AGAC';
    nextLevelKg = 50;
  }

  const expiringPoints = balance > 0 ? Math.min(balance, 20) : 0;

  return {
    balance,
    level,
    nextLevel,
    nextLevelKg,
    verifiedKg,
    expiringPoints,
    expiringAt: expiringPoints > 0 ? '2027-01-14T23:59:59.000Z' : null,
    coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
  };
}

export async function mockRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  const url = new URL(path, 'http://demo.local');
  const pathname = url.pathname;

  if (method === 'GET' && pathname === '/health') {
    return { status: 'ok' } as T;
  }

  if (method === 'POST' && pathname === '/auth/register') {
    const input = body as RegisterIn;
    const name = input?.name?.trim() ?? '';
    const email = input?.email?.trim().toLowerCase() ?? '';
    const password = input?.password ?? '';

    if (name.length < 2 || name.length > 80) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Ad soyad 2 ile 80 karakter arasında olmalıdır.');
    }
    if (!email.includes('@')) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Geçerli bir e-posta adresi girin.');
    }
    if (password.length < 8 || password.length > 128) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Parola en az 8 karakter olmalıdır.');
    }
    if (users.some((u) => u.email === email)) {
      throw new ApiError(409, 'EMAIL_EXISTS', 'Bu e-posta adresi ile kayıtlı bir hesap zaten var.');
    }

    const created: MockUserRecord = {
      id: `u-${++seq}`,
      name,
      email,
      password,
      role: 'CITIZEN',
    };
    users.push(created);
    return stripUser(created) as T;
  }

  if (method === 'POST' && pathname === '/auth/login') {
    const input = body as LoginIn;
    const email = input?.email?.trim().toLowerCase() ?? '';
    const password = input?.password ?? '';
    const found = users.find((u) => u.email === email && u.password === password);
    if (!found) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'E-posta veya parola hatalı.');
    }
    currentUserId = found.id;
    return stripUser(found) as T;
  }

  if (method === 'POST' && pathname === '/auth/logout') {
    currentUserId = null;
    return undefined as T;
  }

  if (method === 'GET' && pathname === '/auth/me') {
    return stripUser(requireAuth()) as T;
  }

  if (method === 'GET' && pathname === '/waste-types') {
    requireAuth();
    return [...WASTE_TYPES] as T;
  }

  if (method === 'GET' && pathname === '/collection-points') {
    requireAuth();
    return [...COLLECTION_POINTS] as T;
  }

  if (method === 'POST' && pathname === '/deposits') {
    const user = requireAuth();
    if (user.role !== 'CITIZEN') {
      throw new ApiError(403, 'FORBIDDEN', 'Teslim talebini yalnızca vatandaş hesapları oluşturabilir.');
    }
    const input = body as DepositIn;
    validateWeight(input?.declaredWeightKg);
    const wasteType = WASTE_TYPES.find((w) => w.id === input?.wasteTypeId);
    const collectionPoint = COLLECTION_POINTS.find((p) => p.id === input?.collectionPointId);
    if (!wasteType || !collectionPoint) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Geçerli bir atık türü ve toplama noktası seçin.');
    }

    const created: MockDepositRecord = {
      id: `dep-${++seq}`,
      ownerId: user.id,
      wasteType,
      collectionPoint,
      declaredWeightKg: toGrams(input.declaredWeightKg),
      verifiedWeightKg: null,
      quality: null,
      weightSource: null,
      status: 'PENDING',
      rejectReason: null,
      points: null,
      co2eAvoidedKg: null,
      energyKwh: null,
      coefficientVersion: null,
      pointedKg: null,
      capped: false,
      isDemo: true,
      createdAt: new Date().toISOString(),
      verifiedAt: null,
    };
    if (computeLimitsForUser(user.id).day.deposits >= DEMO_LIMITS.maxDepositsPerDay) {
      throw new ApiError(
        429,
        'DAILY_DEPOSIT_LIMIT',
        'Günlük teslim sınırına ulaştınız. Yarın yeni teslim oluşturabilirsiniz.',
      );
    }
    deposits = [created, ...deposits];
    return stripDeposit(created) as T;
  }

  if (method === 'GET' && pathname === '/me/limits') {
    const user = requireAuth();
    return computeLimitsForUser(user.id) as T;
  }

  if (method === 'GET' && pathname === '/deposits/me') {
    const user = requireAuth();
    const limitParam = Number(url.searchParams.get('limit') ?? '20');
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 20;
    return deposits
      .filter((d) => d.ownerId === user.id)
      .slice(0, limit)
      .map(stripDeposit) as T;
  }

  const depositDetailMatch = /^\/deposits\/([^/]+)$/.exec(pathname);
  if (method === 'GET' && depositDetailMatch) {
    const user = requireAuth();
    const id = decodeURIComponent(depositDetailMatch[1]!);
    const target = deposits.find((d) => d.id === id);
    if (!target) {
      throw new ApiError(404, 'NOT_FOUND', 'Teslim kaydı bulunamadı.');
    }
    if (user.role === 'CITIZEN' && target.ownerId !== user.id) {
      throw new ApiError(404, 'NOT_FOUND', 'Teslim kaydı bulunamadı.');
    }
    return stripDeposit(target) as T;
  }

  if (method === 'GET' && pathname === '/operator/deposits') {
    const user = requireAuth();
    if (user.role !== 'OPERATOR' && user.role !== 'ADMIN') {
      throw new ApiError(403, 'FORBIDDEN', 'Bu alana yalnızca görevli veya yönetici hesapları erişebilir.');
    }
    const statusFilter = url.searchParams.get('status') as DepositStatus | null;
    const filtered = statusFilter ? deposits.filter((d) => d.status === statusFilter) : deposits;
    return filtered.map(stripDeposit) as T;
  }

  if (method === 'GET' && pathname === '/operator/collection-priority') {
    const user = requireAuth();
    if (user.role !== 'OPERATOR' && user.role !== 'ADMIN') {
      throw new ApiError(403, 'FORBIDDEN', 'Toplama önceliğine yalnızca görevli veya yönetici hesapları erişebilir.');
    }
    return createDemoCollectionPriorities() as T;
  }

  const verifyMatch = /^\/operator\/deposits\/([^/]+)\/verify$/.exec(pathname);
  if (method === 'POST' && verifyMatch) {
    const user = requireAuth();
    if (user.role !== 'OPERATOR' && user.role !== 'ADMIN') {
      throw new ApiError(403, 'FORBIDDEN', 'Doğrulama yetkiniz bulunmuyor.');
    }
    const id = verifyMatch[1]!;
    const target = deposits.find((d) => d.id === id);
    if (!target) {
      throw new ApiError(404, 'NOT_FOUND', 'Teslim kaydı bulunamadı.');
    }
    if (target.status === 'VERIFIED') {
      throw new ApiError(409, 'DEPOSIT_ALREADY_VERIFIED', 'Bu atık teslimi daha önce doğrulanmıştır.');
    }
    if (target.status === 'REJECTED') {
      throw new ApiError(409, 'DEPOSIT_ALREADY_REJECTED', 'Bu atık teslimi daha önce reddedilmiştir.');
    }

    const input = body as VerifyIn;
    validateWeight(input?.verifiedWeightKg);
    if (!input?.quality || !(input.quality in QUALITY_MULTIPLIER)) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Geçerli bir kalite seviyesi seçin.');
    }
    if (!input?.weightSource || !['MANUAL', 'SCALE', 'SIMULATED'].includes(input.weightSource)) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Geçerli bir ağırlık kaynağı seçin.');
    }

    const verifiedKg = toGrams(input.verifiedWeightKg);
    if (verifiedKg > DEMO_LIMITS.singleDepositReviewKg && (input.reviewNote?.trim().length ?? 0) < DEMO_LIMITS.minReviewNoteLength) {
      throw new ApiError(
        422,
        'REVIEW_NOTE_REQUIRED',
        '8 kg üstü teslim için inceleme notu zorunlu (en az 10 karakter).',
      );
    }
    // Puan yalniz kalan haktan verilir; CO2e ve enerji gercek agirliktan hesaplanir.
    const limits = computeLimitsForUser(target.ownerId);
    const remainingKg = Math.max(
      0,
      Math.min(
        limits.day.maxKg - limits.day.usedKg,
        limits.week.maxKg - limits.week.usedKg,
        limits.month.maxKg - limits.month.usedKg,
      ),
    );
    const pointedKg = toGrams(Math.min(verifiedKg, remainingKg));
    const points = Math.floor(pointedKg * target.wasteType.pointFactor * QUALITY_MULTIPLIER[input.quality] + 1e-9);
    const co2eAvoidedKg = round2(verifiedKg * CO2E_FACTOR_PER_KG);
    const energyKwh = round2(verifiedKg * ENERGY_KWH_PER_KG);
    const now = new Date().toISOString();

    target.status = 'VERIFIED';
    target.verifiedWeightKg = verifiedKg;
    target.quality = input.quality;
    target.weightSource = input.weightSource;
    target.points = points;
    target.pointedKg = pointedKg;
    target.capped = pointedKg < verifiedKg;
    target.co2eAvoidedKg = co2eAvoidedKg;
    target.energyKwh = energyKwh;
    target.coefficientVersion = DEMO_METHODOLOGY.coefficientVersion;
    target.verifiedAt = now;

    transactions = [
      {
        id: `pt-${++seq}`,
        depositId: target.id,
        amount: points,
        type: 'EARN',
        createdAt: now,
      },
      ...transactions,
    ];

    return stripDeposit(target) as T;
  }

  const rejectMatch = /^\/operator\/deposits\/([^/]+)\/reject$/.exec(pathname);
  if (method === 'POST' && rejectMatch) {
    const user = requireAuth();
    if (user.role !== 'OPERATOR' && user.role !== 'ADMIN') {
      throw new ApiError(403, 'FORBIDDEN', 'Reddetme yetkiniz bulunmuyor.');
    }
    const id = rejectMatch[1]!;
    const target = deposits.find((d) => d.id === id);
    if (!target) {
      throw new ApiError(404, 'NOT_FOUND', 'Teslim kaydı bulunamadı.');
    }
    if (target.status !== 'PENDING') {
      throw new ApiError(409, 'DEPOSIT_ALREADY_PROCESSED', 'Yalnızca bekleyen teslimler reddedilebilir.');
    }
    const input = body as RejectIn;
    const reason = input?.reason?.trim() ?? '';
    if (reason.length < 3 || reason.length > 300) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Ret gerekçesi en az 3, en fazla 300 karakter olmalıdır.');
    }

    target.status = 'REJECTED';
    target.rejectReason = reason;
    target.points = 0;
    target.co2eAvoidedKg = 0;
    target.energyKwh = 0;
    target.verifiedAt = new Date().toISOString();
    return stripDeposit(target) as T;
  }

  if (method === 'GET' && pathname === '/me/summary') {
    const user = requireAuth();
    const mine = deposits.filter((d) => d.ownerId === user.id);
    const verified = mine.filter((d) => d.status === 'VERIFIED');
    const loyalty = computeLoyaltyForUser(user.id);
    const summary: CitizenSummary = {
      pointsBalance: loyalty.balance,
      verifiedKg: toGrams(verified.reduce((acc, d) => acc + (d.verifiedWeightKg ?? 0), 0)),
      co2eAvoidedKg: round2(verified.reduce((acc, d) => acc + (d.co2eAvoidedKg ?? 0), 0)),
      energyKwh: round2(verified.reduce((acc, d) => acc + (d.energyKwh ?? 0), 0)),
      pendingCount: mine.filter((d) => d.status === 'PENDING').length,
      methodology: DEMO_METHODOLOGY,
    };
    return summary as T;
  }

  if (method === 'GET' && pathname === '/rewards/transactions') {
    const user = requireAuth();
    const myDepositIds = new Set(deposits.filter((d) => d.ownerId === user.id).map((d) => d.id));
    return transactions.filter((t) => myDepositIds.has(t.depositId)) as T;
  }

  if (method === 'GET' && pathname === '/admin/dashboard') {
    const user = requireAuth();
    if (user.role !== 'ADMIN') {
      throw new ApiError(403, 'FORBIDDEN', 'Yönetici paneline yalnızca ADMIN hesabı erişebilir.');
    }
    const verified = deposits.filter((d) => d.status === 'VERIFIED');
    const byWasteType = WASTE_TYPES.map((wt) => ({
      code: wt.code,
      name: wt.name,
      verifiedKg: toGrams(
        verified
          .filter((d) => d.wasteType.id === wt.id)
          .reduce((acc, d) => acc + (d.verifiedWeightKg ?? 0), 0),
      ),
    }));

    const dashboard: AdminDashboard = {
      verifiedKg: toGrams(verified.reduce((acc, d) => acc + (d.verifiedWeightKg ?? 0), 0)),
      co2eAvoidedKg: round2(verified.reduce((acc, d) => acc + (d.co2eAvoidedKg ?? 0), 0)),
      energyKwh: round2(verified.reduce((acc, d) => acc + (d.energyKwh ?? 0), 0)),
      userCount: users.length,
      pendingCount: deposits.filter((d) => d.status === 'PENDING').length,
      byWasteType,
      includesDemoData: deposits.some((d) => d.isDemo),
      methodology: DEMO_METHODOLOGY,
    };
    return dashboard as T;
  }

  if (method === 'GET' && pathname === '/scale/latest') {
    const user = requireAuth();
    if (user.role !== 'OPERATOR' && user.role !== 'ADMIN') {
      throw new ApiError(403, 'FORBIDDEN', 'Tartı okumasına yalnızca görevli erişebilir.');
    }
    const latest: ScaleLatest = {
      weightKg: 2.8,
      receivedAt: new Date().toISOString(),
    };
    return latest as T;
  }

  // --- 0.2.0 (V5) ---

  if (method === 'GET' && pathname === '/transparency/days') {
    await ensureLedgerReady();
    const limitParam = Number(url.searchParams.get('limit') ?? '30');
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 90) : 30;
    return transparencyDays.slice(0, limit) as T;
  }

  const dayMatch = /^\/transparency\/days\/([^/]+)$/.exec(pathname);
  if (method === 'GET' && dayMatch) {
    await ensureLedgerReady();
    const date = decodeURIComponent(dayMatch[1]!);
    const found = transparencyDays.find((d) => d.date === date);
    if (!found) {
      throw new ApiError(404, 'NOT_FOUND', 'Bu tarihe ait yayımlanmış şeffaflık kaydı bulunamadı.');
    }
    return found as T;
  }

  if (method === 'GET' && pathname === '/transparency/summary') {
    await ensureLedgerReady();
    const closedEvents = ledgerEvents.filter((e) => e.closed);
    const totalKg = round2(closedEvents.reduce((acc, e) => acc + e.grams / 1000, 0));
    const latestClosed = closedEvents[closedEvents.length - 1] ?? null;
    // Sozlesme: toplam farkli katilimci 5'ten azsa suppressed=true ve sayilar null (zincir ucu yayimlanir).
    const suppressed = isBelowPrivacyThreshold(closedEvents);
    const summary: TransparencySummary = {
      suppressed,
      days: transparencyDays.length,
      eventCount: suppressed ? null : closedEvents.length,
      verifiedKg: suppressed ? null : totalKg,
      co2eAvoidedKg: suppressed ? null : round2(totalKg * CO2E_FACTOR_PER_KG),
      energyKwh: suppressed ? null : round2(totalKg * ENERGY_KWH_PER_KG),
      lastSeq: latestClosed?.seq ?? null,
      lastHash: latestClosed?.hash ?? null,
      includesDemoData: true,
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
    };
    return summary as T;
  }

  if (method === 'GET' && pathname === '/transparency/stats') {
    return [...PUBLIC_STATS] as T;
  }

  if (method === 'GET' && pathname === '/me/receipts') {
    const user = requireAuth();
    await ensureLedgerReady();
    const limitParam = Number(url.searchParams.get('limit') ?? '20');
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 20;
    const cursor = url.searchParams.get('cursor');

    const mine = ledgerEvents
      .filter((e) => e.ownerId === user.id)
      .slice()
      .sort((a, b) => b.seq - a.seq);

    let startIndex = 0;
    if (cursor) {
      const idx = mine.findIndex((e) => e.eventId === cursor);
      startIndex = idx >= 0 ? idx + 1 : mine.length;
    }

    const slice = mine.slice(startIndex, startIndex + limit);
    const hasMore = startIndex + limit < mine.length;
    const items: ReceiptSummary[] = slice.map((e) => ({
      eventId: e.eventId,
      seq: e.seq,
      type: e.type,
      points: signedLedgerPoints(e.type, e.points),
      createdAt: e.createdAt,
      day: e.day,
      closed: e.closed,
    }));

    const page: ReceiptPage = {
      items,
      nextCursor: hasMore ? slice[slice.length - 1]!.eventId : null,
    };
    return page as T;
  }

  const receiptMatch = /^\/me\/receipts\/([^/]+)$/.exec(pathname);
  if (method === 'GET' && receiptMatch) {
    const user = requireAuth();
    await ensureLedgerReady();
    const eventId = decodeURIComponent(receiptMatch[1]!);
    const ev = ledgerEvents.find((e) => e.eventId === eventId && e.ownerId === user.id);
    if (!ev) {
      throw new ApiError(404, 'NOT_FOUND', 'Makbuz kaydı bulunamadı.');
    }
    const receipt: Receipt = {
      eventId: ev.eventId,
      seq: ev.seq,
      type: ev.type,
      canonical: ev.canonical,
      commitment: ev.commitment,
      hash: ev.hash,
      prevHash: ev.prevHash,
      day: ev.day,
      merkleRoot: ev.merkleRoot,
      proof: ev.proof,
    };
    return receipt as T;
  }

  if (method === 'POST' && pathname === '/me/erase') {
    const user = requireAuth();
    const input = body as EraseIn;
    if (input?.confirm !== 'SIL') {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Silme işlemini onaylamak için SIL yazmalısınız.');
    }
    users = users.filter((u) => u.id !== user.id);
    orgState.memberships = orgState.memberships.filter((m) => m.userId !== user.id);
    currentUserId = null;
    return undefined as T;
  }

  if (method === 'GET' && pathname === '/me/loyalty') {
    const user = requireAuth();
    return computeLoyaltyForUser(user.id) as T;
  }

  if (method === 'POST' && pathname === '/orgs') {
    const user = requireAuth();
    const input = body as OrganizationIn;
    const name = input?.name?.trim() ?? '';
    const type = input?.type;
    if (name.length < 2 || name.length > 120) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Kurum adı 2 ile 120 karakter arasında olmalıdır.');
    }
    if (!type || !VALID_ORG_TYPES.has(type)) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Geçerli bir kurum türü seçin.');
    }
    const now = new Date().toISOString();
    const org: Organization = {
      id: `org-${++seq}`,
      name,
      type,
      createdAt: now,
    };
    orgState.orgs.push(org);
    orgState.memberships.push({ userId: user.id, orgId: org.id, role: 'ORG_ADMIN', joinedAt: now });
    return org as T;
  }

  if (method === 'GET' && pathname === '/orgs/me') {
    const user = requireAuth();
    const list: Membership[] = orgState.memberships
      .filter((m) => m.userId === user.id)
      .map((m) => {
        const organization = orgState.orgs.find((o) => o.id === m.orgId);
        if (!organization) return null;
        return { organization, role: m.role, joinedAt: m.joinedAt };
      })
      .filter((m): m is Membership => m !== null);
    return list as T;
  }

  const orgInviteMatch = /^\/orgs\/([^/]+)\/invites$/.exec(pathname);
  if (method === 'POST' && orgInviteMatch) {
    const user = requireAuth();
    const orgId = decodeURIComponent(orgInviteMatch[1]!);
    const membership = orgState.memberships.find((m) => m.userId === user.id && m.orgId === orgId);
    if (!membership || membership.role !== 'ORG_ADMIN') {
      throw new ApiError(403, 'FORBIDDEN', 'Davet kodu yalnızca kurum yöneticisi tarafından üretilebilir.');
    }
    const code = `WST-${(++seq).toString(36).toUpperCase()}-${Math.floor(1000 + (seq % 8999))}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    orgState.invites.push({ orgId, code, expiresAt });
    const invite: OrgInvite = { code, expiresAt };
    return invite as T;
  }

  if (method === 'POST' && pathname === '/orgs/join') {
    const user = requireAuth();
    const input = body as OrgJoinIn;
    const code = input?.code?.trim() ?? '';
    if (code.length < 8 || code.length > 64) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Davet kodu 8 ile 64 karakter arasında olmalıdır.');
    }
    const invite = orgState.invites.find((i) => i.code.toUpperCase() === code.toUpperCase());
    if (!invite) {
      throw new ApiError(404, 'INVITE_NOT_FOUND', 'Davet kodu bulunamadı veya süresi dolmuş.');
    }
    const existing = orgState.memberships.find((m) => m.userId === user.id && m.orgId === invite.orgId);
    if (existing) {
      throw new ApiError(409, 'ALREADY_MEMBER', 'Bu kuruma zaten üyesiniz.');
    }
    const org = orgState.orgs.find((o) => o.id === invite.orgId);
    if (!org) {
      throw new ApiError(404, 'ORG_NOT_FOUND', 'Kurum bulunamadı.');
    }
    const joinedAt = new Date().toISOString();
    orgState.memberships.push({ userId: user.id, orgId: org.id, role: 'MEMBER', joinedAt });
    const membership: Membership = { organization: org, role: 'MEMBER', joinedAt };
    return membership as T;
  }

  const orgDashMatch = /^\/orgs\/([^/]+)\/dashboard$/.exec(pathname);
  if (method === 'GET' && orgDashMatch) {
    const user = requireAuth();
    const orgId = decodeURIComponent(orgDashMatch[1]!);
    const membership = orgState.memberships.find((m) => m.userId === user.id && m.orgId === orgId);
    const org = orgState.orgs.find((o) => o.id === orgId);
    if (!membership || !org) {
      throw new ApiError(403, 'FORBIDDEN', 'Bu kurumun paneline erişim yetkiniz yok.');
    }
    const actualMembers = orgState.memberships.filter((m) => m.orgId === orgId).length;
    // DEMO senaryosu: Yesil Kampus ornek topluluk olarak 14 uyeli gosterilir; diger kurumlar gercek uye sayisiyla.
    const memberCount = orgId === 'org-kampus' ? Math.max(actualMembers, 14) : actualMembers;
    if (memberCount < PRIVACY_MIN_PARTICIPANTS) {
      // Esik alti: uye siralamasi bos; sozlesmede toplamlar null olamaz, 0 doner ve arayuz gostermez.
      const suppressedDashboard: OrgDashboard = {
        organization: org,
        memberCount,
        verifiedKg: 0,
        co2eAvoidedKg: 0,
        energyKwh: 0,
        points: 0,
        leaderboard: [],
        includesDemoData: true,
        coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
      };
      return suppressedDashboard as T;
    }
    const baseKg = orgId === 'org-kampus' ? 68.4 : 24.8;
    const dashboard: OrgDashboard = {
      organization: org,
      memberCount,
      verifiedKg: baseKg,
      co2eAvoidedKg: round2(baseKg * CO2E_FACTOR_PER_KG),
      energyKwh: round2(baseKg * ENERGY_KWH_PER_KG),
      points: Math.round(baseKg * 11),
      leaderboard: [
        { alias: 'Yeşil Filiz #14', verifiedKg: 14.2 },
        { alias: 'Doğa Dostu #07', verifiedKg: 11.6 },
        { alias: 'Toprak Gönüllüsü #23', verifiedKg: 9.4 },
        { alias: 'Enerji Köprüsü #03', verifiedKg: 7.8 },
      ],
      includesDemoData: true,
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
    };
    return dashboard as T;
  }

  if (method === 'GET' && pathname === '/rewards/offers') {
    return offers.map((o) => ({ ...o })) as T;
  }

  const redeemMatch = /^\/rewards\/offers\/([^/]+)\/redeem$/.exec(pathname);
  if (method === 'POST' && redeemMatch) {
    const user = requireAuth();
    await ensureLedgerReady();
    const offerId = decodeURIComponent(redeemMatch[1]!);
    const input = body as RedeemIn;
    const key = input?.idempotencyKey?.trim() ?? '';
    if (key.length < 8 || key.length > 64) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Geçerli bir işlem anahtarı (idempotencyKey) gerekli.');
    }

    const cacheKey = `${user.id}:${key}`;
    const existing = idempotencyMap.get(cacheKey);
    if (existing) {
      if (existing.offerId !== offerId) {
        throw new ApiError(409, 'IDEMPOTENCY_CONFLICT', 'Aynı işlem anahtarı farklı bir teklif için kullanılamaz.');
      }
      return stripRedemption(existing.redemption) as T;
    }

    const offer = offers.find((o) => o.id === offerId);
    if (!offer) {
      throw new ApiError(404, 'OFFER_NOT_FOUND', 'Ödül teklifi bulunamadı.');
    }
    if (!offer.enabled) {
      throw new ApiError(
        422,
        'OFFER_DISABLED',
        offer.disabledReason ?? 'Bu ödül kategorisi şu anda kullanıma kapalıdır.',
      );
    }
    let subscriberMask: string | null = null;
    if (offer.type === 'UTILITY_BILL') {
      const ref = (input.subscriberRef ?? '').replace(/[\s-]/g, '');
      if (!SUBSCRIBER_REF_PATTERN.test(ref)) {
        throw new ApiError(422, 'VALIDATION_ERROR', 'Abone/tesisat numarası 6-20 rakamdan oluşmalıdır.');
      }
      // Duz numara saklanmaz; yalniz maske tutulur.
      subscriberMask = maskSubscriber(ref);
    }

    if (offer.stock <= 0) {
      throw new ApiError(409, 'OUT_OF_STOCK', 'Bu teklifin stoğu tükenmiştir.');
    }

    const loyalty = computeLoyaltyForUser(user.id);
    if (loyalty.balance < offer.pointCost) {
      throw new ApiError(409, 'INSUFFICIENT_POINTS', 'Bu teklif için yeterli puan bakiyeniz bulunmuyor.');
    }

    offer.stock -= 1;
    const now = new Date().toISOString();
    const day = now.slice(0, 10);
    const eventId = `evt-rdm-${++seq}`;
    const lastEv = ledgerEvents[ledgerEvents.length - 1];
    const nextEventSeq = (lastEv?.seq ?? 0) + 1;
    const prevHash = lastEv?.hash ?? GENESIS_PREV_HASH;
    const canonical = JSON.stringify({
      v: 1,
      eventId,
      type: 'REDEEM',
      grams: 0,
      points: signedLedgerPoints('REDEEM', offer.pointCost),
      coefficientVersion: DEMO_METHODOLOGY.coefficientVersion,
      day,
      nonce: `n-${seq}`,
    });
    const commitment = await computeHmacHex(`demo-key-${user.id}`, canonical);
    const hash = await computeEventHash(prevHash, nextEventSeq, 'REDEEM', commitment);

    ledgerEvents.push({
      eventId,
      ownerId: user.id,
      seq: nextEventSeq,
      type: 'REDEEM',
      points: signedLedgerPoints('REDEEM', offer.pointCost),
      grams: 0,
      day,
      createdAt: now,
      closed: false,
      canonical,
      commitment,
      hash,
      prevHash,
      merkleRoot: null,
      proof: null,
    });

    const record: MockRedemptionRecord = {
      id: `rdm-${seq}`,
      ownerId: user.id,
      offer: { ...offer },
      pointCost: offer.pointCost,
      code: `WASTE-${offer.id.slice(4, 8).toUpperCase()}-${String(seq).slice(-4)}`,
      voucher:
        offer.type === 'DISCOUNT_CODE'
          ? null
          : {
              code: `WASTE-${offer.id.slice(4, 8).toUpperCase()}-${String(seq).slice(-4)}`,
              faceValueTry: DEMO_FACE_VALUE_TRY[offer.id] ?? 0,
              expiresAt: new Date(Date.parse(now) + VOUCHER_VALID_DAYS * 86_400_000).toISOString(),
              subscriberMask,
            },
      createdAt: now,
      eventId,
    };
    redemptions = [record, ...redemptions];
    idempotencyMap.set(cacheKey, { offerId, redemption: record });
    return stripRedemption(record) as T;
  }

  if (method === 'GET' && pathname === '/rewards/redemptions') {
    const user = requireAuth();
    return redemptions.filter((r) => r.ownerId === user.id).map(stripRedemption) as T;
  }

  throw new ApiError(404, 'NOT_FOUND', `Bilinmeyen uç: ${method} ${pathname}`);
}
