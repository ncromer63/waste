import type { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db.ts';
import { AppError } from '../../shared/errors.ts';
import { gToKg } from '../../shared/units.ts';
import { loadCoefficients } from '../../config/coefficients.ts';
import { periodStarts, usedKgByPeriod, type PeriodStarts, type UsedKg } from '../../engine/index.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import { countDepositsSince, findPointedSince } from './repository.ts';
import { limitsOutSchema, type LimitsOut } from './schemas.ts';
import { parseOutput } from '../../shared/output.ts';

const coefficients = loadCoefficients();
const { limits } = coefficients;

export function currentPeriods(now: Date = new Date()): PeriodStarts {
  return periodStarts(now, limits.utcOffsetMinutes);
}

/** Servis yalniz kullanilan miktari okur; kalan hak hesabi engine'dedir. */
export async function readUsedKg(
  db: Prisma.TransactionClient,
  userId: string,
  starts: PeriodStarts,
): Promise<UsedKg> {
  const rows = await findPointedSince(db, userId, starts.month);
  const entries = rows.map((r) => ({ at: r.at, pointedKg: gToKg(r.pointedWeightG) }));
  return usedKgByPeriod(entries, starts);
}

export async function assertDailyDepositRoom(
  tx: Prisma.TransactionClient,
  userId: string,
  maxPerDay: number = limits.perUser.maxDepositsPerDay,
  now: Date = new Date(),
): Promise<void> {
  if ((await countDepositsSince(tx, userId, currentPeriods(now).day)) >= maxPerDay) {
    throw new AppError(
      429,
      'DAILY_DEPOSIT_LIMIT',
      `Gunluk en fazla ${maxPerDay} teslim yapabilirsiniz. Yarin tekrar deneyin.`,
    );
  }
}

export async function getMyLimits(user: AuthUser, now: Date = new Date()): Promise<LimitsOut> {
  const starts = currentPeriods(now);
  const [used, deposits] = await prisma.$transaction(async (tx) => [
    await readUsedKg(tx, user.id, starts),
    await countDepositsSince(tx, user.id, starts.day),
  ]);
  const max = limits.perUser;
  return parseOutput(limitsOutSchema, {
    day: { usedKg: used.day, maxKg: max.maxPointKgPerDay, deposits, maxDeposits: max.maxDepositsPerDay },
    week: { usedKg: used.week, maxKg: max.maxPointKgPerWeek },
    month: { usedKg: used.month, maxKg: max.maxPointKgPerMonth },
    coefficientVersion: coefficients.version,
  });
}
