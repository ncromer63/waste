Hedef: WASTE backend, dal a/T-61-90-seed (commit 5e56ed9, taban 9d2c369). Dosyalar: backend/prisma/seed.ts, backend/tests/deposit-limit.test.ts. Sozlesme: contracts/openapi.yaml, MIMARI.md, config/coefficients.json, backend/src/engine/.
Denetim standardi:
1) Guvenlik: NODE_ENV=production korumasi atlatilabilir mi; parola/SEED_STAFF_PASSWORD hicbir yere yazdirilmiyor mu; upsert update dali passwordHash'i dogru yaziyor mu.
2) Tutarlilik: demo teslim puan/CO2e/enerji degerleri yalnizca engine (estimateDeposit) ile mi hesaplaniyor, birimler (kgToG, m3ToL, kwhToWh) dogru mu, coefficientVersion yaziliyor mu, EARN defter kaydi idempotent mi (idempotencyKey), tekrar seed sayilari cogaltir mi.
3) Oncelik demosu: point-kafeterya FULL/HIGH, point-kampus-yemekhane WAIT_CAP/MEDIUM beklentisi engine kurallariyla (backend/src/engine/priority.engine.ts) tutarli mi; tarihler goreli (now) mi.
4) Test degisikligi baska testi bozar mi.
Cikti: bulgu listesi, her biri 'error' ya da 'warning', dosya:satir, tek cumle gerekce. Kod degistirme.
