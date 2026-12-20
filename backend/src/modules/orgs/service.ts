import { createHash, randomInt } from 'node:crypto';
import { loadCoefficients } from '../../config/coefficients.ts';
import type { AuthUser } from '../../middleware/auth.ts';
import { Errors } from '../../shared/errors.ts';
import { parseOutput } from '../../shared/output.ts';
import { gToKg, whToKwh } from '../../shared/units.ts';
import {
  createOrganizationWithAdmin,
  findMembership,
  findMembershipsByUser,
  findOrgDashboardData,
  insertOrgInvite,
  joinOrganizationByInvite,
  type MembershipWithOrgRow,
  type OrganizationRow,
} from './repository.ts';
import {
  inviteOutSchema,
  membershipOutSchema,
  organizationOutSchema,
  orgDashboardOutSchema,
  type InviteOut,
  type JoinOrgIn,
  type MembershipOut,
  type OrganizationIn,
  type OrganizationOut,
  type OrgDashboardOut,
} from './schemas.ts';

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const INVITE_CODE_LENGTH = 10;
const INVITE_TTL_MS = 7 * 86_400_000;
const INVITE_MAX_USES = 50;

/** Bir kullanicinin olusturabilecegi (ORG_ADMIN oldugu) en fazla kurum sayisi. */
export const MAX_ORGS_PER_USER = 5;
/** Bir kurumda ayni anda aktif (suresi dolmamis, kullanim hakki bitmemis) en fazla davet sayisi. */
export const MAX_ACTIVE_INVITES_PER_ORG = 50;

/**
 * Kurum paneli gizlilik esigi: farkli dogrulanmis katkici sayisi bunun altindaysa siralama,
 * uye bazli kg ve kurum toplamlari gizlenir (kisi cikarimini engeller). Seffaflik defterindeki
 * esikle ayni degerdir (ledger/service.ts PRIVACY_PARTICIPANT_THRESHOLD, disa aktarilmiyor).
 */
export const ORG_PRIVACY_MIN_CONTRIBUTORS = 5;

const ALIAS_PREFIXES = [
  'Fidan',
  'Filiz',
  'Cinar',
  'Mese',
  'Defne',
  'Ladin',
  'Ardic',
  'Ihlamur',
  'Sedir',
  'Zeytin',
] as const;

const coefficients = loadCoefficients();

function generateAlias(): string {
  const word = ALIAS_PREFIXES[randomInt(0, ALIAS_PREFIXES.length)] ?? 'Fidan';
  const suffix = randomInt(1000, 10000);
  return `${word}-${suffix}`;
}

function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    code += CROCKFORD_ALPHABET[randomInt(0, CROCKFORD_ALPHABET.length)] ?? '0';
  }
  return code;
}

export function hashInviteCode(code: string): string {
  return createHash('sha256').update(code.trim().toUpperCase(), 'utf8').digest('hex');
}

function toOrganizationOut(row: OrganizationRow): OrganizationOut {
  return parseOutput(organizationOutSchema, {
    id: row.id,
    name: row.name,
    type: row.type,
    createdAt: row.createdAt.toISOString(),
  });
}

function toMembershipOut(row: MembershipWithOrgRow): MembershipOut {
  return parseOutput(membershipOutSchema, {
    organization: toOrganizationOut(row.organization),
    role: row.role,
    joinedAt: row.joinedAt.toISOString(),
  });
}

export async function createOrganization(
  user: AuthUser,
  input: OrganizationIn,
  now: Date = new Date(),
): Promise<OrganizationOut> {
  const org = await createOrganizationWithAdmin({
    userId: user.id,
    name: input.name,
    type: input.type,
    alias: generateAlias(),
    now,
    maxAdminOrgs: MAX_ORGS_PER_USER,
  });
  return toOrganizationOut(org);
}

export async function listMyOrganizations(user: AuthUser): Promise<MembershipOut[]> {
  const rows = await findMembershipsByUser(user.id);
  return rows.map(toMembershipOut);
}

export async function createOrgInvite(
  user: AuthUser,
  orgId: string,
  now: Date = new Date(),
): Promise<InviteOut> {
  const membership = await findMembership(user.id, orgId);
  if (!membership || membership.role !== 'ORG_ADMIN') {
    throw Errors.forbidden();
  }

  const code = generateInviteCode();
  const codeHash = hashInviteCode(code);
  const expiresAt = new Date(now.getTime() + INVITE_TTL_MS);

  const invite = await insertOrgInvite({
    orgId,
    codeHash,
    expiresAt,
    maxUses: INVITE_MAX_USES,
    createdAt: now,
    maxActiveInvites: MAX_ACTIVE_INVITES_PER_ORG,
  });

  // Duz metin kod yalniz bu yanitta donulur; veritabaninda yalniz SHA-256 ozeti tutulur.
  return parseOutput(inviteOutSchema, {
    code,
    expiresAt: invite.expiresAt.toISOString(),
  });
}

export async function joinOrganization(
  user: AuthUser,
  input: JoinOrgIn,
  now: Date = new Date(),
): Promise<MembershipOut> {
  const membership = await joinOrganizationByInvite({
    userId: user.id,
    codeHash: hashInviteCode(input.code),
    alias: generateAlias(),
    now,
  });
  return toMembershipOut(membership);
}

/**
 * Kurum paneli (Faz 1): guncel uyelerin joinedAt'ten sonra dogrulanan teslimleri.
 * Ad/e-posta ASLA dondurulmez; siralama yalniz takma ad (alias) iledir.
 *
 * Gizlilik esigi: farkli dogrulanmis katkici sayisi ORG_PRIVACY_MIN_CONTRIBUTORS'tan azsa
 * siralama yalniz cagiranin kendi satirini icerir ve kurum toplamlari 0 doner. Sozlesmede
 * (OrgDashboard 0.2.0) toplam alanlari nullable olmadigi icin null yerine 0 kullanilir.
 */
export async function getOrgDashboard(user: AuthUser, orgId: string): Promise<OrgDashboardOut> {
  const membership = await findMembership(user.id, orgId);
  if (!membership) {
    throw Errors.forbidden();
  }

  const data = await findOrgDashboardData(orgId);
  if (!data) {
    throw Errors.forbidden();
  }

  const memberByUserId = new Map(
    data.memberships.map((m) => [
      m.userId,
      {
        alias: m.alias,
        joinedAtMs: m.joinedAt.getTime(),
        verifiedWeightG: 0,
        hasVerified: false,
        hasDemo: false,
      },
    ]),
  );

  let totalWeightG = 0;
  let totalCo2eG = 0;
  let totalEnergyWh = 0;
  let totalPoints = 0;
  let includesDemoData = false;

  for (const dep of data.deposits) {
    const member = memberByUserId.get(dep.userId);
    if (!member || !dep.verifiedAt) continue;
    if (dep.verifiedAt.getTime() < member.joinedAtMs) continue;

    const weightG = dep.verifiedWeightG ?? 0;
    member.verifiedWeightG += weightG;
    member.hasVerified = true;
    if (dep.isDemo) member.hasDemo = true;
    totalWeightG += weightG;
    totalCo2eG += dep.co2eAvoidedG ?? 0;
    totalEnergyWh += dep.energyWh ?? 0;
    totalPoints += dep.points ?? 0;
    if (dep.isDemo) includesDemoData = true;
  }

  const members = [...memberByUserId.values()];
  const contributorCount = members.filter((m) => m.hasVerified).length;

  if (contributorCount < ORG_PRIVACY_MIN_CONTRIBUTORS) {
    const self = memberByUserId.get(user.id);
    return parseOutput(orgDashboardOutSchema, {
      organization: toOrganizationOut(data.organization),
      memberCount: data.memberships.length,
      verifiedKg: 0,
      co2eAvoidedKg: 0,
      energyKwh: 0,
      points: 0,
      leaderboard: self ? [{ alias: self.alias, verifiedKg: gToKg(self.verifiedWeightG) }] : [],
      includesDemoData: self?.hasDemo ?? false,
      coefficientVersion: coefficients.version,
    });
  }

  const leaderboard = members
    .map((m) => ({ alias: m.alias, verifiedKg: gToKg(m.verifiedWeightG) }))
    .sort((a, b) => {
      if (b.verifiedKg !== a.verifiedKg) return b.verifiedKg - a.verifiedKg;
      if (a.alias < b.alias) return -1;
      if (a.alias > b.alias) return 1;
      return 0;
    });

  return parseOutput(orgDashboardOutSchema, {
    organization: toOrganizationOut(data.organization),
    memberCount: data.memberships.length,
    verifiedKg: gToKg(totalWeightG),
    co2eAvoidedKg: gToKg(totalCo2eG),
    energyKwh: whToKwh(totalEnergyWh),
    points: totalPoints,
    leaderboard,
    includesDemoData,
    coefficientVersion: coefficients.version,
  });
}
