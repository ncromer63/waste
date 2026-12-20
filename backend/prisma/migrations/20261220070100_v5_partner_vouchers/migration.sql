-- CreateTable
CREATE TABLE "Partner" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PartnerKey" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "partnerId" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" DATETIME,
    CONSTRAINT "PartnerKey_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- AlterTable
ALTER TABLE "RewardOffer" ADD COLUMN "partnerId" TEXT REFERENCES "Partner" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RewardOffer" ADD COLUMN "faceValueTry" INTEGER;

-- AlterTable
ALTER TABLE "Redemption" ADD COLUMN "partnerId" TEXT REFERENCES "Partner" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Redemption" ADD COLUMN "faceValueTry" INTEGER;
ALTER TABLE "Redemption" ADD COLUMN "expiresAt" DATETIME;
ALTER TABLE "Redemption" ADD COLUMN "usedAt" DATETIME;
ALTER TABLE "Redemption" ADD COLUMN "subscriberHash" TEXT;
ALTER TABLE "Redemption" ADD COLUMN "subscriberMask" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "PartnerKey_partnerId_keyHash_key" ON "PartnerKey"("partnerId", "keyHash");
CREATE INDEX "PartnerKey_keyHash_idx" ON "PartnerKey"("keyHash");
CREATE INDEX "Redemption_partnerId_code_idx" ON "Redemption"("partnerId", "code");
