PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Redemption" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "pointCost" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "ledgerSeq" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Redemption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Redemption_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "RewardOffer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Redemption" SELECT "id", "userId", "offerId", "pointCost", "code", "idempotencyKey", "ledgerSeq", "createdAt" FROM "Redemption";
DROP TABLE "Redemption";
ALTER TABLE "new_Redemption" RENAME TO "Redemption";
CREATE UNIQUE INDEX "Redemption_code_key" ON "Redemption"("code");
CREATE UNIQUE INDEX "Redemption_userId_idempotencyKey_key" ON "Redemption"("userId", "idempotencyKey");
CREATE INDEX "Redemption_userId_createdAt_idx" ON "Redemption"("userId", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- Also enforce closure if an append started before a concurrent seal committed.
CREATE TRIGGER "LedgerEvent_closed_day"
BEFORE INSERT ON "LedgerEvent"
WHEN EXISTS (SELECT 1 FROM "DailyRoot" WHERE "day" = NEW."day")
BEGIN
  SELECT RAISE(ABORT, 'LEDGER_DAY_SEALED');
END;

-- Non-personal daily totals survive erasure and follow the ledger write day.
ALTER TABLE "LedgerEvent" ADD COLUMN "co2eAvoidedG" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "LedgerEvent" ADD COLUMN "energyWh" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "LedgerEvent" ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false;
UPDATE "LedgerEvent" SET
  "co2eAvoidedG" = COALESCE((SELECT d."co2eAvoidedG" FROM "PointTransaction" p JOIN "Deposit" d ON d."id" = p."depositId" WHERE p."ledgerSeq" = "LedgerEvent"."seq" AND d."status" = 'VERIFIED' AND "LedgerEvent"."type" = 'EARN'), 0),
  "energyWh" = COALESCE((SELECT d."energyWh" FROM "PointTransaction" p JOIN "Deposit" d ON d."id" = p."depositId" WHERE p."ledgerSeq" = "LedgerEvent"."seq" AND d."status" = 'VERIFIED' AND "LedgerEvent"."type" = 'EARN'), 0),
  "isDemo" = COALESCE((SELECT u."isDemo" OR COALESCE(d."isDemo", false) FROM "PointTransaction" p JOIN "User" u ON u."id" = p."userId" LEFT JOIN "Deposit" d ON d."id" = p."depositId" WHERE p."ledgerSeq" = "LedgerEvent"."seq"), false);
