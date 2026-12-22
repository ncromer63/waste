import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { isDemoDeposit } from '../components/ui/Badges.tsx';
import { EraseAccountSection, confirmsErase, finishAfterErase } from '../features/account/AccountPage.tsx';
import { FieldError } from '../components/ui/Feedback.tsx';
import { AdminDashboardContent } from '../features/admin/AdminDashboardPage.tsx';
import { ImpactSummary } from '../features/citizen/CitizenDashboardPage.tsx';
import { HomeImpactSection } from '../features/home/HomePage.tsx';
import { VoucherDetails } from '../components/ui/VoucherDetails.tsx';
import { CappedNotice } from '../features/deposits/DepositPage.tsx';
import { CollectionPriorityCard, verifiedMessage } from '../features/operator/OperatorPage.tsx';
import { OrgDashboardPanel, OrgInviteBanner } from '../features/orgs/OrgPage.tsx';
import {
  StoreOfferCard,
  SubscriberField,
  createIdempotencyKeys,
  isDefinitiveRedeemFailure,
} from '../features/store/StorePage.tsx';
import { TransparencyDaysList, TransparencySummaryStrip } from '../features/transparency/TransparencyPage.tsx';
import { LimitsCard, LoyaltyCard, ReceiptRow } from '../features/wallet/WalletPage.tsx';
import { ApiError, errorMessage } from '../services/api.ts';
import { parseSubscriberRef, validateReviewNote } from '../services/validation.ts';
import type {
  AdminDashboard,
  CitizenSummary,
  CollectionPriority,
  Deposit,
  Loyalty,
  OrgDashboard,
  ReceiptSummary,
  RewardOffer,
  Role,
  TransparencyDay,
  TransparencySummary,
} from '../services/types.ts';
import { CelebrationCard } from '../features/deposits/VerifiedCelebration.tsx';
import { newlyVerified, trackVerified } from '../features/deposits/verifiedWatch.ts';
import { AppRoutes } from './App.tsx';
import { destinationAfterLogin } from './RequireRole.tsx';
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
    ['/cuzdan', 'OPERATOR'],
    ['/magaza', 'ADMIN'],
    ['/teslim', 'ADMIN'],
  ])('%s sayfasi %s rolune kapali', (path, role) => {
    expect(renderAt(path, { user: userWith(role) })).toContain(NO_ACCESS);
  });

  it.each<[string, Role, string]>([
    ['/vatandas', 'CITIZEN', 'Merhaba, Ada'],
    ['/cuzdan', 'CITIZEN', 'Seviye, Makbuzlar ve Harcamalar'],
    ['/magaza', 'CITIZEN', 'Puanlar nakde çevrilmez, devredilmez, 12 ay geçerlidir.'],
    ['/kurum', 'CITIZEN', 'Kurumlarım'],
    ['/hesabim', 'CITIZEN', 'Verilerimi Sil'],
    ['/teslim', 'CITIZEN', 'Yenilebilir gıdayı atık olarak teslim etmeyin'],
    ['/gorevli', 'OPERATOR', 'Görevli Doğrulama Paneli'],
    ['/gorevli', 'ADMIN', 'Görevli Doğrulama Paneli'],
    ['/yonetim', 'ADMIN', 'Yönetici Paneli'],
  ])('%s sayfasi %s rolune acik', (path, role, text) => {
    const html = renderAt(path, { user: userWith(role) });
    expect(html).toContain(text);
    expect(html).not.toContain(NO_ACCESS);
  });

  it.each(['/vatandas', '/cuzdan', '/magaza', '/kurum', '/hesabim', '/teslim', '/gorevli', '/yonetim'])(
    '%s oturumsuz acilmaz',
    (path) => {
      expect(renderAt(path)).toContain('Önce oturum açmanız gerekiyor');
    },
  );

  it('sunucuya ulasilamazsa cikis yapilmis gibi davranmaz', () => {
    const html = renderAt('/vatandas', { error: 'Sunucuya ulaşılamıyor.' });
    expect(html).toContain('Sunucuya ulaşılamıyor.');
    expect(html).toContain('Tekrar dene');
    expect(html).not.toContain(NO_ACCESS);
  });

  it('ana sayfa, seffaflik ve KVKK oturumsuz acilir; bilinmeyen adres bos kalmaz', () => {
    expect(renderAt('/')).toContain('Bugünün atıkları, yarının enerjisi.');
    expect(renderAt('/seffaflik')).toContain('Şeffaf Defter ve Makbuz Doğrulama');
    expect(renderAt('/seffaflik')).toContain('Makbuz size ait işlem ayrıntısı içerir; paylaşırsanız görünür.');
    expect(renderAt('/kvkk')).toContain('KVKK Aydınlatma Metni');
    expect(renderAt('/kvkk')).toContain('Verilerimi sil');
    expect(renderAt('/yok')).toContain('Sayfa bulunamadı');
  });

  it('DEMO modu her ekranda yazar, canli modda yazmaz', () => {
    expect(renderAt('/giris', { mode: 'demo' })).toContain('DEMO MODU');
    expect(renderAt('/giris')).not.toContain('DEMO MODU');
    expect(renderAt('/', { mode: 'demo' })).not.toContain('Canlı API');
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

describe('V5 ekranlari', () => {
  it('seffaflik listesi normal ve suppressed gunleri dogru gosterir', () => {
    const days: TransparencyDay[] = [
      {
        date: '2026-12-18',
        suppressed: false,
        eventCount: 12,
        verifiedKg: 18.4,
        co2eAvoidedKg: 10.95,
        energyKwh: 15.6,
        pointsEarned: 210,
        pointsRedeemed: 40,
        merkleRoot: 'a'.repeat(64),
        lastSeq: 12,
        lastHash: 'b'.repeat(64),
        publishedAt: '2026-12-18T23:59:59.000Z',
        includesDemoData: false,
        coefficientVersion: '2026-12-19.1',
      },
      {
        date: '2026-12-17',
        suppressed: true,
        eventCount: null,
        verifiedKg: null,
        co2eAvoidedKg: null,
        energyKwh: null,
        pointsEarned: null,
        pointsRedeemed: null,
        merkleRoot: 'c'.repeat(64),
        lastSeq: 3,
        lastHash: 'd'.repeat(64),
        publishedAt: '2026-12-17T23:59:59.000Z',
        includesDemoData: false,
        coefficientVersion: '2026-12-19.1',
      },
    ];
    const html = renderToStaticMarkup(<TransparencyDaysList days={days} />);
    expect(html).toContain('2026-12-18');
    expect(html).toContain('18,4 kg');
    expect(html).toContain('5’ten az katılımcı — gizlilik için gösterilmiyor');
    expect(html).toContain('aaaaaaaaaa…aaaaaaaa');
    expect(html).toContain('cccccccccc…cccccccc');
  });

  it('ana sayfa suppressed ozette sayilari gizler', () => {
    const summary: TransparencySummary = {
      suppressed: true,
      days: 2,
      eventCount: null,
      verifiedKg: null,
      co2eAvoidedKg: null,
      energyKwh: null,
      lastSeq: null,
      lastHash: null,
      includesDemoData: false,
      coefficientVersion: '2026-12-19.1',
    };
    const html = renderToStaticMarkup(<HomeImpactSection summary={summary} stats={[]} />);
    expect(html).toContain('Yeterli katılımcı olunca gösterilir');
  });

  it('magaza devre disi teklifte pasif dugme ve disabledReason gosterir', () => {
    const disabledOffer: RewardOffer = {
      id: 'off-gift',
      partnerName: 'Market Ağı',
      title: '50 TL Hediye Çeki',
      description: 'Seçili ürünlerde geçerli.',
      type: 'GIFT_CARD',
      pointCost: 250,
      stock: 10,
      validUntil: '2027-12-31T23:59:59.000Z',
      enabled: false,
      disabledReason: 'Faz 1’de kapalıdır.',
    };
    const html = renderToStaticMarkup(<StoreOfferCard offer={disabledOffer} balance={500} />);
    expect(html).toContain('Faz 1’de kapalıdır.');
    expect(html).toContain('Şu An Kapalı');
    expect(html).toMatch(/<button[^>]*\sdisabled=""/);
  });

  it('erase dugmesi SIL yazmadan pasif, SIL yazinca etkin', () => {
    const disabledHtml = renderToStaticMarkup(
      <EraseAccountSection
        confirmText=""
        onConfirmTextChange={() => {}}
        pending={false}
        error={null}
        onSubmit={() => {}}
      />,
    );
    expect(disabledHtml).toMatch(/<button[^>]*\sdisabled=""/);
    expect(disabledHtml).toContain('bu işlem geri alınamaz');

    const enabledHtml = renderToStaticMarkup(
      <EraseAccountSection
        confirmText="SIL"
        onConfirmTextChange={() => {}}
        pending={false}
        error={null}
        onSubmit={() => {}}
      />,
    );
    expect(enabledHtml).not.toMatch(/<button[^>]*\sdisabled=""/);
  });

  it('cuzdan seviye rozeti ve kg ilerleme cubugu gosterir', () => {
    const loyalty: Loyalty = {
      balance: 132,
      level: 'FILIZ',
      nextLevel: 'AGAC',
      nextLevelKg: 50,
      verifiedKg: 14.5,
      expiringPoints: 20,
      expiringAt: '2027-01-14T23:59:59.000Z',
      coefficientVersion: '2026-12-19.1',
    };
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LoyaltyCard loyalty={loyalty} />
      </MemoryRouter>,
    );
    expect(html).not.toContain('FILIZ');
    expect(html).toContain('Filiz Seviyesi');
    expect(html).toContain('14,5 kg');
    expect(html).toContain('50 kg');
    expect(html).toContain('132 WP');
    expect(html).toContain('20 WP');
    expect(html).toContain('role="progressbar"');
  });

  it('kurum davet kodu bir kez gorunur uyarisi ve takma adli liderlik tablosu gosterir', () => {
    const inviteHtml = renderToStaticMarkup(
      <OrgInviteBanner invite={{ code: 'WST-TEST-1234', expiresAt: '2027-01-31T23:59:59.000Z' }} />,
    );
    expect(inviteHtml).toContain('WST-TEST-1234');
    expect(inviteHtml).toContain('yalnızca bir kez gösterilir');

    const dash: OrgDashboard = {
      organization: {
        id: 'org-1',
        name: 'Yeşil Kampüs',
        type: 'KAMPUS',
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      memberCount: 12,
      verifiedKg: 42.5,
      co2eAvoidedKg: 25.3,
      energyKwh: 36,
      points: 460,
      leaderboard: [{ alias: 'Yeşil Filiz #14', verifiedKg: 14.2 }],
      includesDemoData: false,
      coefficientVersion: '2026-12-19.1',
    };
    const panelHtml = renderToStaticMarkup(
      <OrgDashboardPanel dashboard={dash} role="ORG_ADMIN" invite={null} onCreateInvite={() => {}} />,
    );
    expect(panelHtml).toContain('Yeşil Kampüs');
    expect(panelHtml).toContain('Yeşil Filiz #14');
    expect(panelHtml).toContain('Davet Kodu Üret');
  });
});

describe('erisilebilirlik', () => {
  it('icerige gec baglantisi ilk baglantidir ve ana icerigi hedefler', () => {
    const html = renderAt('/kvkk');
    expect(/<a [^>]*href="([^"]*)"/.exec(html)?.[1]).toBe('#icerik');
    expect(html).toContain('<main id="icerik"');
  });

  it('alan hatasi id ile baglanabilir, hata yoksa yer kaplamaz', () => {
    expect(renderToStaticMarkup(<FieldError id="x-error" message="Ağırlığı girin." />)).toContain('id="x-error"');
    expect(renderToStaticMarkup(<FieldError id="x-error" message={null} />)).toBe('');
  });

  it('parola varsayilan olarak gizlidir ve gosterme dugmesi vardir', () => {
    const html = renderAt('/giris');
    expect(html).toMatch(/id="auth-password"[^>]*type="password"/);
    expect(html).toContain('aria-label="Parolayı göster"');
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

describe('V5 arayuz duzeltmeleri', () => {
  const org = { id: 'org-1', name: 'Küçük Okul', type: 'OKUL' as const, createdAt: '2026-12-01T00:00:00.000Z' };
  const baseDash: OrgDashboard = {
    organization: org,
    memberCount: 3,
    verifiedKg: 0,
    co2eAvoidedKg: 0,
    energyKwh: 0,
    points: 0,
    leaderboard: [],
    includesDemoData: true,
    coefficientVersion: '2026-12-19.1',
  };

  it('kurum paneli 5ten az uyede esik mesajini gosterir, sayilari ve siralamayi gostermez', () => {
    const html = renderToStaticMarkup(<OrgDashboardPanel dashboard={baseDash} role="MEMBER" invite={null} />);
    expect(html).toContain('Gizlilik eşiği');
    expect(html).toContain('5&#x27;ten az aktif üye olduğu için üye sıralaması gösterilmiyor');
    expect(html).not.toContain('Doğrulanmış Atık');
    expect(html).not.toContain('Henüz sıralama verisi yok');
  });

  it('kurum paneli esik ustunde "Toplam Puan" baslikli karti gosterir', () => {
    const html = renderToStaticMarkup(
      <OrgDashboardPanel dashboard={{ ...baseDash, memberCount: 8, points: 120 }} role="MEMBER" invite={null} />,
    );
    expect(html).toContain('Toplam Puan');
    expect(html).not.toContain('Toplam Puan / Üye');
    expect(html).not.toContain('Gizlilik eşiği');
  });

  const receipt = (type: ReceiptSummary['type'], points: number): ReceiptSummary => ({
    eventId: 'e1',
    seq: 4,
    type,
    points,
    createdAt: '2026-12-19T10:00:00.000Z',
    day: '2026-12-19',
    closed: true,
  });
  const rowHtml = (r: ReceiptSummary) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <ReceiptRow item={r} />
      </MemoryRouter>,
    );

  it.each<[ReceiptSummary['type'], number, string]>([
    ['EARN', 40, '+40 WP'],
    ['REDEEM', -120, '-120 WP'],
    ['EXPIRE', -5, '-5 WP'],
  ])('makbuz %s %i puani tek isaretle gosterir', (type, points, text) => {
    const html = rowHtml(receipt(type, points));
    expect(html).toContain(`>${text}<`);
    expect(html).not.toContain('+-');
  });

  it('seffaflik ozeti includesDemoData iken DEMO etiketi gosterir', () => {
    const summary: TransparencySummary = {
      suppressed: false,
      days: 2,
      eventCount: 9,
      verifiedKg: 20,
      co2eAvoidedKg: 10,
      energyKwh: 5,
      lastSeq: 9,
      lastHash: 'a'.repeat(64),
      includesDemoData: true,
      coefficientVersion: '2026-12-19.1',
    };
    expect(renderToStaticMarkup(<TransparencySummaryStrip summary={summary} />)).toContain('DEMO');
    expect(
      renderToStaticMarkup(<TransparencySummaryStrip summary={{ ...summary, includesDemoData: false }} />),
    ).not.toContain('DEMO');
  });

  it('kayit formu KVKK baglantisi verir, kesin saklama iddiasi icermez', () => {
    const html = renderAt('/giris?tab=corporate');
    expect(html).toContain('href="/kvkk"');
    expect(html).toContain('Hangi verilerin işlendiğini');
    expect(html).not.toContain('şifrelenmiş özeti saklanır');
  });

  it('idempotencyKey ag hatasinda korunur, kesin 4xx sonrasi yenilenir', () => {
    let n = 0;
    const keys = createIdempotencyKeys(() => `k${++n}`);
    expect(keys.keyFor('a')).toBe('k1');
    expect(keys.keyFor('a')).toBe('k1');
    expect(keys.keyFor('b')).toBe('k2');
    expect(isDefinitiveRedeemFailure(new ApiError(0, 'NETWORK', 'x'))).toBe(false);
    expect(isDefinitiveRedeemFailure(new ApiError(503, 'X', 'x'))).toBe(false);
    expect(isDefinitiveRedeemFailure(new ApiError(429, 'X', 'x'))).toBe(false);
    expect(isDefinitiveRedeemFailure(new ApiError(409, 'X', 'x'))).toBe(true);
    keys.forget('a');
    expect(keys.keyFor('a')).toBe('k3');
  });

  it('silme sonrasi logout hata verse de temizlik ve ana sayfa yonlendirmesi calisir', async () => {
    const calls: string[] = [];
    await finishAfterErase(
      [
        async () => {
          throw new Error('ag');
        },
        async () => {
          calls.push('refresh');
        },
      ],
      () => calls.push('home'),
    );
    expect(calls).toEqual(['refresh', 'home']);
  });
});

describe('V5 sinirlar ve partner kuponlari', () => {
  it('cuzdan bugun/hafta/ay ilerleme kartlarini ve aciklamayi gosterir', () => {
    const html = renderToStaticMarkup(
      <LimitsCard
        limits={{
          day: { usedKg: 4, maxKg: 10, deposits: 2, maxDeposits: 3 },
          week: { usedKg: 35, maxKg: 35 },
          month: { usedKg: 12.5, maxKg: 100 },
          coefficientVersion: 'v',
        }}
      />,
    );
    expect(html).toContain('Bugün');
    expect(html).toContain('Bu hafta');
    expect(html).toContain('Bu ay');
    expect(html).toContain('2 / 3 teslim');
    expect(html).toContain('Kalan: 6 kg');
    expect(html).toContain('Sınıra ulaşıldı');
    expect(html).toContain('puan');
    expect((html.match(/role="progressbar"/g) ?? []).length).toBe(3);
  });

  it('capped teslimde sinir bilgisi gosterilir, degilse bos', () => {
    const capped = renderToStaticMarkup(<CappedNotice deposit={{ ...verified, capped: true, pointedKg: 1.5 }} />);
    expect(capped).toContain('puan sınırına ulaştınız');
    expect(capped).toContain('1,5 kg');
    expect(renderToStaticMarkup(<CappedNotice deposit={{ ...verified, capped: false }} />)).toBe('');
    expect(verifiedMessage({ ...verified, capped: true })).toContain('puan sınırına ulaşıldı');
  });

  it('DAILY_DEPOSIT_LIMIT ve REVIEW_NOTE_REQUIRED Turkce metne cevrilir', () => {
    expect(errorMessage(new ApiError(429, 'DAILY_DEPOSIT_LIMIT', 'Daily limit reached'))).toContain('Günlük teslim sınırı');
    expect(errorMessage(new ApiError(422, 'REVIEW_NOTE_REQUIRED', 'x'))).toContain('8 kg üstü');
  });

  it('inceleme notu en az 10 karakter ister', () => {
    expect(validateReviewNote('kisa')).not.toBeNull();
    expect(validateReviewNote('  yeterince uzun not  ')).toBeNull();
  });

  it('abone no 6-20 rakam; bosluk ve tire temizlenir', () => {
    expect(parseSubscriberRef('12345').ok).toBe(false);
    expect(parseSubscriberRef('abc12345').ok).toBe(false);
    expect(parseSubscriberRef('1'.repeat(21)).ok).toBe(false);
    expect(parseSubscriberRef('1234 5678-90')).toEqual({ ok: true, value: '1234567890' });
  });

  it('abone alani saklanmama notunu ve hatayi gosterir', () => {
    const html = renderToStaticMarkup(<SubscriberField value="" error="Hatalı" onChange={() => {}} />);
    expect(html).toContain('Numaranız saklanmaz, yalnız son 4 hane gösterilir.');
    expect(html).toContain('Hatalı');
    expect(html).toContain('aria-invalid');
  });

  it('kupon tutar, son gecerlilik, maske ve partner notunu gosterir', () => {
    const html = renderToStaticMarkup(
      <VoucherDetails
        voucher={{ code: 'C', faceValueTry: 25, expiresAt: '2027-03-01T00:00:00.000Z', subscriberMask: '******7890' }}
      />,
    );
    expect(html).toContain('25');
    expect(html).toContain('******7890');
    expect(html).toContain('Kuponu partner kendi sisteminde uygular; WASTE nakit ödemez.');
  });
});

describe('giris ve yonlendirme', () => {
  it('istenen sayfaya doner; rol acamiyorsa kendi paneline gider', () => {
    expect(destinationAfterLogin('CITIZEN', '/teslim')).toBe('/teslim');
    expect(destinationAfterLogin('CITIZEN', '/seffaflik?eventId=e1')).toBe('/seffaflik?eventId=e1');
    expect(destinationAfterLogin('OPERATOR', '/teslim')).toBe('/gorevli');
    expect(destinationAfterLogin('CITIZEN', '/gorevli')).toBe('/cuzdan');
    expect(destinationAfterLogin('OPERATOR', '/yonetim')).toBe('/gorevli');
  });

  it.each([undefined, null, 5, 'https://kotu.example', '//kotu.example', '/\\kotu.example', '/giris'])(
    'gecersiz donus adresini kullanmaz: %s',
    (from) => {
      expect(destinationAfterLogin('CITIZEN', from)).toBe('/cuzdan');
    },
  );

  it('yetki ekrani rolu Turkce yazar', () => {
    const html = renderAt('/teslim', { user: userWith('OPERATOR') });
    expect(html).toContain('Mevcut oturumunuz: Görevli');
    expect(html).not.toContain('OPERATOR');
  });

  it('oturum acikken giris sayfasi panele yol gosterir', () => {
    expect(renderAt('/giris', { user: userWith('CITIZEN') })).toContain('Cüzdanıma git');
    expect(renderAt('/giris', { user: userWith('OPERATOR') })).toContain('Panelime git');
    expect(renderAt('/giris')).not.toContain('Panelime git');
  });
});

describe('silme onayi', () => {
  it('Turkce klavyedeki noktali buyuk i kabul edilir, baska metin edilmez', () => {
    expect(confirmsErase('SIL')).toBe(true);
    expect(confirmsErase(' SİL ')).toBe(true);
    expect(confirmsErase('sil')).toBe(false);
    expect(confirmsErase('')).toBe(false);
  });
});

describe('teslim kutlamasi', () => {
  it('yalniz bekleyenden dogrulanana geceni secer', () => {
    const deposits = [verified, { ...verified, id: 'd2' }, { ...verified, id: 'd3', status: 'PENDING' as const }];
    expect(newlyVerified(new Map(), deposits)).toEqual([]);
    expect(newlyVerified(new Map([['d1', 'PENDING'], ['d2', 'VERIFIED'], ['d3', 'PENDING']]), deposits)).toEqual([verified]);
  });

  it('eski liste araya girse de ayni teslimi iki kez kutlamaz', () => {
    const waiting = { ...verified, status: 'PENDING' as const };
    expect(trackVerified('test-k', [waiting])).toEqual([]);
    expect(trackVerified('test-k', [verified])).toEqual([verified]);
    expect(trackVerified('test-k', [waiting])).toEqual([]);
    expect(trackVerified('test-k', [verified])).toEqual([]);
  });

  it('sunucu puanini yazar; puan yoksa uydurmaz', () => {
    const render = (d: Deposit) =>
      renderToStaticMarkup(
        <MemoryRouter>
          <CelebrationCard deposit={d} onClose={() => {}} />
        </MemoryRouter>,
      );
    expect(render(verified)).toContain('+33 WP');
    expect(render(verified)).toContain('(tahmini)');
    expect(render({ ...verified, points: null })).not.toContain('WP');
  });
});
