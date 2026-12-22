import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
const d = await p.deposit.findUnique({ where: { id: 'demo-dep-p01' } });
const tx = await p.pointTransaction.count({ where: { depositId: 'demo-dep-p01' } });
const u = await p.user.findUnique({ where: { email: 'vatandas@demo.waste' } });
const sum = await p.pointTransaction.aggregate({ where: { userId: u.id }, _sum: { amount: true } });
const vsum = await p.deposit.aggregate({ where: { userId: u.id, status: 'VERIFIED' }, _sum: { points: true } });
console.log('p01', d.status, 'tx', tx, 'defter', sum._sum.amount, 'verified puan', vsum._sum.points);
await p.$disconnect();
