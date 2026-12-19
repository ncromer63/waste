import type { RequestHandler } from 'express';
import { Errors } from '../../shared/errors.ts';
import { listCollectionPriorities } from './service.ts';
import type { CollectionPriorityCalculator } from './types.ts';

/** T-71: GET /operator/collection-priority istek isleyicisi. */
export function createGetCollectionPriority(
  calculate: CollectionPriorityCalculator,
  now: () => Date,
): RequestHandler {
  return async (req, res) => {
    if (!req.user) throw Errors.unauthorized();
    res.json(await listCollectionPriorities(req.user, calculate, now));
  };
}
