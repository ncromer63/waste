import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.ts';
import { createOrgsControllers } from './controller.ts';

export interface OrgsRouterOptions {
  now?: () => Date;
}

/** V5 (T-114): kurum olusturma, davet, katilim ve kurum paneli. */
export function createOrgsRouter(options: OrgsRouterOptions = {}): Router {
  const router = Router();
  const now = options.now ?? (() => new Date());
  const controllers = createOrgsControllers(now);

  router.post('/orgs', requireAuth, controllers.postOrg);
  // /orgs/me ve /orgs/join, /orgs/:orgId/* yollarindan once tanimlanmali.
  router.get('/orgs/me', requireAuth, controllers.getMyOrgs);
  router.post('/orgs/join', requireAuth, controllers.postJoinOrg);
  router.post('/orgs/:orgId/invites', requireAuth, controllers.postOrgInvite);
  router.get('/orgs/:orgId/dashboard', requireAuth, controllers.getOrgDashboardHandler);

  return router;
}
