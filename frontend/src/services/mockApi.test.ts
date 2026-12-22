import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError, api, setApiMode } from './api.ts';
import { DEMO_PASSWORD, maskSubscriber, resetMockStore } from './mockApi.ts';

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
    const v1 = await api.verifyDeposit(d1.id, {
      verifiedWeightKg: 50,
      quality: 'normal',
      weightSource: 'MANUAL',
      reviewNote: 'Buyuk hacimli toplu teslim, tartim dogrulandi.',
    });
    const v2 = await api.verifyDeposit(d2.id, {
      verifiedWeightKg: 50,
      quality: 'normal',
      weightSource: 'MANUAL',
      reviewNote: 'Buyuk hacimli toplu teslim, tartim dogrulandi.',
    });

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
    expect(first.points).toBe(33);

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

describe('V5 0.2.0 DEMO akislari (mockApi)', () => {
  beforeEach(() => {
    setApiMode('demo');
    resetMockStore('u-citizen');
  });

  it('seffaflik gunleri gizlenmis gunu null sayilarla, koku dolu doner', async () => {
    const days = await api.transparencyDays();
    const suppressedDay = days.find((d) => d.suppressed);
    expect(suppressedDay).toBeDefined();
    expect(suppressedDay!.eventCount).toBeNull();
    expect(suppressedDay!.verifiedKg).toBeNull();
    expect(suppressedDay!.merkleRoot).toMatch(/^[0-9a-f]{64}$/);
  });

  it('odul harcama ayni idempotencyKey ile tekrar edilince ayni kodu doner, farkli teklifte 409, kapali teklifte 422 verir', async () => {
    const key = 'idem-test-key-0001';
    const first = await api.redeemOffer('off-cafe', { idempotencyKey: key });
    const repeat = await api.redeemOffer('off-cafe', { idempotencyKey: key });
    expect(repeat.code).toBe(first.code);
    expect(repeat.id).toBe(first.id);

    await expect(api.redeemOffer('off-bakery', { idempotencyKey: key })).rejects.toMatchObject({ status: 409 });
    // Hediye ceki artik etkin: kapali degil, bakiye yetersizse 409.
    await expect(api.redeemOffer('off-gift', { idempotencyKey: 'idem-test-key-0002' })).rejects.toMatchObject({
      status: 409,
      code: 'INSUFFICIENT_POINTS',
    });
  });

  it('kurum olusturma, davet kodu uretme ve katilma calisir', async () => {
    const org = await api.createOrg({ name: 'Test Okulu', type: 'OKUL' });
    const invite = await api.createOrgInvite(org.id);
    expect(invite.code.length).toBeGreaterThanOrEqual(8);

    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    const membership = await api.joinOrg({ code: invite.code });
    expect(membership.organization.id).toBe(org.id);
    expect(membership.role).toBe('MEMBER');
  });

  it('erase SIL olmadan 422, SIL ile oturumu kapatir', async () => {
    await expect(api.eraseMe({ confirm: 'HAYIR' as 'SIL' })).rejects.toMatchObject({ status: 422 });
    await expect(api.eraseMe({ confirm: 'SIL' })).resolves.toBeUndefined();
    await expect(api.me()).rejects.toMatchObject({ status: 401 });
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

describe('gizlilik esigi ve isaretli puan (mockApi, sozlesme 0.2.0)', () => {
  beforeEach(() => {
    setApiMode('demo');
    resetMockStore('u-citizen');
  });

  it('gun ozeti: 5ten az farkli katilimci olan gun suppressed, 5 ve ustu degil', async () => {
    const days = await api.transparencyDays();
    expect(days.some((d) => d.suppressed)).toBe(true);
    expect(days.some((d) => !d.suppressed)).toBe(true);
    for (const d of days) {
      if (d.suppressed) {
        expect([d.eventCount, d.verifiedKg, d.co2eAvoidedKg, d.energyKwh, d.pointsEarned, d.pointsRedeemed]).toEqual(
          Array(6).fill(null),
        );
        expect(d.merkleRoot).not.toBeNull();
      } else {
        expect(d.eventCount).not.toBeNull();
        expect(d.verifiedKg).not.toBeNull();
      }
    }
  });

  it('toplam ozet: yeterli katilimci varken sayilar dolu, zincir ucu her durumda yayimlanir', async () => {
    const summary = await api.transparencySummary();
    expect(summary.suppressed).toBe(false);
    expect(summary.verifiedKg).not.toBeNull();
    expect(summary.lastHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('makbuzda harcama puani negatif gelir (backend ReceiptSummary gibi)', async () => {
    await api.redeemOffer('off-cafe', { idempotencyKey: 'idem-sign-key-0001' });
    const page = await api.myReceipts();
    const redeem = page.items.find((r) => r.type === 'REDEEM');
    expect(redeem).toBeDefined();
    expect(redeem!.points).toBeLessThan(0);
    for (const r of page.items.filter((i) => i.type === 'EARN')) expect(r.points).toBeGreaterThan(0);
  });

  it('kurum paneli: 5ten az uyede siralama bos doner, demo kampus 14 uyeyle dolu kalir', async () => {
    const org = await api.createOrg({ name: 'Kucuk Okul', type: 'OKUL' });
    const small = await api.orgDashboard(org.id);
    expect(small.memberCount).toBeLessThan(5);
    expect(small.leaderboard).toEqual([]);

    const campus = await api.orgDashboard('org-kampus');
    expect(campus.memberCount).toBeGreaterThanOrEqual(5);
    expect(campus.leaderboard.length).toBeGreaterThan(0);
  });
});

describe('V5 kotuye kullanim sinirlari ve partner kuponlari (mockApi)', () => {
  const wasteTypeId = 'wt-veg';
  const collectionPointId = 'cp-yemekhane';

  beforeEach(() => {
    setApiMode('demo');
    resetMockStore('u-citizen');
  });

  async function depositAndVerify(
    kg: number,
    extra: { reviewNote?: string; type?: string; quality?: 'good' | 'normal' | 'low' } = {},
  ) {
    await api.login({ email: 'vatandas@demo.waste', password: DEMO_PASSWORD });
    const dep = await api.createDeposit({
      wasteTypeId: extra.type ?? wasteTypeId,
      collectionPointId,
      declaredWeightKg: kg,
    });
    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    const verified = await api.verifyDeposit(dep.id, {
      verifiedWeightKg: kg,
      quality: extra.quality ?? 'normal',
      weightSource: 'MANUAL',
      ...(extra.reviewNote ? { reviewNote: extra.reviewNote } : {}),
    });
    await api.login({ email: 'vatandas@demo.waste', password: DEMO_PASSWORD });
    return verified;
  }

  it('/me/limits gercekci kullanim ve sinirlari doner', async () => {
    const limits = await api.myLimits();
    expect(limits.day).toMatchObject({ maxKg: 10, maxDeposits: 3 });
    expect(limits.week.maxKg).toBe(35);
    expect(limits.month.maxKg).toBe(100);
    expect(limits.month.usedKg).toBeLessThanOrEqual(limits.month.maxKg);
  });

  it('gunluk 3 teslimden sonra 4.su DAILY_DEPOSIT_LIMIT ile reddedilir', async () => {
    for (let i = 0; i < 3; i++) {
      await api.createDeposit({ wasteTypeId, collectionPointId, declaredWeightKg: 1 });
    }
    await expect(api.createDeposit({ wasteTypeId, collectionPointId, declaredWeightKg: 1 })).rejects.toMatchObject({
      code: 'DAILY_DEPOSIT_LIMIT',
    });
    expect((await api.myLimits()).day.deposits).toBe(3);
  });

  it('8 kg ustu teslim notsuz 422 REVIEW_NOTE_REQUIRED, notlu dogrulanir', async () => {
    const dep = await api.createDeposit({ wasteTypeId, collectionPointId, declaredWeightKg: 9 });
    await api.login({ email: 'gorevli@demo.waste', password: DEMO_PASSWORD });
    const input = { verifiedWeightKg: 9, quality: 'normal' as const, weightSource: 'MANUAL' as const };
    await expect(api.verifyDeposit(dep.id, input)).rejects.toMatchObject({
      status: 422,
      code: 'REVIEW_NOTE_REQUIRED',
    });
    await expect(api.verifyDeposit(dep.id, { ...input, reviewNote: 'kisa' })).rejects.toMatchObject({
      code: 'REVIEW_NOTE_REQUIRED',
    });
    await expect(
      api.verifyDeposit(dep.id, { ...input, reviewNote: 'Tartim iki kez dogrulandi.' }),
    ).resolves.toMatchObject({ status: 'VERIFIED' });
  });

  it('sinir dolunca teslim VERIFIED kalir, puan eksik verilir, CO2e gercek agirliktan', async () => {
    const first = await depositAndVerify(9, { reviewNote: 'Tartim iki kez dogrulandi.' });
    const before = await api.myLimits();
    const room = before.day.maxKg - before.day.usedKg;
    expect(first.capped).toBe(false);
    const second = await depositAndVerify(9, { reviewNote: 'Tartim iki kez dogrulandi.' });
    expect(second.status).toBe('VERIFIED');
    expect(second.capped).toBe(true);
    expect(second.pointedKg).toBeLessThan(9);
    expect(second.pointedKg).toBeLessThanOrEqual(Math.max(0, room));
    expect(second.co2eAvoidedKg).toBeCloseTo(9 * 0.5952479, 1);
  });

  it('GIFT_CARD ve UTILITY_BILL etkin; hediye ceki kuponu tutar ve son gecerlilik tasir', async () => {
    const offers = await api.rewardOffers();
    expect(offers.find((o) => o.id === 'off-gift')?.enabled).toBe(true);
    expect(offers.find((o) => o.id === 'off-utility')?.enabled).toBe(true);
    // Yuksek katsayili atik, iyi kalite: 3 teslim (12 kg, gunluk 10 kg'a takilir) bakiyeyi 250 WP ustune cikarir.
    for (let i = 0; i < 3; i++) await depositAndVerify(4, { type: 'wt-food', quality: 'good' });

    const gift = await api.redeemOffer('off-gift', { idempotencyKey: 'idem-gift-key-0001' });
    expect(gift.voucher).toMatchObject({ faceValueTry: 50, code: gift.code });
    expect(gift.voucher?.subscriberMask ?? null).toBeNull();
    expect(Date.parse(gift.voucher!.expiresAt)).toBeGreaterThan(Date.now());
  });

  it('UTILITY_BILL subscriberRef olmadan veya gecersizse 422', async () => {
    for (const subscriberRef of [undefined, '12345', '123456789012345678901', '12ab5678']) {
      await expect(
        api.redeemOffer('off-utility', { idempotencyKey: 'idem-util-key-0001', subscriberRef }),
      ).rejects.toMatchObject({ status: 422 });
    }
  });

  it('abone maskesi yalniz son 4 haneyi gosterir', () => {
    expect(maskSubscriber('1234567890')).toBe('******7890');
    expect(maskSubscriber('123456')).toBe('**3456');
  });
});
