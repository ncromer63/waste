// Prints row counts per Prisma model to prove seed idempotency. Run from waste-backend/backend.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const models = Object.keys(prisma).filter((k) => !k.startsWith("$") && !k.startsWith("_"));
const counts = {};
for (const m of models) {
  if (typeof prisma[m]?.count === "function") counts[m] = await prisma[m].count();
}
console.log(JSON.stringify(counts));
await prisma.$disconnect();
