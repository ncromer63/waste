KOMUT CALISTIRMA. Yalniz dosya oku ve duzenle; test/npm/git komutu calistirma (testleri baska biri kosacak).

Repo: C:\Users\omerncr\Desktop\WASTE\waste-backend (dal a/V2-entegrasyon). Yalniz su dosyaya dokun: backend/src/modules/waste/service.ts. engine/, config/, testler, sozlesme DEGISMEZ.

Gorev 1 (W1, yuvarlama tutarliligi): decideDeposit icinde estimateDeposit su an yuvarlanmamis decision.verifiedWeightKg ile cagriliyor; DB'ye ise kgToG(...) ile yuvarlanmis gram yaziliyor. estimateDeposit'e kaydedilen degerin aynisini ver: gToKg(kgToG(decision.verifiedWeightKg)) (backend/src/shared/units.ts icinde gToKg var; import et). Boylece ayni coefficientVersion ile yeniden hesaplama ayni sonucu verir.

Gorev 2 (W4, eszamanli cakisma): prisma.$transaction(...) cagrisini sar. Prisma.PrismaClientKnownRequestError ve error.code 'P2002' (PointTransaction idempotencyKey unique) ya da 'P2034' (yazma cakismasi) ise: transaction disinda findOperatorDepositById(prisma, id, operatorId) ile kaydi tekrar oku; status VERIFIED ise Errors.alreadyVerified(), REJECTED ise Errors.alreadyRejected() firlat; aksi halde orijinal hatayi tekrar firlat. Diger hatalar aynen tekrar firlatilir. Prisma importu icin auth/repository.ts'deki desene bak (`Prisma` @prisma/client'tan). findOperatorDepositById'in imzasini backend/src/modules/waste/repository.ts'den kontrol et (ilk arguman tx/prisma istemcisi).

Kurallar: TypeScript strict, noUncheckedIndexedAccess. Kisa yorum (Turkce, ASCII). Kod tekrari yok. Bitince yaptigin degisikligi 3 satirda ozetle.
