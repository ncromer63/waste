import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AuthContext, type Session } from '../features/auth/AuthContext.tsx';
import { ImpactSummary } from '../features/citizen/CitizenPage.tsx';
import { DepositList } from '../features/deposits/DepositList.tsx';
import { verifiedMessage } from '../features/operator/OperatorPage.tsx';
import type { CitizenSummary, Deposit, Role } from '../services/types.ts';
import { AppRoutes } from './App.tsx';

const noop = async () => {};
const signedIn = (role: Role): Session => ({ kind: 'signedIn', user: { id: 'u', name: 'Ada', email: 'a@b.c', role } });

const renderAt = (path: string, session: Session) =>
  renderToStaticMarkup(
    <AuthContext value={{ session, reload: () => {}, login: noop, logout: noop }}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthContext>,
  );

const pending: Deposit = {
  id: 'd1',
  wasteType: { id: 'w', code: 'FRUIT_VEG', name: 'Sebze ve meyve atığı', pointFactor: 10 },
  collectionPoint: { id: 'p', name: 'Kampüs Yemekhane', capacityKg: 200 },
  declaredWeightKg: 3,
  status: 'PENDING',
  isDemo: false,
  createdAt: '2026-12-19T10:00:00.000Z',
};
const verified: Deposit = {
  ...pending,
  status: 'VERIFIED',
  verifiedWeightKg: 2.8,
  weightSource: 'MANUAL',
  points: 33,
  co2eAvoidedKg: 1.6667,
};
const list = (d: Deposit) => renderToStaticMarkup(<DepositList deposits={[d]} />);

const summary: CitizenSummary = {
  pointsBalance: 33,
  verifiedKg: 2.8,
  co2eAvoidedKg: 1.6667,
  energyKwh: 2.373,
  pendingCount: 2,
  methodology: { coefficientVersion: '2026-12-19.1', climateSource: 'US EPA WARM v16', note: '' },
};

describe('yetki (U-07)', () => {
  it.each<[string, Role]>([
    ['/gorevli', 'CITIZEN'],
    ['/yonetim', 'CITIZEN'],
    ['/yonetim', 'OPERATOR'],
    ['/vatandas', 'OPERATOR'],
    ['/teslim', 'ADMIN'],
  ])('%s sayfasi %s rolune kapali', (path, role) => {
    expect(renderAt(path, signedIn(role))).toContain('Bu sayfaya erişiminiz yok');
  });
  it.each<[string, Role, string]>([
    ['/vatandas', 'CITIZEN', 'İklim katkınız'],
    ['/teslim', 'CITIZEN', 'Yenilebilir durumdaki gıdayı'],
    ['/gorevli', 'OPERATOR', 'Bekleyen teslimler'],
    ['/gorevli', 'ADMIN', 'Bekleyen teslimler'],
  ])('%s sayfasi %s rolune acik', (path, role, text) => {
    expect(renderAt(path, signedIn(role))).toContain(text);
  });
  it('oturum yokken korumali icerik gosterilmez', () => {
    expect(renderAt('/vatandas', { kind: 'anonymous' })).not.toContain('İklim katkınız');
  });
  it('sunucuya ulasilamazsa cikis yapilmis gibi davranmaz', () => {
    const html = renderAt('/vatandas', { kind: 'error', message: 'Sunucuya ulaşılamıyor.' });
    expect(html).toContain('Sunucuya ulaşılamıyor.');
    expect(html).toContain('Tekrar dene');
  });
  it('KVKK sayfasi oturumsuz acilir, bilinmeyen adres 404 gosterir', () => {
    expect(renderAt('/kvkk', { kind: 'anonymous' })).toContain('KVKK aydınlatma metni');
    expect(renderAt('/yok', { kind: 'anonymous' })).toContain('Sayfa bulunamadı');
  });
});

describe('vatandas ozeti (T-50, U-05)', () => {
  const html = renderToStaticMarkup(<ImpactSummary summary={summary} includesDemo={false} />);
  it('sunucu degerlerini Turkce bicimle gosterir', () => {
    for (const text of ['1,67 kg CO₂e', '33 WP', '2,8 kg', '2,4 kWh', '2 tesliminiz']) expect(html).toContain(text);
  });
  it('tahmini oldugunu, kaynagi ve puanin parasal degeri olmadigini yazar', () => {
    for (const text of ['tahmini potansiyel', 'US EPA WARM v16', '2026-12-19.1', 'Puanın parasal değeri yoktur']) {
      expect(html).toContain(text);
    }
  });
  it('en buyuk sayi CO2e', () => expect(html).toMatch(/text-5xl[^>]*>1,67 kg CO₂e/));
  it('DEMO etiketi yalniz demo verisinde', () => {
    expect(html).not.toContain('DEMO');
    expect(renderToStaticMarkup(<ImpactSummary summary={summary} includesDemo />)).toContain('DEMO');
  });
});

describe('teslim listesi (T-21, T-52)', () => {
  it('bekleyen teslimde puan ve emisyon yok', () => {
    const html = list(pending);
    expect(html).toContain('BEKLİYOR');
    expect(html).not.toMatch(/WP|CO₂e|DEMO/);
  });
  it('dogrulanan teslim tartilan agirligi gosterir', () => {
    const html = list(verified);
    for (const text of ['DOĞRULANDI', '2,8 kg', '33 WP', 'tahmini 1,67 kg CO₂e']) expect(html).toContain(text);
  });
  it('demo kaydi ve simule agirlik DEMO etiketlenir', () => {
    expect(list({ ...pending, isDemo: true })).toContain('DEMO');
    expect(list({ ...verified, weightSource: 'SIMULATED' })).toContain('DEMO');
  });
  it('ret gerekcesi kacislanarak gosterilir, puan gosterilmez', () => {
    const html = list({ ...pending, status: 'REJECTED', rejectReason: '<b>plastik</b>', points: 0 });
    expect(html).toContain('&lt;b&gt;plastik&lt;/b&gt;');
    expect(html).not.toContain('WP');
  });
});

describe('gorevli sonuc mesaji (T-22)', () => {
  it('sunucu degerlerini yazar', () => {
    expect(verifiedMessage(verified)).toBe('2,8 kg doğrulandı · 33 WP · önlenen emisyon tahmini 1,67 kg CO₂e');
  });
  it('hesap gelmediyse uydurmaz', () => {
    expect(verifiedMessage({ ...verified, points: null, co2eAvoidedKg: null })).toBe('2,8 kg doğrulandı');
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
      expect(text, file).not.toMatch(/#[0-9a-f]{6}\b|localStorage|dangerouslySetInnerHTML/i);
    }
  });
});
