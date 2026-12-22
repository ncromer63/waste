KOMUT CALISTIRMA (npm, npx, git calistirma; yalniz dosya oku/yaz). WASTE backend V5, calisma klasoru bu worktree. YALNIZ backend/src/modules/orgs/ ve onun testlerine yaz; baska klasore dokunma (baska ajan ledger/rewards/waste uzerinde calisiyor). Sozlesme contracts/openapi.yaml 0.2.0 degismez. Paket ekleme.

Duzelt:
A) orgs/service.ts getOrgDashboard: kurum panelinde gizlilik esigi yok. Kurumun farkli dogrulanmis teslim yapan uye sayisi 5'ten azsa sirlama (leaderboard) ve uye bazli verifiedKg dondurme; yalniz cagiranin kendi katkisi ve kurum toplami donsun (toplam da esik altindaysa null). Esik sabiti ledger modulunde zaten varsa (grep "5" / PRIVACY / THRESHOLD) onu import et, yoksa orgs icinde isimli sabit tanimla. Yanit seklinin sozlesmeye uymasi icin contracts/openapi.yaml'daki OrgDashboard semasini oku; alanlar nullable degilse bos dizi kullan.
B) orgs/routes.ts: /orgs (olustur), /orgs/join ve /orgs/:orgId/invites uclarina rate limit ekle. backend/src/shared/rate-limit.ts icindeki mevcut limiter desenini kullan (yeni paket yok). join icin daha siki limit (orn. 15 dk'da 20). Kullanici basina en fazla 5 kurum olusturma ve kurum basina en fazla 50 aktif davet kotasi; asilirsa 429 ya da 409 (mevcut hata yapisi neyse).
C) Her degisiklik icin orgs testlerine test ekle (mevcut test dosyasi duzenine uy).
Bitince degisen dosyalari ve ne yaptigini listele.
