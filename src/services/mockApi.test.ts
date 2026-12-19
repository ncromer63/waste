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
