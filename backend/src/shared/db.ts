import { PrismaClient } from '@prisma/client';

/** Tek Prisma istemcisi. Testlerde ayri DATABASE_URL kullanilir. */
export const prisma = new PrismaClient();
