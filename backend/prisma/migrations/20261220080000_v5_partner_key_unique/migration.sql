-- Ayni ozet birden fazla partnerde kayitliysa (ortak demo anahtari) hepsi silinir; yeniden seed ile partner basina ayri anahtar uretilir.
DELETE FROM "PartnerKey" WHERE "keyHash" IN (SELECT "keyHash" FROM "PartnerKey" GROUP BY "keyHash" HAVING COUNT(*) > 1);

-- DropIndex
DROP INDEX "PartnerKey_keyHash_idx";

-- CreateIndex
CREATE UNIQUE INDEX "PartnerKey_keyHash_key" ON "PartnerKey"("keyHash");
