WASTE backend V5 guvenlik duzeltmeleri. Calisma klasoru: bu worktree (_wt/v5). Yigin: Node 22, Express 5, TS strict, Prisma 6 + SQLite, Vitest.
Kurallar: ADR docs/decisions/0010-v5-seffaf-defter-kurum-sadakat.md ve contracts/openapi.yaml (0.2.0) gecerli; sozlesmedeki sema/alanlari DEGISTIRME (yalniz davranis). backend/src/modules/orgs/ klasorune DOKUNMA (baska ajan yaziyor). Paket ekleme. Her duzeltmeye test ekle (backend/src/**/__tests__ ya da mevcut test duzeni). Sonunda `cd backend && npx prisma generate && npm run check` yesil olmali.

Duzeltilecek bulgular (bagimsiz guvenlik incelemesi):
1 (error) ledger/repository.ts eraseUserAccount: silmeden sonra kisi-olay bagi yeniden kurulabiliyor.
  - Redemption.ledgerSeq nullable yap (yeni migration, prisma/migrations altina yeni klasor) ve silmede null'la.
  - Silinen kisinin Deposit ve PointTransaction satirlarindaki userId bagini kes: ayni transaction'da her silme icin yeni anonim "tombstone" kullaniciya (rastgele id, email `erased-<uuid>@invalid`, rol CITIZEN, giris yapamaz) aktar ya da mevcut anonimlestirme deseni neyse onu kullan; amac User.id uzerinden eski olaylara JOIN kurulamamasi.
  - LedgerEvent.createdAt teslim zamaniyla birebir ayni olmasin: appendEvent olay zamanini yazim anindan alsin (asagidaki 3 ile uyumlu), occurredAt ile Deposit.verifiedAt kopyalanmasin.
2 (error) ledger/service.ts getTransparencySummary: suppressed gunlerin toplamlari ozete giriyor. Ozete yalniz participantCount >= esik (5) olan gunler toplansin.
3 (error) gece yarisi yarisi: muhurlenmis gune gec olay eklenebiliyor ve makbuz kaniti bozuluyor.
  - appendEvent gunu yazim anindaki saatten hesaplasin; gunu muhurlenmis (DailyRoot var) bir gune olay yazilmaya calisilirsa olay bir sonraki acik gune gitsin ya da reddedilsin (sec ve ADR'ye bir satir not ekle).
  - getMyReceipt kaniti yalniz seq <= dailyRoot.lastSeq olaylardan uretsin.
  - Muhurleme gun bittikten en az 5 dk sonra yapilsin (sabit, config'den degil kodda isimli sabit).
  - seed.ts gecmis tarihli olay yaziyorsa ayni kurala uysun (seed.ts'e dokunman serbest).
4 (warning) Silmede kisinin PENDING teslimleri REJECTED/CANCELLED olsun (sema'daki mevcut durumlardan uygun olani); appendEvent silinmis kullaniciyi reddetsin; findOrCreateUserKey silinmis kullanici icin anahtar olusturmasin.
5 (warning) Eszamanli eklemede seq PK cakismasi (P2002) / SQLite kilidi / P2034 500 donuyor: appendEvent'i cagiran transaction'lar (waste verify, rewards redeem) 3 kereye kadar yeniden denensin; yine olmazsa 409 kodu RETRY (mevcut hata yapisina uygun).
6 (warning) rewards/service.ts redeem transaction'ina isolationLevel: 'Serializable' ekle (SQLite'ta Prisma destekliyorsa; desteklemiyorsa saglayici kontrolu ile yalniz postgresql'de).
9 (warning) /transparency/summary her istekte tum olaylari yukluyor: ozet DailyRoot uzerinden hesaplansin (birikimli), distinct kullanici sayimi tek sorgu ya da kisa sureli (60 sn) bellek onbellegi.
10 (warning) Suppressed gunlerde /transparency/days yanitinda lastSeq ve lastHash null olsun (sozlesmede nullable degilse sozlesmeye dokunma, bunu raporda belirt ve atla).

Cikti: degisen dosyalar listesi, her bulgu icin "yapildi/atlandi + neden", npm run check sonucu (test sayisi).
