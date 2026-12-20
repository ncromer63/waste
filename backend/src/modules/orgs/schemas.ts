import { z } from 'zod';

export const organizationTypeSchema = z.enum([
  'KAMPUS',
  'BELEDIYE',
  'ISLETME',
  'OKUL',
  'APARTMAN',
]);
export type OrganizationType = z.infer<typeof organizationTypeSchema>;

export const membershipRoleSchema = z.enum(['ORG_ADMIN', 'MEMBER']);
export type MembershipRole = z.infer<typeof membershipRoleSchema>;

/** contracts/openapi.yaml: OrganizationIn. */
export const organizationInSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Kurum adi en az 2 karakter olmalidir.')
    .max(120, 'Kurum adi en fazla 120 karakter olmalidir.'),
  type: organizationTypeSchema,
});
export type OrganizationIn = z.infer<typeof organizationInSchema>;

/** contracts/openapi.yaml: Organization. */
export const organizationOutSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: organizationTypeSchema,
  createdAt: z.string(),
});
export type OrganizationOut = z.infer<typeof organizationOutSchema>;

/** contracts/openapi.yaml: Membership. */
export const membershipOutSchema = z.object({
  organization: organizationOutSchema,
  role: membershipRoleSchema,
  joinedAt: z.string(),
});
export type MembershipOut = z.infer<typeof membershipOutSchema>;

export const inviteOutSchema = z.object({
  code: z.string(),
  expiresAt: z.string(),
});
export type InviteOut = z.infer<typeof inviteOutSchema>;

export const joinOrgInSchema = z.object({
  code: z
    .string()
    .trim()
    .min(8, 'Davet kodu en az 8 karakter olmalidir.')
    .max(64, 'Davet kodu en fazla 64 karakter olmalidir.'),
});
export type JoinOrgIn = z.infer<typeof joinOrgInSchema>;

/** contracts/openapi.yaml: OrgDashboard. */
export const orgDashboardOutSchema = z.object({
  organization: organizationOutSchema,
  memberCount: z.number().int().nonnegative(),
  verifiedKg: z.number(),
  co2eAvoidedKg: z.number(),
  energyKwh: z.number(),
  points: z.number().int(),
  leaderboard: z.array(
    z.object({
      alias: z.string(),
      verifiedKg: z.number(),
    }),
  ),
  includesDemoData: z.boolean(),
  coefficientVersion: z.string(),
});
export type OrgDashboardOut = z.infer<typeof orgDashboardOutSchema>;
