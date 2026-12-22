# WASTE nobet kuyrugu (A)

Durum: `[ ]` bekliyor, `[~]` suruyor, `[x]` bitti, `[!]` takildi, `[S]` kullanici karari (yapma).
Izin: yalniz a/* dallarina push + taslak PR (bellek nobet-izni). Taban dal: a/V2-entegrasyon.

## Is listesi (sirayla)
- [x] N-1 (a/surum-taslak) Demo akisi kontrol listesi: MIMARI.md demo adim 1-6 -> uclar, govde ornegi, beklenen kod ve alan; sozlesmede olmayan adimlar. Yazan agy (dosyalari kendisi okur), cikti `docs/surum/demo-uc-kontrol.md`, dal a/surum-taslak'a yeni commit (ayni dal, push izinli). Canli dogrulama: demo hesaplariyla smokev2 benzeri betik (parola seed'den, yazdirma).
- [x] N-2 (a/N2-dashboard-test dca45dc) T-70 P3: admin-dashboard.test.ts "VERIFIED olmayan tur listede yok" testine on kosul (en az bir tur VERIFIED'siz; yoksa test icinde pasif olmayan yeni tur olustur ya da kontrolu degistir). Dal a/N2-dashboard-test.
- [x] N-3 (6db7001, a/N3-scale-limit, agy 1 warning duzeltildi, 158/158, mutasyon kiriyor) T-72 hiz limiti testi: createScaleRouter'a test icin `readingLimit` secenegi (varsayilan 600), test 3 istekle 429 ve yanlis anahtarin da sayildigini sinar. Yazan Codex (guvenlik), test Sonnet. Dal a/N3-scale-limit.
- [x] N-4 Sozlesme-kod uyum taramasi (Haiku): kirici sapma yok, 9 kucuk; gunlukte.
- [x] N-5 Guvenlik son tur (Opus): 1 error (seed, C alani) + 5 warning; N-8..N-10 eklendi, digerleri SABAH.
- [x] N-6 (e2ae0a8, a/N6-readme, temiz klon 23 sn, Haiku 4/4 dogru) README temiz kurulum denemesi (T-97 A kismi): gecici klasore `git clone` + README adimlari, sonuc gunluge; README eksigi varsa a/N6-readme dalinda duzelt.
- [x] N-7 (a12e400, a/N7-dogrulama-kodu, Codex temiz, 156/156) Dogrulama hata kodu tutarliligi (N-4 bulgusu): scale controller gecersiz girdide 400, diger uclar ZodError -> 422 (middleware/error.ts). Scale 422 olsun (scale.test.ts beklentileri 400 -> 422), tek dogrulama yardimcisi shared/ altina. Dal a/N7-dogrulama-kodu.
- [x] N-8 (a/N8-hata-isleyici) Hata isleyici: http-errors (body-parser 413/415) 500 olmasin; err.expose ise err.status + genel mesaj, stack loglanmasin (middleware/error.ts). Test: 100 KB ustu govde 413, charset=latin1 415, log yok. Dal a/N8-hata-isleyici.
- [x] N-9 (a/N9-giris-limiti) Giris limiti anahtari IP+e-posta (Vite proxy arkasinda tum kullanicilar tek IP); trust proxy yalniz loopback. Guvenlik: yazan Codex, test Sonnet. Dal a/N9-giris-limiti.
- [x] N-10 (a/N10-teslim-limiti, yazan Codex, agy 2 warning, 162/162, 10 esZamanli istek 5/5) POST /deposits kullanici basina limit (oturum basina 15 dk 60 istek) ve en fazla 20 acik PENDING teslim (asilirsa 429 RATE_LIMITED); sozlesme degismez (429 zaten hata deseni). Dal a/N10-teslim-limiti.
- [S] Sozlesmeye 400/422/401 yanitlarinin belgelenmesi (sozlesme degisikligi).
- [S] zod 3 -> 4 (paket degisikligi izinsiz).
- [S] T-71 uygulamasi (ADR-0009 onayi + kullanici izni).
- [S] PR #1/#2 birlestirme, main, etiket.
- [x] N-11 (a/N-toplu-deneme 7fbab4a: 6 dal cakismasiz, 180/180, taslak PR #4) Toplu birlestirme denemesi: a/V2-entegrasyon + N2,N3(N7 dahil),N6,N8,N9,N10 gecici a/N-toplu-deneme dalinda; cakisma ve npm run check; yalniz deneme, V2'ye birlestirme YOK.
- [x] N-12 Cikis semasi ihlali 422 -> 500 (shared/output.ts parseOutput, 10 cagri); 9599c9a, a/N12-cikis-semasi, agy temiz, 183/183, mutasyon kiriyor. Not: PR #5'teki priority yardimcisi N-12 birlesince parseOutput'a cevrilir.
- [x] N-13 (d6eda0c, V2 5e8f9cb; agy 2 tur, canli 18/18) Demo duman betigi `npm run smoke -w backend` (a/N13-demo-duman); canli 19/19; agy inceleme suruyor.
- [x] N-14 (7b90be8, V2; agy Opus P1 benim sed hatam, duzeltildi; 187/187) (Codex kapi warning) Basarili giris de sinirlansin: hesap basina 30/15dk (basari dahil) + kullanici basina en fazla 10 aktif oturum (yeni giriste en eski silinir). Yazan Codex (guvenlik), test Sonnet. Dal a/N14-oturum-siniri.
- [x] N-15 (d10c29b, V2 efcf65a; agy temiz) (agy P3) Metodoloji acilista yuklensin (server.ts), bozuk katsayi dosyasinda sunucu baslamasin; tembel yukleme kalkar. Dal a/N15-metodoloji-acilis.
