Gorev: WASTE backend T-12: GET /waste-types ve GET /collection-points uclari. Calisma klasoru bu git worktree'si.

Oku: AGENTS.md, backend/src/modules/README.md, contracts/openapi.yaml (/waste-types, /collection-points, WasteType, CollectionPoint semalari, ust duzey security: cookieAuth), tasks/T-12.md, backend/src/app.ts, backend/src/middleware/auth.ts (requireAuth), backend/src/shared/{db.ts,errors.ts}, backend/prisma/schema.prisma, backend/prisma/seed.ts.

Yaz: backend/src/modules/waste/ altinda routes.ts, controller.ts, service.ts, repository.ts, schemas.ts (katman sirasi route -> controller -> service -> repository). Bu modul sonra T-13/T-14 ile buyuyecek; dosya adlarini ona gore sec (or. catalog.service.ts degil, waste modulu icinde catalog fonksiyonlari).
- Iki uc da oturum ister (requireAuth): sozlesmede ust duzey security cookieAuth.
- Yalniz aktif kayitlar (WasteType.active, CollectionPoint aktiflik alani varsa) doner; yanit sozlesmedeki semayla birebir: alan adlari, birimler (kg). Veritabanindaki gram/ic alanlar sizmasin; ts/vs/bmp gibi motor katsayilari semada yoksa donmez.
- app.ts'de yalniz router baglama satirlarini ekle (api.use(...)), loadSession'dan sonra. Baska satira dokunma.
- Bir test dosyasi yaz: backend/tests/catalog.test.ts: oturumsuz 401; seed vatandas hesabiyla giris yapilamiyorsa (auth henuz yok) oturumu dogrudan Session tablosuna hashToken(newToken()) ile ekleyip cookie (SESSION_COOKIE) olarak gonder; 200 ve seed'deki 3 atik turu / 2 nokta.

Sinir: engine/, config/, contracts/, prisma/schema.prisma degismez. Yeni bagimlilik yok. TypeScript strict. Kullanici mesajlari Turkce.
Bitirme: repo kokunde `npm run check` yesil olmali; ciktinin ozetini yaz. Commit etme.
