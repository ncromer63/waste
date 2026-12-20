// Bellek ici sahte API (yalnizca DEMO modunda calisir; gercek backend'i taklit eder).
// Tum kayitlar isDemo: true ile isaretlenir. Kisisel veri localStorage'a yazilmaz.

import { ApiError } from './apiError.ts';
import type {
  AdminDashboard,
  CitizenSummary,
  CollectionPoint,
  CollectionPriority,
  Deposit,
  DepositIn,
  DepositStatus,
  LoginIn,
  Methodology,
  PointTransaction,
  PriorityLevel,
  Quality,
  RegisterIn,
  RejectIn,
  ScaleLatest,
  User,
  VerifyIn,
  WasteType,
} from './types.ts';

const DEMO_METHODOLOGY: Methodology = {
  coefficientVersion: 'v1.0-demo',
  climateSource: 'US EPA WARM v16 (Aralık 2023) — Karma Gıda Atığı (kuru AD + olgunlaştırma)',
  note: 'Değerler tahmini potansiyeldir; tesis teslimi doğrulanmadığı için gerçekleşmiş azaltım değildir. Enerji hesabında örnek katsayı kullanılmıştır.',
};

const CO2E_FACTOR_PER_KG = 0.5952479; // (0.50 - (-0.04)) / 0.907185 -> 100 kg => 59.52 kg CO2e
const ENERGY_KWH_PER_KG = 0.84745; // 0.25 * 0.85 * 0.40 * 9.97 -> 100 kg => 84.75 kWh
const QUALITY_MULTIPLIER: Record<Quality, number> = {
  good: 1.2,
  normal: 1.0,
  low: 0.5,
};

interface MockUserRecord extends User {
  password: string;
}

interface MockDepositRecord extends Deposit {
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

// Backend seed'i ile ayni parola (waste-backend/backend/prisma/seed.ts); Canli moda gecince de calisir.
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

let users: MockUserRecord[] = createInitialUsers();
let deposits: MockDepositRecord[] = createInitialDeposits();
let transactions: PointTransaction[] = createInitialTransactions();
let currentUserId: string | null = 'u-citizen';
let seq = 2000;

export function resetMockStore(initialUserId: string | null = 'u-citizen'): void {
  users = createInitialUsers();
  deposits = createInitialDeposits();
  transactions = createInitialTransactions();
  currentUserId = initialUserId;
  seq = 2000;
}

function stripDeposit(d: MockDepositRecord): Deposit {
  const { ownerId: _ownerId, ...rest } = d;
  return { ...rest };
}

function stripUser(u: MockUserRecord): User {
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}

function requireAuth(): MockUserRecord {
  const user = users.find((u) => u.id === currentUserId);
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Bu işlem için oturum açmanız gerekiyor.');
  }
  return user;
}

// Agirlik gercek backend'deki gibi gram hassasiyetinde tutulur.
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

export async function mockRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  // Gercekci ama hizli gecikme yok; testlerde deterministik calisir.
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
    // Sozlesme: kayit oturum acmaz; cookie'yi yalnizca /auth/login ayarlar. Sahte API de ayni davranir.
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
      isDemo: true,
      createdAt: new Date().toISOString(),
      verifiedAt: null,
    };
    deposits = [created, ...deposits];
    return stripDeposit(created) as T;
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
    const points = Math.floor(verifiedKg * target.wasteType.pointFactor * QUALITY_MULTIPLIER[input.quality] + 1e-9);
    const co2eAvoidedKg = round2(verifiedKg * CO2E_FACTOR_PER_KG);
    const energyKwh = round2(verifiedKg * ENERGY_KWH_PER_KG);
    const now = new Date().toISOString();

    target.status = 'VERIFIED';
    target.verifiedWeightKg = verifiedKg;
    target.quality = input.quality;
    target.weightSource = input.weightSource;
    target.points = points;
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
    const summary: CitizenSummary = {
      pointsBalance: verified.reduce((acc, d) => acc + (d.points ?? 0), 0),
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

  throw new ApiError(404, 'NOT_FOUND', `Bilinmeyen uç: ${method} ${pathname}`);
}
