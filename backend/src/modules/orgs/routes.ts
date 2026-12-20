import { Router } from 'express';
import type { Request } from 'express';
import { requireAuth } from '../../middleware/auth.ts';
import { ipLimiter } from '../../shared/rate-limit.ts';
import { createOrgsControllers } from './controller.ts';

export const ORGS_WINDOW_MS = 15 * 60 * 1000;
export const ORG_CREATE_LIMIT = 10;
export const ORG_JOIN_LIMIT = 20;
export const ORG_INVITE_LIMIT = 30;

export interface OrgsRouterOptions {
  now?: () => Date;
  orgsWindowMs?: number;
  orgCreateLimit?: number;
  orgJoinLimit?: number;
  orgInviteLimit?: number;
}

/** Uclar requireAuth arkasinda: anahtar oturumdaki kullanici (yoksa IP). */
function userKey(req: Request): string {
  return req.user ? JSON.stringify(['user', req.user.id]) : JSON.stringify(['ip', req.ip ?? 'unknown']);
}

/** V5 (T-114): kurum olusturma, davet, katilim ve kurum paneli. */
export function createOrgsRouter(options: OrgsRouterOptions = {}): Router {
  const router = Router();
  const now = options.now ?? (() => new Date());
  const controllers = createOrgsControllers(now);
  const windowMs = options.orgsWindowMs ?? ORGS_WINDOW_MS;

  const createLimiter = ipLimiter(
    windowMs,
    options.orgCreateLimit ?? ORG_CREATE_LIMIT,
    'Cok fazla kurum olusturma istegi. Lutfen daha sonra tekrar deneyin.',
    false,
    userKey,
  );
  // Davet kodu tahminine karsi en siki limit katilimda.
  const joinLimiter = ipLimiter(
    windowMs,
    options.orgJoinLimit ?? ORG_JOIN_LIMIT,
    'Cok fazla katilim denemesi. Lutfen daha sonra tekrar deneyin.',
    false,
    userKey,
  );
  const inviteLimiter = ipLimiter(
    windowMs,
    options.orgInviteLimit ?? ORG_INVITE_LIMIT,
    'Cok fazla davet kodu istegi. Lutfen daha sonra tekrar deneyin.',
    false,
    userKey,
  );

  router.post('/orgs', requireAuth, createLimiter, controllers.postOrg);
  // /orgs/me ve /orgs/join, /orgs/:orgId/* yollarindan once tanimlanmali.
  router.get('/orgs/me', requireAuth, controllers.getMyOrgs);
  router.post('/orgs/join', requireAuth, joinLimiter, controllers.postJoinOrg);
  router.post('/orgs/:orgId/invites', requireAuth, inviteLimiter, controllers.postOrgInvite);
  router.get('/orgs/:orgId/dashboard', requireAuth, controllers.getOrgDashboardHandler);

  return router;
}
