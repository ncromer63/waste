Gorev: WASTE backend auth modulune 4 sertlestirme. Calisma klasoru bu git worktree'si (dal a/T-10-auth). Yalniz backend/src/modules/auth/ ve backend/tests/auth.test.ts degisir.

Oku: AGENTS.md, backend/src/modules/auth/{routes,service,schemas,controller}.ts, backend/tests/auth.test.ts.

1. Giris limiti: express-rate-limit ayarina `skipSuccessfulRequests: true` ekle (basarili girisler sayilmasin; demo sunucusu tek IP'den rol degistirirken kilitlenmesin).
2. Kayit limiti: POST /auth/register icin ayri bir IP limiti ekle (varsayilan 15 dakikada 20; adlandirilmis sabit, AUTH_REGISTER_LIMIT ortam degiskeniyle ezilebilir, giristeki loginLimitFromEnv deseniyle Zod dogrulamali). Asimda ayni 429 RATE_LIMITED hata bicimi.
3. Parola: schemas.ts'te kayit parolasina UTF-8 bayt uzunlugu en fazla 72 kurali ekle (bcrypt 72 bayttan sonrasini yok sayar); asimda 422, mesaj Turkce.
4. service.ts'te olmayan kullanici icin kullanilan sahte bcrypt ozeti tembel degil, modul yuklenirken bir kez uretilsin (ilk istekte zamanlama farki olmasin).

Testler (backend/tests/auth.test.ts'e ekle): basarili girisler limite sayilmaz (AUTH_LOGIN_LIMIT=2 iken 3 basarili giris 200); AUTH_REGISTER_LIMIT=2 iken 3. kayit 429; 73 baytlik parola ile kayit 422.
Sinir: baska dosya degismez, yeni bagimlilik yok, TypeScript strict.
Bitirme: repo kokunde `npm run check` calistir; roles.test.ts'teki 2 A-02 testi T-14 ucunu bekledigi icin kirmizi kalmasi BEKLENIR, digerleri yesil olmali. Ozet yaz. Commit etme.
