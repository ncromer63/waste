KOMUT CALISTIRMA. Yalniz dosya oku/yaz; npm/test/git komutu calistirma.

Repo worktree: C:\Users\omerncr\Desktop\WASTE\_wt\t70 (dal a/T-70-dashboard). Gorev T-70: GET /api/v1/admin/dashboard (yalniz ADMIN).

Sozlesme: contracts/openapi.yaml icindeki /admin/dashboard ve components.schemas.AdminDashboard + Methodology. Sozlesmeyi DEGISTIRME. tests/, engine/, config/, prisma/ DEGISMEZ.

Desen icin oku: backend/src/modules/rewards/{routes,controller,service,repository,schemas}.ts, backend/src/middleware/auth.ts (requireAuth, requireRole), backend/src/app.ts, backend/src/shared/units.ts.

Yapilacaklar:
1. backend/src/shared/methodology.ts olustur: rewards/service.ts icindeki getMethodology + onbellegi buraya tasi (methodologyOutSchema da oraya ya da rewards/schemas'tan import; tekrar yok). rewards/service.ts bunu import etsin, davranis ayni kalsin.
2. Yeni modul backend/src/modules/admin/{routes,controller,service,repository,schemas}.ts:
   - routes: adminRouter.get('/admin/dashboard', requireAuth, requireRole('ADMIN'), ...). app.ts'de api.use(adminRouter) ekle.
   - repository: TUM okumalar tek prisma.$transaction([...]) (dizi bicimi) icinde, tutarli anlik goruntu icin:
     a) deposit.aggregate where status VERIFIED: _sum verifiedWeightG, co2eAvoidedG, energyWh
     b) user.count where role 'CITIZEN'  (kullanici sayisi = vatandas sayisi)
     c) deposit.count where status PENDING
     d) deposit.groupBy by wasteTypeId where VERIFIED, _sum verifiedWeightG
     e) wasteType.findMany select id, code, name (aktif/pasif hepsi; dagilimda isim icin)
     f) deposit.count where status VERIFIED and user.isDemo true  -> includesDemoData = (>0)
   - service: gram -> gToKg, Wh -> whToKwh (units.ts). byWasteType: yalniz VERIFIED toplami >0 olan turler, verifiedKg azalan sirada, esitse code artan. Bos veritabaninda tum sayilar 0, byWasteType [].
   - schemas: Zod adminDashboardOutSchema sozlesmeyle birebir; cikti parse edilsin (fazla alan sizmasin).
3. Kod: TypeScript strict + noUncheckedIndexedAccess, kisa Turkce ASCII yorum, tekrar yok, mevcut adlandirma deseni.

Bitince degisen dosyalari ve 3 satir ozet yaz.
