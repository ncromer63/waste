p='src/services/mockApi.ts'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a))
    s=s.replace(a,b)
rep("  Methodology,\n","  Methodology,\n  MyLimits,\n")
rep("""const VALID_ORG_TYPES""","""// DEMO sinirlari (sunucuda config/coefficients.json limits; burada yalniz taklit).
const DEMO_LIMITS = {
  maxDepositsPerDay: 3,
  maxKgPerDay: 10,
  maxKgPerWeek: 35,
  maxKgPerMonth: 100,
  singleDepositReviewKg: 8,
  minReviewNoteLength: 10,
} as const;

const VOUCHER_VALID_DAYS = 90;
const SUBSCRIBER_REF_PATTERN = /^\\d{6,20}$/;
const DEMO_FACE_VALUE_TRY: Record<string, number> = { 'off-gift': 50, 'off-utility': 25 };

const VALID_ORG_TYPES""")
# offers
rep("""      partnerName: 'Anlaşmalı Market Ağı',""","""      partnerName: 'Demo Market',""")
rep("""      enabled: false,
      disabledReason: 'Hediye çeki kategorisi Faz 1’de kapalıdır; hukuki onay sürecinin ardından açılacaktır.',""","""      enabled: true,
      disabledReason: null,""")
rep("""      partnerName: 'Belediye Su ve Enerji Desteği',
      title: 'Fatura İndirim Desteği',
      description: 'Su veya elektrik faturanıza yansıyan indirim desteği.',""","""      partnerName: 'Demo Doğal Gaz Dağıtım',
      title: '25 TL Doğal Gaz Fatura İndirimi',
      description: 'Abone numaranıza tanımlanan kupon; dağıtım şirketi kuponu kendi sisteminde faturaya uygular.',""")
rep("""      enabled: false,
      disabledReason: 'Fatura desteği EPDK ve belediye entegrasyonu tamamlandıktan sonra açılacaktır.',""","""      enabled: true,
      disabledReason: null,""")
# limits helpers
rep("""function computeLoyaltyForUser""","""const startOfUtcDay = (d: Date): number => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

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

function maskSubscriber(ref: string): string {
  return `${'*'.repeat(Math.max(0, ref.length - 4))}${ref.slice(-4)}`;
}

function computeLoyaltyForUser""")
# deposit create
rep("""    deposits = [created, ...deposits];
    return stripDeposit(created) as T;""","""    if (computeLimitsForUser(user.id).day.deposits >= DEMO_LIMITS.maxDepositsPerDay) {
      throw new ApiError(
        429,
        'DAILY_DEPOSIT_LIMIT',
        'Günlük teslim sınırına ulaştınız. Yarın yeni teslim oluşturabilirsiniz.',
      );
    }
    deposits = [created, ...deposits];
    return stripDeposit(created) as T;""")
rep("""      coefficientVersion: null,
      isDemo: true,
      createdAt: new Date().toISOString(),""","""      coefficientVersion: null,
      pointedKg: null,
      capped: false,
      isDemo: true,
      createdAt: new Date().toISOString(),""")
# verify
rep("""    const verifiedKg = toGrams(input.verifiedWeightKg);
    const points = Math.floor(verifiedKg * target.wasteType.pointFactor * QUALITY_MULTIPLIER[input.quality] + 1e-9);""","""    const verifiedKg = toGrams(input.verifiedWeightKg);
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
    const points = Math.floor(pointedKg * target.wasteType.pointFactor * QUALITY_MULTIPLIER[input.quality] + 1e-9);""")
rep("""    target.points = points;
    target.co2eAvoidedKg = co2eAvoidedKg;""","""    target.points = points;
    target.pointedKg = pointedKg;
    target.capped = pointedKg < verifiedKg;
    target.co2eAvoidedKg = co2eAvoidedKg;""")
# limits endpoint
rep("""  if (method === 'GET' && pathname === '/deposits/me') {""","""  if (method === 'GET' && pathname === '/me/limits') {
    const user = requireAuth();
    return computeLimitsForUser(user.id) as T;
  }

  if (method === 'GET' && pathname === '/deposits/me') {""")
# redeem
rep("""    offer.stock -= 1;
    const now = new Date().toISOString();""","""    let subscriberMask: string | null = null;
    if (offer.type === 'UTILITY_BILL') {
      const ref = (input.subscriberRef ?? '').replace(/[\\s-]/g, '');
      if (!SUBSCRIBER_REF_PATTERN.test(ref)) {
        throw new ApiError(422, 'VALIDATION_ERROR', 'Abone/tesisat numarası 6-20 rakamdan oluşmalıdır.');
      }
      // Duz numara saklanmaz; yalniz maske tutulur.
      subscriberMask = maskSubscriber(ref);
    }

    offer.stock -= 1;
    const now = new Date().toISOString();""")
rep("""      code: `WASTE-${offer.id.slice(4, 8).toUpperCase()}-${String(seq).slice(-4)}`,
      createdAt: now,""","""      code: `WASTE-${offer.id.slice(4, 8).toUpperCase()}-${String(seq).slice(-4)}`,
      voucher:
        offer.type === 'DISCOUNT_CODE'
          ? null
          : {
              code: `WASTE-${offer.id.slice(4, 8).toUpperCase()}-${String(seq).slice(-4)}`,
              faceValueTry: DEMO_FACE_VALUE_TRY[offer.id] ?? 0,
              expiresAt: new Date(Date.parse(now) + VOUCHER_VALID_DAYS * 86_400_000).toISOString(),
              subscriberMask,
            },
      createdAt: now,""")
open(p,'w',encoding='utf-8').write(s)
