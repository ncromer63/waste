import { loadCoefficients } from '../../config/coefficients.ts';
import { EngineError } from '../../engine/index.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import { Errors } from '../../shared/errors.ts';
import { gToKg } from '../../shared/units.ts';
import {
  readCollectionPrioritySnapshot,
  type PendingPointWasteGroupRow,
  type PriorityPointRow,
} from './repository.ts';
import { collectionPriorityOutSchema, type CollectionPriorityOut } from './schemas.ts';
import type { CollectionPriorityCalculator, PendingTypeLoad } from './types.ts';

/** Cikis semasi sunucu tarafli bir sozlesmedir: ihlal istemci hatasi (422) degil, 500 olur. */
function toCollectionPriorityOut(value: unknown, pointId: string): CollectionPriorityOut {
  const parsed = collectionPriorityOutSchema.safeParse(value);
  if (!parsed.success) throw new Error(`collection-priority output invalid: pointId=${pointId}`);
  return parsed.data;
}

function operatorIdFor(user: AuthUser): string | undefined {
  if (user.role === 'ADMIN') return undefined;
  if (user.role === 'OPERATOR') return user.id;
  throw Errors.forbidden();
}

// Float64 gosteriminde yarim birimlerin asagi yuvarlanmasini onleyerek 1 ondaliga yuvarlar.
function roundTenths(value: number): number {
  const rounded = Math.round(value * 10 * (1 + Number.EPSILON)) / 10;
  return rounded === 0 ? 0 : rounded;
}

function compareStringsAsc(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

// Sira: score azalan (null sonda) -> oldestPendingAt artan (null sonda) -> name artan.
function compareCollectionPriority(a: CollectionPriorityOut, b: CollectionPriorityOut): number {
  if (a.score !== b.score) {
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    return b.score - a.score;
  }

  if (a.oldestPendingAt !== b.oldestPendingAt) {
    if (a.oldestPendingAt === null) return 1;
    if (b.oldestPendingAt === null) return -1;
    const diff = Date.parse(a.oldestPendingAt) - Date.parse(b.oldestPendingAt);
    if (diff !== 0) return diff;
  }

  return compareStringsAsc(a.name, b.name);
}

function summarizePointGroups(groups: PendingPointWasteGroupRow[]): {
  pendingCount: number;
  totalDeclaredWeightG: number;
  oldestPendingAt: Date | null;
} {
  let pendingCount = 0;
  let totalDeclaredWeightG = 0;
  let oldestPendingAt: Date | null = null;

  for (const group of groups) {
    pendingCount += group.pendingCount;
    totalDeclaredWeightG += group.declaredWeightG;
    if (
      group.oldestCreatedAt !== null &&
      (oldestPendingAt === null || group.oldestCreatedAt.getTime() < oldestPendingAt.getTime())
    ) {
      oldestPendingAt = group.oldestCreatedAt;
    }
  }

  return { pendingCount, totalDeclaredWeightG, oldestPendingAt };
}

function buildPendingLoads(
  groups: PendingPointWasteGroupRow[],
  wasteTypeCodeById: Map<string, string>,
): PendingTypeLoad[] {
  const loads: PendingTypeLoad[] = [];
  for (const group of groups) {
    const wasteTypeCode = wasteTypeCodeById.get(group.wasteTypeId);
    if (!wasteTypeCode) {
      throw new EngineError('UNKNOWN_WASTE_TYPE', `Bilinmeyen atik turu kimligi: ${group.wasteTypeId}`);
    }
    if (group.oldestCreatedAt === null) {
      throw new EngineError('INVALID_DATE', 'Bekleyen teslim tarihi eksik.');
    }
    loads.push({
      wasteTypeCode,
      declaredWeightG: group.declaredWeightG,
      oldestCreatedAt: group.oldestCreatedAt,
    });
  }
  return loads.sort((a, b) => compareStringsAsc(a.wasteTypeCode, b.wasteTypeCode));
}

function evaluatePointPriority(
  point: PriorityPointRow,
  groups: PendingPointWasteGroupRow[],
  wasteTypeCodeById: Map<string, string>,
  includesDemoData: boolean,
  calculate: CollectionPriorityCalculator,
  now: Date,
): CollectionPriorityOut {
  const { pendingCount, totalDeclaredWeightG, oldestPendingAt } = summarizePointGroups(groups);
  const common = {
    pointId: point.id,
    name: point.name,
    pendingCount,
    pendingDeclaredKg: gToKg(totalDeclaredWeightG),
    oldestPendingAt: oldestPendingAt ? oldestPendingAt.toISOString() : null,
    includesDemoData,
    basis: 'DECLARED_PENDING' as const,
  };

  try {
    const loads = buildPendingLoads(groups, wasteTypeCodeById);
    const result = calculate(point.capacityKg, loads, now);
    return toCollectionPriorityOut(
      {
        ...common,
        score: result.score,
        level: result.level,
        levelReason: result.levelReason,
        components: {
          fill: roundTenths(result.components.fill),
          wait: roundTenths(result.components.wait),
          energy: roundTenths(result.components.energy),
        },
        coefficientVersion: result.coefficientVersion,
        error: null,
      },
      point.id,
    );
  } catch (error) {
    if (!(error instanceof EngineError)) throw error;
    // Yalniz pointId ve code loglanir; kisisel veri yazilmaz.
    console.error(`collection-priority error: pointId=${point.id} code=${error.code}`);
    return toCollectionPriorityOut(
      {
        ...common,
        score: null,
        level: 'UNKNOWN',
        levelReason: null,
        components: null,
        coefficientVersion: loadCoefficients().version,
        error: {
          code: error.code,
          message: error.message,
        },
      },
      point.id,
    );
  }
}

/** Kapsamdaki aktif noktalarin PENDING beyan yukune gore toplama onceligini hesaplar. */
export async function listCollectionPriorities(
  user: AuthUser,
  calculate: CollectionPriorityCalculator,
  nowFn: () => Date,
): Promise<CollectionPriorityOut[]> {
  const snapshot = await readCollectionPrioritySnapshot(operatorIdFor(user));
  const now = nowFn();

  const wasteTypeCodeById = new Map(snapshot.wasteTypes.map((wt) => [wt.id, wt.code]));
  const demoPointIds = new Set(snapshot.demoPointIds);
  const groupsByPointId = new Map<string, PendingPointWasteGroupRow[]>();

  for (const group of snapshot.pendingGroups) {
    const existing = groupsByPointId.get(group.pointId);
    if (existing) {
      existing.push(group);
    } else {
      groupsByPointId.set(group.pointId, [group]);
    }
  }

  const items = snapshot.points.map((point) =>
    evaluatePointPriority(
      point,
      groupsByPointId.get(point.id) ?? [],
      wasteTypeCodeById,
      demoPointIds.has(point.id),
      calculate,
      now,
    ),
  );

  return items.sort(compareCollectionPriority);
}
