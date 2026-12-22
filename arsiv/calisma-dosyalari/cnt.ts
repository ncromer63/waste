import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
console.log('roller', await p.user.groupBy({ by: ['role'], _count: true, orderBy: { role: 'asc' } }));
console.log('verified', await p.deposit.findMany({ where: { status: 'VERIFIED' }, select: { verifiedWeightG: true, co2eAvoidedG: true, coefficientVersion: true, verifiedAt: true } }));
await p.$disconnect();
