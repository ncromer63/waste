import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { isDemoDeposit } from '../components/ui/Badges.tsx';
import { EraseAccountSection } from '../features/account/AccountPage.tsx';
import { AdminDashboardContent } from '../features/admin/AdminDashboardPage.tsx';
import { ImpactSummary } from '../features/citizen/CitizenDashboardPage.tsx';
import { HomeImpactSection } from '../features/home/HomePage.tsx';
import { verifiedMessage } from '../features/operator/OperatorPage.tsx';
import { OrgDashboardPanel, OrgInviteBanner } from '../features/orgs/OrgPage.tsx';
import { StoreOfferCard } from '../features/store/StorePage.tsx';
import { TransparencyDaysList } from '../features/transparency/TransparencyPage.tsx';
import { LoyaltyCard } from '../features/wallet/WalletPage.tsx';
import type {
  AdminDashboard,
  CitizenSummary,
  Deposit,
  Loyalty,
  OrgDashboard,
  RewardOffer,
  Role,
  TransparencyDay,
  TransparencySummary,
} from '../services/types.ts';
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
    expect(html).toContain('FILIZ');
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
