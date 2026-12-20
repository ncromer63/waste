-- AlterTable
ALTER TABLE "Deposit" ADD COLUMN "pointedWeightG" INTEGER;
ALTER TABLE "Deposit" ADD COLUMN "reviewNote" TEXT;

-- Eski dogrulanmis teslimlerde sinir yoktu: puanlanan agirlik = dogrulanan agirlik.
UPDATE "Deposit" SET "pointedWeightG" = "verifiedWeightG" WHERE "status" = 'VERIFIED';

-- CreateIndex
CREATE INDEX "Deposit_userId_status_verifiedAt_idx" ON "Deposit"("userId", "status", "verifiedAt");
