import { Router } from 'express';
import { requireRole } from '../../middleware/auth.ts';
import { createGetCollectionPriority } from './controller.ts';
import type { CollectionPriorityCalculator } from './types.ts';

export interface PriorityRouterOptions {
  calculate?: CollectionPriorityCalculator;
  now?: () => Date;
}

/** T-71: toplama onceligi ucu. Hesaplayici verilmezse bos router doner (404). */
export function createPriorityRouter(options: PriorityRouterOptions = {}): Router {
  const router = Router();
  if (!options.calculate) return router;
  const now = options.now ?? (() => new Date());
  router.get(
    '/operator/collection-priority',
    requireRole('OPERATOR', 'ADMIN'),
    createGetCollectionPriority(options.calculate, now),
  );
  return router;
}
