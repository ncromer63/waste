-- Olcek (docs/olcek.md "Optimizasyon"): zaman araligi sorgulari, teklif listesi ve gorevli listesi.
-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "RewardOffer_enabled_pointCost_idx" ON "RewardOffer"("enabled", "pointCost");

-- CreateIndex
CREATE INDEX "Deposit_status_createdAt_idx" ON "Deposit"("status", "createdAt");
