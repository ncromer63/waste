p='src/services/mockApi.ts'
s=open(p,encoding='utf-8').read()
a=s.index("    let subscriberMask: string | null = null;")
b=s.index("    offer.stock -= 1;")
block=s[a:b]
s=s[:a]+s[b:]
anchor="    if (offer.stock <= 0) {\n      throw new ApiError(409, 'OUT_OF_STOCK'"
assert s.count(anchor)==1
s=s.replace(anchor,block+anchor)
s=s.replace("function maskSubscriber","export function maskSubscriber")
open(p,'w',encoding='utf-8').write(s)

p='src/services/mockApi.test.ts'
s=open(p,encoding='utf-8').read()
i=s.index("  it('GIFT_CARD ve UTILITY_BILL etkin;")
s=s[:i]+"""  it('GIFT_CARD ve UTILITY_BILL etkin; hediye ceki kuponu tutar ve son gecerlilik tasir', async () => {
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
"""
s=s.replace("import { DEMO_PASSWORD, resetMockStore }","import { DEMO_PASSWORD, maskSubscriber, resetMockStore }")
s=s.replace("""  async function depositAndVerify(kg: number, extra: { reviewNote?: string } = {}) {
    await api.login({ email: 'vatandas@demo.waste', password: DEMO_PASSWORD });
    const dep = await api.createDeposit({ wasteTypeId, collectionPointId, declaredWeightKg: kg });""","""  async function depositAndVerify(
    kg: number,
    extra: { reviewNote?: string; type?: string; quality?: 'good' | 'normal' | 'low' } = {},
  ) {
    await api.login({ email: 'vatandas@demo.waste', password: DEMO_PASSWORD });
    const dep = await api.createDeposit({
      wasteTypeId: extra.type ?? wasteTypeId,
      collectionPointId,
      declaredWeightKg: kg,
    });""")
s=s.replace("""      verifiedWeightKg: kg,
      quality: 'normal',
      weightSource: 'MANUAL',
      ...extra,
    });""","""      verifiedWeightKg: kg,
      quality: extra.quality ?? 'normal',
      weightSource: 'MANUAL',
      ...(extra.reviewNote ? { reviewNote: extra.reviewNote } : {}),
    });""")
open(p,'w',encoding='utf-8').write(s)

# screens tests
p='src/app/screens.test.tsx'
s=open(p,encoding='utf-8').read()
s=s.replace("import { StoreOfferCard, createIdempotencyKeys, isDefinitiveRedeemFailure }","import {\n  StoreOfferCard,\n  SubscriberField,\n  createIdempotencyKeys,\n  isDefinitiveRedeemFailure,\n}")
s=s.replace("import { LoyaltyCard, ReceiptRow }","import { LimitsCard, LoyaltyCard, ReceiptRow }")
s=s.replace("import { verifiedMessage }","import { VoucherDetails } from '../components/ui/VoucherDetails.tsx';\nimport { CappedNotice } from '../features/deposits/DepositPage.tsx';\nimport { verifiedMessage }")
s=s.replace("import { ApiError } from '../services/api.ts';","import { ApiError, errorMessage } from '../services/api.ts';\nimport { parseSubscriberRef, validateReviewNote } from '../services/validation.ts';")
s=s.rstrip()
assert s.endswith("});")
s+="""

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
"""
open(p,'w',encoding='utf-8').write(s)
