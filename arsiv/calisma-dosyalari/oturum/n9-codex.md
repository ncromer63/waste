Gorev N-9 (guvenlik sertlestirmesi). Calisma klasoru: C:\Users\omerncr\Desktop\WASTE\_wt\n9 (dal a/N9-giris-limiti). Commit ETME, test KOSMA.

Sorun (Opus denetimi): giris/kayit hiz limitleri yalniz IP anahtarli (backend/src/modules/auth/routes.ts, backend/src/shared/rate-limit.ts). Arayuz Vite /api proxy'si uzerinden geldiginde (MIMARI.md dagitim) tum kullanicilar 127.0.0.1 gorunur: biri 10 yanlis parola denerse giris herkes icin 15 dk kilitlenir; salon icin 15 dk'da yalniz 20 kayit.

Yap:
1. Giris limiti anahtari: IP + normalize e-posta (trim + lowercase; govdede gecerli string yoksa yalniz IP). Ayrica IP basina daha genis bir ust limit (varsayilan 100 / 15 dk, env AUTH_LOGIN_IP_LIMIT, mevcut limitFromEnv deseniyle) kaba kuvvet icin kalsin. Mevcut AUTH_LOGIN_LIMIT (10) artik IP+e-posta basina. skipSuccessfulRequests davranisi korunur.
2. Kayit limiti: IP basina varsayilan 20 -> 60 (env AUTH_REGISTER_LIMIT ile degistirilebilir kalir).
3. app.ts: `app.set('trust proxy', 'loopback')` (yalniz loopback'ten gelen X-Forwarded-For'a guven) ve kisa yorum. express-rate-limit 7'nin keyGenerator ile IPv6 uyarisini (ipKeyGenerator / validate) dogru ele al; kutuphane surumunu node_modules/express-rate-limit/package.json'dan oku.
4. rate-limit.ts'e anahtar ureteci secenegi ekle (tekrar yok); hata yaniti ayni (429 RATE_LIMITED).
5. Mevcut testler (backend/tests/auth.test.ts icindeki limit testleri) davranis degisikligine gore kirilabilir; KIRILACAK test beklentilerini listele, testleri sen DEGISTIRME (testleri ayri ajan yazacak).
TypeScript strict + noUncheckedIndexedAccess, kisa Turkce ASCII yorum. Bitince: degisen dosyalar, kirilacagini dusundugun testler, sapma gerekceleri.
