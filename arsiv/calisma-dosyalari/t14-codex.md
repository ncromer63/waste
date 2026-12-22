Gorev: WASTE backend T-14 (gorevli listesi, dogrula, reddet) ve T-15 (yalniz PENDING degisir, aksi 409). Calisma klasoru bu git worktree'si (dal a/T-14-dogrulama). Commit ETME. Test yazma; backend/tests altina dokunma.

Oku: AGENTS.md, backend/src/modules/README.md, contracts/openapi.yaml (/operator/deposits, /operator/deposits/{id}/verify, /operator/deposits/{id}/reject, VerifyIn, Deposit, Quality, WeightSource, DepositStatus, Error), tasks/T-14.md, tasks/T-15.md, docs/TASKS.md (A-02, A-04), mevcut backend/src/modules/waste/ (T-12/T-13; ayni modulu ve katman duzenini genislet, depositOut uretimini yeniden kullan), backend/src/middleware/auth.ts (requireRole, assertOwnerOrRole), backend/src/shared/{errors.ts,units.ts,db.ts}, backend/prisma/schema.prisma (Deposit, CollectionPoint.operatorId, AuditLog), backend/prisma/seed.ts.

Kurallar:
- Uclar yalniz OPERATOR ve ADMIN (requireRole; CITIZEN 403, oturumsuz 401).
- Nokta kapsami: OPERATOR yalniz operatorId'si kendisi olan toplama noktalarinin teslimlerini listeler/dogrular/reddeder; baska noktadaki teslim icin 404 (varligi sizdirmaz). ADMIN tumunu gorur ve isler.
- GET /operator/deposits: opsiyonel status filtresi (DepositStatus; gecersiz 422), yeniden eskiye.
- POST .../verify: Zod VerifyIn (verifiedWeightKg >0 ve <=50, quality, weightSource, notes <=300); 422. Bu surumde puan/CO2e/enerji HESAPLANMAZ (V2'de engine ile T-40); bu alanlar null kalir. Durum VERIFIED, verifiedWeight gram, quality, weightSource, verifiedById, verifiedAt yazilir.
- POST .../reject: reason 3..300 karakter zorunlu (A-04: yoksa/kisaysa 422). Durum REJECTED, rejectReason, verifiedById/verifiedAt (ya da semadaki uygun alan) yazilir. Puan 0/null.
- T-15: durum degisimi KOSULLU guncelleme ile yapilir: `updateMany({ where: { id, status: 'PENDING' }, data })` ve etkilenen satir 0 ise kaydin guncel durumuna gore 409 DEPOSIT_ALREADY_VERIFIED ya da DEPOSIT_ALREADY_REJECTED (yoksa 404). Once-oku-sonra-yaz yarisi olmamali. Durum degisimi ve AuditLog kaydi (action 'DEPOSIT_VERIFIED'/'DEPOSIT_REJECTED', actorId, entityType 'Deposit', entityId) tek prisma.$transaction icinde.
- Router'i mevcut wasteRouter'a ya da ayni modulde ayri bir operator router'ina ekle; app.ts'e gerekmedikce dokunma.
Sinir: engine/, config/, contracts/, prisma/schema.prisma degismez. Yeni bagimlilik yok. TypeScript strict, gereksiz any yok. Kullanici mesajlari Turkce.
Bitirme: repo kokunde `npm run check` yesil olmali; calistirip ozet yaz. Cikti: degisen dosyalar, her uc bir satir, sozlesme uyusmazliklari, denenmeyenler.
