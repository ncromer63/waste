Gorev T-72 (P1): ESP32 tarti uclari. Calisma klasoru: C:\Users\omerncr\Desktop\WASTE\_wt\t72 (dal a/T-72-tarti). Commit ETME. Test KOSMA (bellek yetersiz; testleri baska biri kosacak). `npx tsc` da kosma gerekmez.

Davranis tanimi (BAGLAYICI): tasks/T-72-spec.tmp.md. Sozlesme: contracts/openapi.yaml (/scale/readings, /scale/latest) - sozlesmeyi DEGISTIRME.

Desen icin oku: backend/src/app.ts (createApp, AuthRouterOptions), backend/src/modules/waste/* ve admin/* (route -> controller -> service -> repository, Zod cikti semasi), backend/src/middleware/auth.ts, backend/src/shared/{errors,units,db}.ts, backend/src/modules/auth/routes.ts (ipLimiter), backend/prisma/schema.prisma, backend/prisma/migrations/20261219150442_init/migration.sql.

Yapilacaklar:
1. prisma/schema.prisma: ScaleReading modeli (spec'teki alanlar, CollectionPoint iliskisi, eventId unique, @@index([pointId, receivedAt])). Migration'i ELLE yaz: backend/prisma/migrations/20261219220000_scale_reading/migration.sql (SQLite, init migration'daki bicim; CREATE TABLE + unique index + index + foreign key). Seed'e (C'nin) dokunma.
2. ipLimiter'i backend/src/shared/rate-limit.ts'e tasi (auth davranisi aynen kalsin) ve tarti ucunda kullan.
3. Yeni modul backend/src/modules/scale/{routes,controller,service,repository,schemas}.ts; `createScaleRouter({ deviceKey })`. app.ts: AuthRouterOptions'a degil, createApp seceneklerine `scaleDeviceKey?: string` ekle (varsayilan process.env.SCALE_DEVICE_KEY), router'i api'ye bagla.
4. Cihaz anahtari middleware'i: sabit zamanli karsilastirma (sha256 + timingSafeEqual), anahtar yoksa/bossa fail-closed 401, anahtar loga/hata mesajina girmez.
5. TypeScript strict + noUncheckedIndexedAccess, kisa Turkce ASCII yorum, tekrar yok.

Bitince: degisen dosyalar listesi ve spec'ten sapma varsa gerekcesi.
