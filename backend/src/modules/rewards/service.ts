import { randomInt } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { loadCoefficients } from '../../config/coefficients.ts';
import { computeLoyalty, planLoyaltyWindow, type LoyaltyPointEntry, type LoyaltySettled } from '../../engine/index.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import { prisma } from '../../shared/db.ts';
import { AppError, Errors } from '../../shared/errors.ts';
import { getMethodology } from '../../shared/methodology.ts';
import { parseOutput } from '../../shared/output.ts';
import { toKeysetPage, type KeysetCursor, type KeysetPage } from '../../shared/pagination.ts';
import { gToKg, whToKwh } from '../../shared/units.ts';
import { runLedgerTransaction } from '../ledger/repository.ts';
import { appendEvent } from '../ledger/service.ts';
import { hashSubscriberRef, maskSubscriberRef, deriveSubscriberKey } from './subscriber.ts';
import {
  findAllRewardOffers,
  findLedgerEventIdBySeq,
  findLedgerEventIdsBySeqs,
  findPointTransactionsByUser,
  findRedemptionByIdempotencyKey,
  findRedemptionsByUser,
  findRewardOfferById,
  aggregateLoyaltySettled,
  findLoyaltyRows,
  findLoyaltyWindowRows,
  findSpendRange,
  readCitizenSummarySnapshot,
  sumVerifiedWeightG,
  type LoyaltyTxRow,
  type PointTransactionRow,
  type RedemptionWithOfferRow,
  type RewardOfferRow,
} from './repository.ts';
import {
  citizenSummaryOutSchema,
  loyaltyOutSchema,
  pointTransactionOutSchema,
  redemptionOutSchema,
  rewardOfferOutSchema,
  type CitizenSummaryOut,
  type LoyaltyOut,
  type PointTransactionOut,
  type RedeemIn,
  type VoucherOut,
  type RedemptionOut,
  type RewardOfferOut,
} from './schemas.ts';

const PHASE2_DISABLED_REASON = 'Faz 2: hukuki gorus ve kurum anlasmasi bekleniyor';
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const REDEMPTION_CODE_LEN = 8;
const VOUCHER_VALIDITY_DAYS = 90;
const MS_PER_DAY = 86_400_000;

/** Partner kuponu ureten teklif turleri (ADR-0010 "Partner kuponu"). */
const VOUCHER_TYPES: ReadonlySet<string> = new Set(['GIFT_CARD', 'UTILITY_BILL']);

interface VoucherFields {
  partnerId: string | null;
  faceValueTry: number | null;
  expiresAt: Date | null;
  subscriberHash: string | null;
  subscriberMask: string | null;
}

const coefficients = loadCoefficients();

function generateRedemptionCode(): string {
  let suffix = '';
  for (let i = 0; i < REDEMPTION_CODE_LEN; i += 1) {
    suffix += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)] ?? '0';
  }
  return `WST-${suffix}`;
}

function splitLoyaltyEntries(
  transactions: readonly LoyaltyTxRow[],
): { earns: LoyaltyPointEntry[]; spends: LoyaltyPointEntry[] } {
  const earns: LoyaltyPointEntry[] = [];
  const spends: LoyaltyPointEntry[] = [];
  for (const row of transactions) {
    if (row.type === 'EARN' && row.amount > 0) {
      earns.push({ points: row.amount, at: row.createdAt });
    } else if ((row.type === 'SPEND' || row.type === 'REVERSAL') && row.amount !== 0) {
      spends.push({ points: Math.abs(row.amount), at: row.createdAt });
    }
  }
  return { earns, spends };
}

interface LoyaltyEntries {
  earns: LoyaltyPointEntry[];
  spends: LoyaltyPointEntry[];
  settled?: LoyaltySettled;
}

// Bu satir sayisina kadar tum islemler tek sorguyla okunur; ustunde pencere + veritabani toplamlari kullanilir.
const LOYALTY_FULL_LOAD_ROWS = 100;
const EPOCH = new Date(0);

/**
 * Sadakat girdisini hazirlar. Kucuk hesaplarda tum satirlar; buyuklerde yalnizca sonucu etkileyebilecek
 * pencere satirlari + harcamanin dokunamadigi kazanclarin DB toplamlari (sonuc tam okumayla aynidir).
 */
async function loadLoyaltyEntries(
  db: Prisma.TransactionClient | typeof prisma,
  userId: string,
  now: Date,
): Promise<LoyaltyEntries> {
  const head = await findLoyaltyRows(db, userId, LOYALTY_FULL_LOAD_ROWS + 1);
  if (head.length <= LOYALTY_FULL_LOAD_ROWS) return splitLoyaltyEntries(head);

  const range = await findSpendRange(db, userId, now);
  const window = planLoyaltyWindow(coefficients, now, range.first);
  const touchedUntil = range.last ?? EPOCH;
  const [rows, settled] = await Promise.all([
    findLoyaltyWindowRows(db, userId, now, window, touchedUntil),
    aggregateLoyaltySettled(db, userId, now, window, touchedUntil),
  ]);
  return { ...splitLoyaltyEntries(rows), settled };
}

function toPointTransactionOut(row: PointTransactionRow): PointTransactionOut {
  return parseOutput(pointTransactionOutSchema, {
    id: row.id,
    depositId: row.depositId,
    amount: row.amount,
    type: row.type,
    createdAt: row.createdAt.toISOString(),
  });
}

function toRewardOfferOut(row: RewardOfferRow): RewardOfferOut {
  const effectiveEnabled = row.enabled;
  const disabledReason = effectiveEnabled ? null : (row.disabledReason ?? PHASE2_DISABLED_REASON);

  return parseOutput(rewardOfferOutSchema, {
    id: row.id,
    partnerName: row.partnerName,
    title: row.title,
    description: row.description,
    type: row.type,
    pointCost: row.pointCost,
    stock: row.stock,
    validUntil: row.validUntil.toISOString(),
    enabled: effectiveEnabled,
    disabledReason,
    faceValueTry: row.faceValueTry,
  });
}

function toVoucherOut(row: RedemptionWithOfferRow): VoucherOut | undefined {
  if (row.faceValueTry === null || row.expiresAt === null) return undefined;
  return {
    code: row.code,
    faceValueTry: row.faceValueTry,
    expiresAt: row.expiresAt.toISOString(),
    ...(row.subscriberMask ? { subscriberMask: row.subscriberMask } : {}),
  };
}

function toRedemptionOut(row: RedemptionWithOfferRow, eventId: string): RedemptionOut {
  return parseOutput(redemptionOutSchema, {
    voucher: toVoucherOut(row),
    id: row.id,
    offer: toRewardOfferOut(row.offer),
    pointCost: row.pointCost,
    code: row.code,
    createdAt: row.createdAt.toISOString(),
    eventId,
  });
}

function assertOfferRedeemable(offer: RewardOfferRow | null, now: Date): asserts offer is RewardOfferRow {
  if (!offer) {
    throw Errors.notFound('Odul teklifi');
  }
  if (!offer.enabled) {
    throw new AppError(
      422,
      'OFFER_DISABLED',
      offer.disabledReason ?? PHASE2_DISABLED_REASON,
    );
  }
  if (offer.validUntil <= now) {
    throw new AppError(422, 'OFFER_EXPIRED', 'Bu odul teklifinin gecerlilik suresi dolmustur.');
  }
}

/** Ozet hicbir hesap yapmaz; veritabanindaki VERIFIED alanlari ve puan defterini toplar. */
export async function getCitizenSummary(user: AuthUser): Promise<CitizenSummaryOut> {
  const snapshot = await readCitizenSummarySnapshot(user.id);

  return parseOutput(citizenSummaryOutSchema, {
    pointsBalance: snapshot.pointsBalance,
    verifiedKg: gToKg(snapshot.verifiedWeightG),
    co2eAvoidedKg: gToKg(snapshot.co2eAvoidedG),
    energyKwh: whToKwh(snapshot.energyWh),
    pendingCount: snapshot.pendingCount,
    methodology: getMethodology(),
  });
}

export async function listMyPointTransactions(
  user: AuthUser,
  limit: number,
  cursor?: KeysetCursor,
): Promise<KeysetPage<PointTransactionOut>> {
  const page = toKeysetPage(await findPointTransactionsByUser(user.id, limit + 1, cursor), limit);
  return { items: page.rows.map(toPointTransactionOut), nextCursor: page.nextCursor };
}

export async function getMyLoyalty(user: AuthUser, now: Date = new Date()): Promise<LoyaltyOut> {
  const [entries, verifiedWeightG] = await Promise.all([
    loadLoyaltyEntries(prisma, user.id, now),
    sumVerifiedWeightG(prisma, user.id),
  ]);
  const loyalty = computeLoyalty({
    ...entries,
    verifiedKg: gToKg(verifiedWeightG),
    now,
    cfg: coefficients,
  });
  return parseOutput(loyaltyOutSchema, loyalty);
}

export async function listRewardOffers(): Promise<RewardOfferOut[]> {
  const rows = await findAllRewardOffers();
  return rows.map(toRewardOfferOut);
}

export async function listMyRedemptions(
  user: AuthUser,
  limit: number,
  cursor?: KeysetCursor,
): Promise<KeysetPage<RedemptionOut>> {
  const page = toKeysetPage(await findRedemptionsByUser(user.id, limit + 1, cursor), limit);
  const rows = page.rows.filter(
    (row): row is RedemptionWithOfferRow & { ledgerSeq: number } => row.ledgerSeq !== null,
  );
  const eventRows = await findLedgerEventIdsBySeqs(rows.map((r) => r.ledgerSeq));
  const eventIdBySeq = new Map(eventRows.map((e) => [e.seq, e.eventId]));

  const items = rows.map((row) => {
    const eventId = eventIdBySeq.get(row.ledgerSeq);
    if (!eventId) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Harcama defter olayi bulunamadi.');
    }
    return toRedemptionOut(row, eventId);
  });
  return { items, nextCursor: page.nextCursor };
}

async function resolveExistingRedemption(
  existing: RedemptionWithOfferRow,
  offerId: string,
  client: Prisma.TransactionClient | typeof prisma,
): Promise<{ status: 200; redemption: RedemptionOut }> {
  if (existing.offerId !== offerId) {
    throw new AppError(
      409,
      'IDEMPOTENCY_CONFLICT',
      'Bu islem anahtari daha once farkli bir odul teklifi icin kullanilmistir.',
    );
  }
  if (existing.ledgerSeq === null) throw Errors.notFound('Harcama');
  const eventRow = await findLedgerEventIdBySeq(client, existing.ledgerSeq);
  if (!eventRow) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Harcama defter olayi bulunamadi.');
  }
  return { status: 200, redemption: toRedemptionOut(existing, eventRow.eventId) };
}

/** Kupon alanlarini hazirlar; UTILITY_BILL'de abone numarasi dogrulanir, yalniz HMAC ozeti + maske doner. */
function prepareVoucherFields(offer: RewardOfferRow, input: RedeemIn, now: Date): VoucherFields {
  const none: VoucherFields = {
    partnerId: offer.partnerId,
    faceValueTry: null,
    expiresAt: null,
    subscriberHash: null,
    subscriberMask: null,
  };
  if (!VOUCHER_TYPES.has(offer.type)) return none;
  if (offer.faceValueTry === null || offer.partnerId === null) {
    throw new AppError(422, 'OFFER_DISABLED', 'Bu teklifin kupon tutari veya partneri tanimli degil.');
  }
  const voucher: VoucherFields = {
    ...none,
    faceValueTry: offer.faceValueTry,
    expiresAt: new Date(now.getTime() + VOUCHER_VALIDITY_DAYS * MS_PER_DAY),
  };
  if (offer.type !== 'UTILITY_BILL') return voucher;
  if (!input.subscriberRef) {
    throw new AppError(422, 'VALIDATION_ERROR', 'subscriberRef: Abone numarasi zorunludur.');
  }
  const key = deriveSubscriberKey();
  return {
    ...voucher,
    subscriberHash: hashSubscriberRef(input.subscriberRef, key),
    subscriberMask: maskSubscriberRef(input.subscriberRef),
  };
}

/**
 * Tek transaction icinde puan harcama: bakiye kontrolu + kosullu stok azaltimi +
 * PointTransaction SPEND + REDEEM defter olayi + Redemption kaydi.
 */
export async function redeemRewardOffer(
  user: AuthUser,
  offerId: string,
  input: RedeemIn,
  now: Date = new Date(),
): Promise<{ status: 200 | 201; redemption: RedemptionOut }> {
  const preExisting = await findRedemptionByIdempotencyKey(prisma, user.id, input.idempotencyKey);
  if (preExisting) {
    return resolveExistingRedemption(preExisting, offerId, prisma);
  }

  const preOffer = await findRewardOfferById(prisma, offerId);
  assertOfferRedeemable(preOffer, now);

  try {
    return await runLedgerTransaction(async (tx) => {
      const existing = await findRedemptionByIdempotencyKey(tx, user.id, input.idempotencyKey);
      if (existing) {
        return resolveExistingRedemption(existing, offerId, tx);
      }

      const offer = await findRewardOfferById(tx, offerId);
      assertOfferRedeemable(offer, now);
      const voucherFields = prepareVoucherFields(offer, input, now);

      const loyalty = computeLoyalty({
        ...(await loadLoyaltyEntries(tx, user.id, now)),
        verifiedKg: 0,
        now,
        cfg: coefficients,
      });
      if (loyalty.balance < offer.pointCost) {
        throw new AppError(409, 'INSUFFICIENT_POINTS', 'Bu odul icin yeterli puan bakiyeniz yok.');
      }

      const stockResult = await tx.rewardOffer.updateMany({
        where: {
          id: offerId,
          stock: { gt: 0 },
          enabled: true,
          validUntil: { gt: now },
        },
        data: { stock: { decrement: 1 } },
      });
      if (stockResult.count === 0) {
        throw new AppError(409, 'OUT_OF_STOCK', 'Bu odul teklifinin stogu tukenmistir.');
      }

      const ledgerEvent = await appendEvent(tx, {
        userId: user.id,
        type: 'REDEEM',
        points: -offer.pointCost,
        grams: 0,
        coefficientVersion: coefficients.version,
      });

      await tx.pointTransaction.create({
        data: {
          userId: user.id,
          depositId: null,
          amount: -offer.pointCost,
          type: 'SPEND',
          idempotencyKey: `redeem:${user.id}:${input.idempotencyKey}`,
          ledgerSeq: ledgerEvent.seq,
          createdAt: now,
        },
      });

      const created = await tx.redemption.create({
        data: {
          userId: user.id,
          offerId: offer.id,
          pointCost: offer.pointCost,
          code: generateRedemptionCode(),
          idempotencyKey: input.idempotencyKey,
          ledgerSeq: ledgerEvent.seq,
          createdAt: now,
          ...voucherFields,
        },
        include: { offer: true },
      });

      return { status: 201 as const, redemption: toRedemptionOut(created, ledgerEvent.eventId) };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const existing = await findRedemptionByIdempotencyKey(prisma, user.id, input.idempotencyKey);
      if (existing) {
        return resolveExistingRedemption(existing, offerId, prisma);
      }
    }
    throw error;
  }
}
