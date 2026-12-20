import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db.ts';
import { AppError, Errors } from '../../shared/errors.ts';

export interface OrganizationRow {
  id: string;
  name: string;
  type: string;
  createdAt: Date;
}

export interface MembershipWithOrgRow {
  userId: string;
  orgId: string;
  role: string;
  alias: string;
  joinedAt: Date;
  organization: OrganizationRow;
}

export interface OrgDashboardData {
  organization: OrganizationRow;
  memberships: Array<{ userId: string; alias: string; joinedAt: Date }>;
  deposits: Array<{
    userId: string;
    verifiedWeightG: number | null;
    co2eAvoidedG: number | null;
    energyWh: number | null;
    points: number | null;
    isDemo: boolean;
    verifiedAt: Date | null;
  }>;
}

export async function createOrganizationWithAdmin(input: {
  userId: string;
  name: string;
  type: string;
  alias: string;
  now: Date;
  maxAdminOrgs: number;
}): Promise<OrganizationRow> {
  return prisma.$transaction(async (tx) => {
    // Kurumda olusturan alani yok; olusturan her zaman ORG_ADMIN oldugundan kota ORG_ADMIN uyelik sayisidir.
    const adminOrgCount = await tx.membership.count({
      where: { userId: input.userId, role: 'ORG_ADMIN' },
    });
    if (adminOrgCount >= input.maxAdminOrgs) {
      throw new AppError(
        409,
        'ORG_LIMIT_REACHED',
        `En fazla ${input.maxAdminOrgs} kurum olusturabilirsiniz.`,
      );
    }
    const org = await tx.organization.create({
      data: { name: input.name, type: input.type, createdAt: input.now },
    });
    await tx.membership.create({
      data: {
        userId: input.userId,
        orgId: org.id,
        role: 'ORG_ADMIN',
        alias: input.alias,
        joinedAt: input.now,
      },
    });
    return org;
  });
}

export function findMembershipsByUser(userId: string): Promise<MembershipWithOrgRow[]> {
  return prisma.membership.findMany({
    where: { userId },
    include: { organization: true },
    orderBy: [{ joinedAt: 'desc' }, { orgId: 'asc' }],
  });
}

export function findMembership(
  userId: string,
  orgId: string,
): Promise<{ userId: string; orgId: string; role: string } | null> {
  return prisma.membership.findUnique({
    where: { userId_orgId: { userId, orgId } },
    select: { userId: true, orgId: true, role: true },
  });
}

export function insertOrgInvite(data: {
  orgId: string;
  codeHash: string;
  expiresAt: Date;
  maxUses: number;
  createdAt: Date;
  maxActiveInvites: number;
}): Promise<{ id: string; expiresAt: Date }> {
  const { maxActiveInvites, ...inviteData } = data;
  return prisma.$transaction(async (tx) => {
    const activeCount = await tx.orgInvite.count({
      where: {
        orgId: inviteData.orgId,
        expiresAt: { gt: inviteData.createdAt },
        uses: { lt: prisma.orgInvite.fields.maxUses },
      },
    });
    if (activeCount >= maxActiveInvites) {
      throw new AppError(
        409,
        'INVITE_LIMIT_REACHED',
        `Bir kurumda en fazla ${maxActiveInvites} aktif davet kodu olabilir.`,
      );
    }
    return tx.orgInvite.create({
      data: inviteData,
      select: { id: true, expiresAt: true },
    });
  });
}

export async function joinOrganizationByInvite(input: {
  userId: string;
  codeHash: string;
  alias: string;
  now: Date;
}): Promise<MembershipWithOrgRow> {
  try {
    return await prisma.$transaction(async (tx) => {
      const invite = await tx.orgInvite.findUnique({
        where: { codeHash: input.codeHash },
        include: { organization: true },
      });
      if (!invite || invite.expiresAt <= input.now || invite.uses >= invite.maxUses) {
        throw Errors.notFound('Davet kodu');
      }

      const existing = await tx.membership.findUnique({
        where: { userId_orgId: { userId: input.userId, orgId: invite.orgId } },
        select: { userId: true },
      });
      if (existing) {
        throw new AppError(409, 'ALREADY_MEMBER', 'Bu kuruma zaten uyesiniz.');
      }

      const incremented = await tx.orgInvite.updateMany({
        where: {
          id: invite.id,
          uses: { lt: invite.maxUses },
          expiresAt: { gt: input.now },
        },
        data: { uses: { increment: 1 } },
      });
      if (incremented.count === 0) {
        throw Errors.notFound('Davet kodu');
      }

      return tx.membership.create({
        data: {
          userId: input.userId,
          orgId: invite.orgId,
          role: 'MEMBER',
          alias: input.alias,
          joinedAt: input.now,
        },
        include: { organization: true },
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'ALREADY_MEMBER', 'Bu kuruma zaten uyesiniz.');
    }
    throw error;
  }
}

export async function findOrgDashboardData(orgId: string): Promise<OrgDashboardData | null> {
  const organization = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!organization) return null;

  const memberships = await prisma.membership.findMany({
    where: { orgId },
    select: { userId: true, alias: true, joinedAt: true },
  });

  if (memberships.length === 0) {
    return { organization, memberships, deposits: [] };
  }

  let minJoinedAtMs = Number.POSITIVE_INFINITY;
  const userIds: string[] = [];
  for (const m of memberships) {
    userIds.push(m.userId);
    const ms = m.joinedAt.getTime();
    if (ms < minJoinedAtMs) minJoinedAtMs = ms;
  }

  const deposits = await prisma.deposit.findMany({
    where: {
      status: 'VERIFIED',
      userId: { in: userIds },
      verifiedAt: { gte: new Date(minJoinedAtMs) },
    },
    select: {
      userId: true,
      verifiedWeightG: true,
      co2eAvoidedG: true,
      energyWh: true,
      points: true,
      isDemo: true,
      verifiedAt: true,
    },
  });

  return { organization, memberships, deposits };
}
