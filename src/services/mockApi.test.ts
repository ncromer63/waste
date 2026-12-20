import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError, api, setApiMode } from './api.ts';
import { DEMO_PASSWORD, resetMockStore } from './mockApi.ts';

describe('DEMO sozlesme akisi (mockApi)', () => {
  beforeEach(() => {
    setApiMode('demo');
    resetMockStore('u-citizen');
  });

  it('A-01: gecersiz agirlik (<=0 veya >50) 422 doner', async () => {
    await expect(
      api.createDeposit({ wasteTypeId: 'wt-veg', collectionPointId: 'cp-yemekhane', declaredWeightKg: 0 }),
    ).rejects.toMatchObject({ status: 422 });

    await expect(
      api.createDeposit({ wasteTypeId: 'wt-veg', collectionPointId: 'cp-yemekhane', declaredWeightKg: 51 }),
    ).rejects.toMatchObject({ status: 422 });
  });

  it('A-02: vatandas dogrulama ucunu cagirirsa 403 doner', async () => {
    await expect(
      api.verifyDeposit('dep-1004', { verifiedWeightKg: 2.8, quality: 'good', weightSource: 'MANUAL' }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('A-03: baska vatandasin teslim detayi okunamaz (404), sahibi ve gorevli okuyabilir', async () => {
    await expect(api.depositById('dep-1001')).resolves.toMatchObject({ id: 'dep-1001' });

    await api.register({ name: 'Ikinci Vatandas', email: 'ikinci@ornek.com', password: 'Parola123!' });
    await api.login({ email: 'ikinci@ornek.com', password: 'Parola123!' });
    await expect(api.depositById('dep-1001')).rejects.toMatchObject({ status: 404 });

    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    await expect(api.depositById('dep-1001')).resolves.toMatchObject({ id: 'dep-1001' });
  });

  it('E-01 & E-02: 5 kg sebze-meyve iyi kalitede 60 WP, ret 0 WP verir', async () => {
    const created = await api.createDeposit({
      wasteTypeId: 'wt-veg',
      collectionPointId: 'cp-yemekhane',
      declaredWeightKg: 5,
    });
    const toReject = await api.createDeposit({
      wasteTypeId: 'wt-veg',
      collectionPointId: 'cp-yemekhane',
      declaredWeightKg: 2,
    });

    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    const verified = await api.verifyDeposit(created.id, {
      verifiedWeightKg: 5,
      quality: 'good',
      weightSource: 'MANUAL',
    });
    expect(verified.points).toBe(60);

    const rejected = await api.rejectDeposit(toReject.id, { reason: 'Uygunsuz atik karisimi.' });
    expect(rejected.points).toBe(0);
  });

  it('E-03 & E-04: 100 kg karma gida -> ~59,5 kg CO2e ve ~84,75 kWh', async () => {
    const d1 = await api.createDeposit({ wasteTypeId: 'wt-veg', collectionPointId: 'cp-yemekhane', declaredWeightKg: 50 });
    const d2 = await api.createDeposit({ wasteTypeId: 'wt-veg', collectionPointId: 'cp-yemekhane', declaredWeightKg: 50 });

    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    const v1 = await api.verifyDeposit(d1.id, { verifiedWeightKg: 50, quality: 'normal', weightSource: 'MANUAL' });
    const v2 = await api.verifyDeposit(d2.id, { verifiedWeightKg: 50, quality: 'normal', weightSource: 'MANUAL' });

    const totalCo2e = (v1.co2eAvoidedKg ?? 0) + (v2.co2eAvoidedKg ?? 0);
    const totalKwh = (v1.energyKwh ?? 0) + (v2.energyKwh ?? 0);
    expect(Math.abs(totalCo2e - 59.5)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(totalKwh - 84.75)).toBeLessThanOrEqual(0.1);
  });

  it('T-82 (P1): /scale/latest yalniz gorevli/yoneticiye aciktir, vatandasa 403 doner', async () => {
    await expect(api.latestScaleReading('cp-yemekhane')).rejects.toMatchObject({ status: 403 });

    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    const reading = await api.latestScaleReading('cp-yemekhane');
    expect(reading.weightKg).toBeGreaterThan(0);
    expect(reading.receivedAt).toBeTruthy();
  });

  it('T-71 (P1): /operator/collection-priority yalniz gorevli/yoneticiye aciktir ve PENDING degisince guncellenir', async () => {
    await api.logout();
    await expect(api.collectionPriority()).rejects.toMatchObject({ status: 401 });

    await api.login({ email: 'vatandas@demo.waste', password: DEMO_PASSWORD });
    await expect(api.collectionPriority()).rejects.toMatchObject({ status: 403 });

    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    const before = await api.collectionPriority();
    expect(before).toHaveLength(2);
    expect(before[0]).toMatchObject({
      pointId: 'cp-yemekhane',
      score: 3,
      level: 'LOW',
      levelReason: 'SCORE',
      pendingCount: 1,
      pendingDeclaredKg: 3,
      oldestPendingAt: '2026-12-19T15:30:00.000Z',
      includesDemoData: true,
      basis: 'DECLARED_PENDING',
      error: null,
    });
    expect(before[1]).toMatchObject({
      pointId: 'cp-kutuphane',
      score: 0,
      level: 'LOW',
      levelReason: 'SCORE',
      pendingCount: 0,
      pendingDeclaredKg: 0,
      oldestPendingAt: null,
      includesDemoData: false,
      basis: 'DECLARED_PENDING',
      error: null,
    });

    await api.verifyDeposit('dep-1004', {
      verifiedWeightKg: 2.9,
      quality: 'normal',
      weightSource: 'MANUAL',
    });
    const after = await api.collectionPriority();
    const yemekhaneAfter = after.find((p) => p.pointId === 'cp-yemekhane');
    expect(yemekhaneAfter).toMatchObject({
      pendingCount: 0,
      pendingDeclaredKg: 0,
      oldestPendingAt: null,
      score: 0,
      level: 'LOW',
      levelReason: 'SCORE',
    });

    await api.login({ email: 'yonetici@demo.waste', password: DEMO_PASSWORD });
    await expect(api.collectionPriority()).resolves.toHaveLength(2);
  });

  it('A-04: gerekcesiz ret 422 doner', async () => {
    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    await expect(api.rejectDeposit('dep-1004', { reason: ' ' })).rejects.toMatchObject({ status: 422 });
  });

  it('A-07: ayni teslim iki kez dogrulanamaz (ikinci istek 409, tek puan)', async () => {
    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });

    const first = await api.verifyDeposit('dep-1004', {
      verifiedWeightKg: 2.8,
      quality: 'good',
      weightSource: 'MANUAL',
    });
    expect(first.status).toBe('VERIFIED');
    expect(first.points).toBe(33); // floor(2.8 * 10 * 1.2) = 33

    await expect(
      api.verifyDeposit('dep-1004', {
        verifiedWeightKg: 2.8,
        quality: 'good',
        weightSource: 'MANUAL',
      }),
    ).rejects.toMatchObject({ status: 409, code: 'DEPOSIT_ALREADY_VERIFIED' });
  });

  it('A-08 & A-09: reddedilen teslim toplamlara girmez, yonetici ozeti VERIFIED toplamina esittir', async () => {
    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    await api.rejectDeposit('dep-1004', { reason: 'Ambalaj karisimi tespit edildi.' });

    await api.login({ email: 'yonetici@demo.waste', password: DEMO_PASSWORD });
    const dash = await api.adminDashboard();
    const sumByType = Math.round(dash.byWasteType.reduce((acc, r) => acc + r.verifiedKg, 0) * 100) / 100;
    expect(dash.verifiedKg).toBe(sumByType);
    expect(dash.pendingCount).toBe(0);
    expect(dash.includesDemoData).toBe(true);
  });

  it('yetkisiz kullanici yonetici panelini acamaz (403)', async () => {
    try {
      await api.adminDashboard();
      expect.unreachable('403 bekleniyordu');
    } catch (e: unknown) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).status).toBe(403);
    }
  });
});

describe('gram hassasiyeti', () => {
  it('2,855 kg yuvarlanmadan dogrulanir, kayan nokta puan kaybettirmez', async () => {
    setApiMode('demo');
    resetMockStore('u-operator');
    const d = await api.verifyDeposit('dep-1004', { verifiedWeightKg: 2.855, quality: 'normal', weightSource: 'MANUAL' });
    expect(d.verifiedWeightKg).toBe(2.855);
    expect(d.points).toBe(28);
  });
});

describe('Kayit ve oturum (sozlesme: cookie yalniz /auth/login ile)', () => {
  beforeEach(() => {
    setApiMode('demo');
    resetMockStore(null);
  });

  it('kayit tek basina oturum acmaz; ardindan giris yapinca oturum acilir', async () => {
    const input = { name: 'Test Kullanici', email: 'yeni@ornek.com', password: 'Parola123' };
    const created = await api.register(input);
    expect(created.role).toBe('CITIZEN');
    await expect(api.me()).rejects.toMatchObject({ status: 401 });

    const user = await api.login({ email: input.email, password: input.password });
    expect(user.email).toBe(input.email);
    await expect(api.me()).resolves.toMatchObject({ email: input.email, role: 'CITIZEN' });
  });

  it('demo hesap parolasi backend seed ile ayni (Demo1234!)', async () => {
    expect(DEMO_PASSWORD).toBe('Demo1234!');
    await expect(api.login({ email: 'vatandas@demo.waste', password: DEMO_PASSWORD })).resolves.toMatchObject({
      role: 'CITIZEN',
    });
    await expect(api.login({ email: 'vatandas@demo.waste', password: 'demo1234' })).rejects.toMatchObject({
      status: 401,
    });
  });
});
