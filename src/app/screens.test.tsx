import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { isDemoDeposit } from '../components/ui/Badges.tsx';
import { AdminDashboardContent } from '../features/admin/AdminDashboardPage.tsx';
import { ImpactSummary } from '../features/citizen/CitizenDashboardPage.tsx';
import { CollectionPriorityCard, verifiedMessage } from '../features/operator/OperatorPage.tsx';
import type { AdminDashboard, CitizenSummary, CollectionPriority, Deposit, Role } from '../services/types.ts';
import { AppRoutes } from './App.tsx';
import { AuthContext, type AuthContextValue } from './AuthContext.tsx';

const userWith = (role: Role) => ({ id: 'u', name: 'Ada', email: 'a@b.c', role });

const fail = async () => {
  throw new Error('testte cagrilmamali');
};

function renderAt(path: string, auth: Partial<AuthContextValue> = {}) {
  const value: AuthContextValue = {
    user: null,
    loading: false,
    error: null,
    mode: 'live',
    login: fail,
    register: fail,
    logout: fail,
    refreshUser: fail,
    switchMode: fail,
    ...auth,
  };
  return renderToStaticMarkup(
    <AuthContext value={value}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthContext>,
  );
}

const NO_ACCESS = 'Bu sayfaya erişim yetkiniz yok';

const verified: Deposit = {
  id: 'd1',
  wasteType: { id: 'w', code: 'FRUIT_VEG', name: 'Sebze ve meyve atığı', pointFactor: 10 },
  collectionPoint: { id: 'p', name: 'Kampüs Yemekhane', capacityKg: 200 },
  declaredWeightKg: 3,
  verifiedWeightKg: 2.8,
  weightSource: 'MANUAL',
  status: 'VERIFIED',
  points: 33,
  co2eAvoidedKg: 1.6667,
  isDemo: false,
  createdAt: '2026-12-19T10:00:00.000Z',
};

describe('yetki (U-07)', () => {
  it.each<[string, Role]>([
    ['/gorevli', 'CITIZEN'],
    ['/yonetim', 'CITIZEN'],
    ['/yonetim', 'OPERATOR'],
    ['/vatandas', 'OPERATOR'],
    ['/teslim', 'ADMIN'],
  ])('%s sayfasi %s rolune kapali', (path, role) => {
    expect(renderAt(path, { user: userWith(role) })).toContain(NO_ACCESS);
  });

  it.each<[string, Role, string]>([
    ['/vatandas', 'CITIZEN', 'Merhaba, Ada'],
    ['/teslim', 'CITIZEN', 'Yenilebilir gıdayı atık olarak teslim etmeyin'],
    ['/gorevli', 'OPERATOR', 'Görevli Doğrulama Paneli'],
    ['/gorevli', 'ADMIN', 'Görevli Doğrulama Paneli'],
    ['/yonetim', 'ADMIN', 'Yönetici Paneli'],
  ])('%s sayfasi %s rolune acik', (path, role, text) => {
    const html = renderAt(path, { user: userWith(role) });
    expect(html).toContain(text);
    expect(html).not.toContain(NO_ACCESS);
  });

  it.each(['/vatandas', '/teslim', '/gorevli', '/yonetim'])('%s oturumsuz acilmaz', (path) => {
    expect(renderAt(path)).toContain('Önce oturum açmanız gerekiyor');
  });

  it('sunucuya ulasilamazsa cikis yapilmis gibi davranmaz', () => {
    const html = renderAt('/vatandas', { error: 'Sunucuya ulaşılamıyor.' });
    expect(html).toContain('Sunucuya ulaşılamıyor.');
    expect(html).toContain('Tekrar dene');
    expect(html).not.toContain(NO_ACCESS);
  });

  it('KVKK oturumsuz acilir, bilinmeyen adres bos kalmaz', () => {
    expect(renderAt('/kvkk')).toContain('KVKK Aydınlatma Metni');
    expect(renderAt('/yok')).toContain('Sayfa bulunamadı');
  });

  it('DEMO modu her ekranda yazar, canli modda yazmaz', () => {
    expect(renderAt('/giris', { mode: 'demo' })).toContain('DEMO MODU');
    expect(renderAt('/giris')).not.toContain('DEMO MODU');
  });
});

describe('vatandas ozeti (T-50, U-05)', () => {
  const summary: CitizenSummary = {
    pointsBalance: 33,
    verifiedKg: 2.8,
    co2eAvoidedKg: 1.6667,
    energyKwh: 2.373,
    pendingCount: 2,
    methodology: { coefficientVersion: '2026-12-19.1', climateSource: 'US EPA WARM v16', note: 'Sınırlama notu' },
  };
  const html = renderToStaticMarkup(<ImpactSummary summary={summary} />);

  it('sunucu degerlerini Turkce bicimle gosterir', () => {
    for (const text of ['1,67 kg CO₂e', '33 WP', '2,8 kg', '2,4 kWh']) expect(html).toContain(text);
  });
  it('tahmini oldugunu, kaynagi ve puanin parasal degeri olmadigini yazar', () => {
    for (const text of ['Tahmini Potansiyel', 'US EPA WARM v16', '2026-12-19.1', 'parasal değeri yoktur', 'Sınırlama notu']) {
      expect(html).toContain(text);
    }
  });
  it('en buyuk sayi CO2e', () => {
    expect(html).toMatch(/text-4xl[^>]*>1,67 kg CO₂e/);
    expect(html.match(/text-4xl/g)).toHaveLength(1);
  });
});

describe('DEMO etiketi (T-52)', () => {
  it('demo kaydi ve simule agirlik demo sayilir', () => {
    expect(isDemoDeposit(verified)).toBe(false);
    expect(isDemoDeposit({ ...verified, isDemo: true })).toBe(true);
    expect(isDemoDeposit({ ...verified, weightSource: 'SIMULATED' })).toBe(true);
  });
});

describe('gorevli sonuc mesaji (T-22)', () => {
  it('sunucu degerlerini yazar', () => {
    expect(verifiedMessage(verified)).toBe('Teslim doğrulandı: 2,8 kg · 33 WP · önlenen emisyon tahmini 1,67 kg CO₂e');
  });
  it('hesap gelmediyse uydurmaz', () => {
    expect(verifiedMessage({ ...verified, points: null, co2eAvoidedKg: undefined })).toBe('Teslim doğrulandı: 2,8 kg');
  });
});

describe('toplama onceligi (T-71)', () => {
  const highPoint: CollectionPriority = {
    pointId: 'cp-yemekhane',
    name: 'Kampüs Yemekhane',
    score: 60,
    level: 'HIGH',
    levelReason: 'FULL',
    pendingCount: 4,
    pendingDeclaredKg: 114,
    oldestPendingAt: '2026-12-19T08:30:00.000Z',
    components: { fill: 95, wait: 15, energy: 40 },
    includesDemoData: true,
    coefficientVersion: 'v1.0-demo',
    basis: 'DECLARED_PENDING',
    error: null,
  };

  const mediumPoint: CollectionPriority = {
    pointId: 'cp-kutuphane',
    name: 'Kütüphane Önü',
    score: 38,
    level: 'MEDIUM',
    levelReason: 'WAIT_CAP',
    pendingCount: 2,
    pendingDeclaredKg: 18.5,
    oldestPendingAt: '2026-12-17T10:15:00.000Z',
    components: { fill: 10, wait: 100, energy: 15 },
    includesDemoData: false,
    coefficientVersion: 'v1.0-demo',
    basis: 'DECLARED_PENDING',
    error: null,
  };

  const unknownPoint: CollectionPriority = {
    pointId: 'cp-bozuk',
    name: 'Kuzey Kapı',
    score: null,
    level: 'UNKNOWN',
    levelReason: null,
    pendingCount: 1,
    pendingDeclaredKg: 2.5,
    oldestPendingAt: null,
    components: null,
    includesDemoData: false,
    coefficientVersion: 'v1.0-demo',
    basis: 'DECLARED_PENDING',
    error: { code: 'INVALID_CAPACITY', message: 'Nokta kapasitesi geçersiz.' },
  };

  it('HIGH, MEDIUM ve UNKNOWN rozetlerini, notlari, skoru ve hata mesajini gosterir', () => {
    const html = renderToStaticMarkup(<CollectionPriorityCard items={[highPoint, mediumPoint, unknownPoint]} />);
    for (const text of [
      'Toplama Önceliği',
      'Tahmini; yalnız bekleyen beyan ağırlığından. Toplamlara ve iklim hesabına girmez.',
      'DEMO',
      'Kampüs Yemekhane',
      'Yüksek',
      'kap dolu',
      '114 kg',
      'Kütüphane Önü',
      'Orta',
      'bekleme sınırı aşıldı',
      '18,5 kg',
      'Kuzey Kapı',
      'Hesaplanamadı',
      'Nokta kapasitesi geçersiz.',
      '2,5 kg',
    ]) {
      expect(html).toContain(text);
    }
    expect(html).toMatch(/Skor: <span[^>]*>60<\/span>/);
    expect(html).toMatch(/Skor: <span[^>]*>38<\/span>/);
    expect(html).toMatch(/Skor: <span[^>]*>-<\/span>/);
  });

  it('sunucu sirasini korur, DEMO yoksa etiketi gizler ve bos durumu gosterir', () => {
    const ordered = renderToStaticMarkup(<CollectionPriorityCard items={[unknownPoint, mediumPoint]} />);
    expect(ordered.indexOf('Kuzey Kapı')).toBeLessThan(ordered.indexOf('Kütüphane Önü'));
    expect(ordered).not.toContain('DEMO');

    const empty = renderToStaticMarkup(<CollectionPriorityCard items={[]} />);
    expect(empty).toContain('Toplama önceliği kaydı yok');
  });
});

describe('yonetici paneli (T-80)', () => {
  const dash: AdminDashboard = {
    verifiedKg: 5.6,
    co2eAvoidedKg: 3.3334,
    energyKwh: 4.746,
    userCount: 4,
    pendingCount: 1,
    byWasteType: [
      { code: 'SEBZE_MEYVE', name: 'Sebze ve meyve atığı', verifiedKg: 2.8 },
      { code: 'KAHVE_POSASI', name: 'Kahve posası', verifiedKg: 2.8 },
    ],
    includesDemoData: false,
    methodology: { coefficientVersion: '2026-12-19.1', climateSource: 'US EPA WARM v16', note: 'Sınırlama notu' },
  };

  it('toplamlari, en buyuk CO2e sayisini ve tur tablosunu gosterir', () => {
    const html = renderToStaticMarkup(<AdminDashboardContent dashboard={dash} />);
    for (const text of ['3,33 kg CO₂e', '5,6 kg', '4,7 kWh', 'Sebze ve meyve atığı', 'Kahve posası', '2,8 kg']) {
      expect(html).toContain(text);
    }
    expect(html).toMatch(/text-4xl[^>]*>3,33 kg CO₂e/);
    expect(html).not.toContain('sentetik demo teslim');
  });

  it('includesDemoData true ise DEMO uyarisi gosterir', () => {
    const html = renderToStaticMarkup(<AdminDashboardContent dashboard={{ ...dash, includesDemoData: true }} />);
    expect(html).toContain('DEMO');
    expect(html).toContain('sentetik demo teslim');
  });

  it('bos tur dagiliminda bos durum gosterir', () => {
    const html = renderToStaticMarkup(<AdminDashboardContent dashboard={{ ...dash, byWasteType: [] }} />);
    expect(html).toContain('Henüz doğrulanmış dağılım verisi yok');
  });
});

describe('kaynak kurallari (AGENTS.md)', () => {
  const sources = Object.entries(
    import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.*'], { query: '?raw', import: 'default', eager: true }),
  );
  it('yasak ifade, sabit renk ve tarayicida kalici veri yok', () => {
    expect(sources.length).toBeGreaterThan(15);
    for (const [file, text] of sources) {
      expect(text, file).not.toMatch(/karbon kredi|sertifikal|kesin azalt/i);
      expect(text, file).not.toMatch(/#[0-9a-f]{6}\b|(local|session)Storage\s*[.[]|dangerouslySetInnerHTML/i);
    }
  });
});
