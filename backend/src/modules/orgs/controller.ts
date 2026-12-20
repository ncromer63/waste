import type { RequestHandler } from 'express';
import { joinOrgInSchema, organizationInSchema } from './schemas.ts';
import {
  createOrganization,
  createOrgInvite,
  getOrgDashboard,
  joinOrganization,
  listMyOrganizations,
} from './service.ts';

export function createOrgsControllers(now: () => Date) {
  const postOrg: RequestHandler = async (req, res) => {
    const input = organizationInSchema.parse(req.body);
    res.status(201).json(await createOrganization(req.user!, input, now()));
  };

  const getMyOrgs: RequestHandler = async (req, res) => {
    res.json(await listMyOrganizations(req.user!));
  };

  const postOrgInvite: RequestHandler = async (req, res) => {
    res.status(201).json(await createOrgInvite(req.user!, String(req.params.orgId), now()));
  };

  const postJoinOrg: RequestHandler = async (req, res) => {
    const input = joinOrgInSchema.parse(req.body);
    res.status(200).json(await joinOrganization(req.user!, input, now()));
  };

  const getOrgDashboardHandler: RequestHandler = async (req, res) => {
    res.json(await getOrgDashboard(req.user!, String(req.params.orgId)));
  };

  return {
    postOrg,
    getMyOrgs,
    postOrgInvite,
    postJoinOrg,
    getOrgDashboardHandler,
  };
}
