Gorev: WASTE backend T-10 (auth modulu) ve T-11 (rol ve sahiplik middleware'i). Calisma klasoru bu git worktree'si (dal a/T-10-auth).

Once oku (kurallar baglayicidir): AGENTS.md, backend/src/modules/README.md, contracts/openapi.yaml (/auth/* uclari, User, RegisterIn, LoginIn, Error semalari), tasks/T-10.md, tasks/T-11.md, backend/src/middleware/auth.ts, backend/src/middleware/error.ts, backend/src/shared/{db.ts,errors.ts}, backend/src/config/env.ts, backend/prisma/schema.prisma (User, Session), backend/src/app.ts.

Yapilacak:
1. backend/src/modules/auth/ altinda routes.ts, controller.ts, service.ts, repository.ts, schemas.ts (katman sirasi route -> controller -> service -> repository; is kurali controller'da olmaz).
   - POST /auth/register: Zod ile RegisterIn; rol her zaman CITIZEN (istekten rol alinmaz); e-posta kucuk harfe normalize; ayni e-posta 409; parola bcryptjs ile ozetlenir (cost en az 10); 201 + User (passwordHash asla donmez).
   - POST /auth/login: yanlis e-posta ve yanlis parola ayni 401 mesaji (kullanici var mi sizdirmaz); basarida Session satiri (tokenHash = hashToken(newToken())), expiresAt = simdi + SESSION_TTL_MS; cookie SESSION_COOKIE: HttpOnly, SameSite=Lax, path=/, maxAge=SESSION_TTL_MS, NODE_ENV=production iken Secure. 200 + User.
   - Giris rate limit (express-rate-limit, zaten bagimlilik): ayni IP icin kisa pencerede asiri giris denemesinde 429, govde tek tip Error semasi (error.code = 'RATE_LIMITED' ya da errors.ts'teki uygun kod). Limit ve pencere sabit degil, modulde adlandirilmis sabit olsun; testlerde dusuk tutulabilmesi icin createApp'e opsiyonel ayar ya da env (AUTH_LOGIN_LIMIT) ile verilebilsin.
   - POST /auth/logout: oturum varsa revokedAt doldurulur, cookie silinir; 204 (oturum yoksa da 204).
   - GET /auth/me: requireAuth; 200 + User; yoksa 401.
2. T-11: middleware/auth.ts icindeki requireAuth/requireRole korunur; sahiplik icin yeniden kullanilabilir bir yardimci ekle (or. assertOwnerOrRole(resourceOwnerId, req.user, ...roles) -> baskasinin kaydinda 404 dondurmek icin Errors.notFound). loadSession'da suresi dolmus veya iptal edilmis oturum yok sayilir (mevcut davranis korunsun).
3. app.ts'de api.use('/auth', authRouter) bagla (loadSession'dan sonra).

Sinirlar:
- Yeni bagimlilik ekleme. Test yazma (testleri baska ajan yaziyor); backend/tests/ altina dokunma.
- backend/src/engine/, config/, prisma/schema.prisma, contracts/ degismez. Sozlesmeye birebir uy; uyusmazlik gorursen degistirme, raporda yaz.
- Sir/parola loga yazilmaz; hata yanitlari middleware/error.ts tek tip bicimiyle.
- TypeScript strict, gereksiz any yok, sessiz hata yutma yok. Kullaniciya donen mesajlar Turkce.

Bitirme: `npm run check` (repo kokunden) yesil olmali; calistirip ciktinin ozetini yaz. Commit ETME.
Cikti bicimi: degisen dosyalar listesi, her ucun davranisi bir satir, check ciktisi ozeti, sozlesmeyle bulunan uyusmazliklar.
