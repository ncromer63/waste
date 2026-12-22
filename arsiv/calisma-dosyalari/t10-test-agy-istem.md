Gorev: WASTE backend icin T-10/T-11 testlerini SOZLESMEDEN yaz. Uygulama kodunu (backend/src/modules/, backend/src/middleware/) OKUMA; yazan ile test eden farkli olmali.

Oku: AGENTS.md, contracts/openapi.yaml (/auth/*, /waste-types, /deposits, /operator/deposits/{id}/verify ve Error semasi), docs/TASKS.md "Test listesi" (A-02, A-06), tasks/T-10.md, tasks/T-11.md, backend/tests/health.test.ts (desen: createApp + supertest), backend/prisma/seed.ts (demo hesaplar ve parola), backend/src/middleware/auth.ts icinden YALNIZ SESSION_COOKIE adi.

Yaz: backend/tests/auth.test.ts ve backend/tests/roles.test.ts (Vitest + Supertest, `createApp()` from '../src/app.ts').
- Kayit: 201 + User (passwordHash yok, rol CITIZEN; istekte role: 'ADMIN' gonderilse bile CITIZEN); ayni e-posta 409; gecersiz govde 422.
- Giris: dogru bilgi 200 + Set-Cookie (HttpOnly, SameSite=Lax); yanlis parola 401; olmayan e-posta 401 ve ayni hata kodu.
- /auth/me: cookie ile 200, cookie'siz 401. Cikis: 204, sonra ayni cookie ile /auth/me 401.
- A-06: ayni istemciden art arda yanlis parola -> sonunda 429 ve Error semasi. Limit env ile ayarlanabilir: testte process.env.AUTH_LOGIN_LIMIT='3' ver (createApp oncesi) ve 3'ten fazla denemede 429 bekle.
- A-02 (roles.test.ts): vatandas cookie'si ile POST /api/v1/operator/deposits/<herhangi-id>/verify -> 403; oturumsuz -> 401. (Bu uc henuz yoksa test 404 alir; testi it.todo DEGIL, normal yaz: uygulama gelince yesile doner.)
- Her test kendi benzersiz e-postasini uretir (or. `t${Date.now()}${Math.random()}@test.waste`); veritabanini sifirlama.

Sinir: yalniz backend/tests/ altina yaz. Uygulama kodu, sozlesme, sema degismez. Yeni bagimlilik yok.
Bitirme: `npm test -w backend` calistir; auth uclari henuz yoksa bu testlerin kirmizi olmasi BEKLENIR. Raporda hangi testlerin neden kirmizi oldugunu yaz. Commit etme.
