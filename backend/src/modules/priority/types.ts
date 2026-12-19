import type { PendingTypeLoad, PriorityResult } from '../../engine/index.ts';

export type { PendingTypeLoad, PriorityLevel, PriorityLevelReason, PriorityResult } from '../../engine/index.ts';

/** Uca enjekte edilen hesap: server.ts engine'in calculateCollectionPriority fonksiyonunu katsayilarla baglar. */
export type CollectionPriorityCalculator = (
  capacityKg: number,
  loads: PendingTypeLoad[],
  now: Date,
) => PriorityResult;
