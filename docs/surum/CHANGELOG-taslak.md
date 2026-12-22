# CHANGELOG taslağı (v0.1.0 – v0.3.0)

> **TASLAK.** Kapanış toplantısında `CHANGELOG.md` en üstüne (mevcut biçimle, `[Yayımlanmadı]` bölümünün üstüne) taşınır; tarihler etiket günü yazılır. Yalnız kanıtlı maddeler var; `<B doldurur>` ve `<C doldurur>` yer tutucuları ilgili kişi tarafından kanıtıyla doldurulur. Kaynak: `git log a/backend..a/V2-entegrasyon`, `tasks/T-*.md`, `docs/sprints/V1..V3.md`.

## [0.3.0] - <etiket günü> (V3 Yönetim paneli)

### Eklendi
- `GET /admin/dashboard`: yalnız ADMIN, yalnız VERIFIED kayıtlar, tüm okumalar tek transaction; `includesDemoData` demo teslim ve SIMULATED tartıyı da sayar (T-70; `admin-dashboard.test.ts` 16 test, A-09).
- Tartı uçları `POST /scale/readings`, `GET /scale/latest`; yeni migration `scale_reading` (T-72, P1 istisnası).
- Yönetici paneli, mobil görünüm, "Tartıdan al" düğmesi: <B doldurur> (T-80..T-82)
- Demo seed son hali ve uçtan uca UAT: <C doldurur> (T-90)

### Değişti
- Tartı isteğinde `eventId` nokta başına tekil, cihaz anahtarı >= 32 karakter, en az 0,001 kg (d57b6c1).

### Güvenlik
- T-72: security-auditor error yok, 4 warning düzeltildi; canlı deneme geçti.
- T-70: agy-review error yok; P2 (`includesDemoData`) düzeltildi (1f148d4).
- Bağımlılıklar: Prisma CLI zinciri için `overrides` (`deepmerge-ts` ^8.0.2, `effect` ^3.22.6) ve vitest 3 -> 5.1.2 (tinypool RCE, @vitest/mocker path traversal) (0e4cd0d, bef96da). Kalan: backend `zod` hâlâ 3.x (^3.24.0); yükseltme kararı açık.
- Test: `npm run check` 13 dosya 156/156 yeşil.

### Bilinen eksikler
- Tartı: tek ortak cihaz anahtarı, noktaya bağlı değil; LAN'da düz HTTP. Hackathon için kabul; üretimde nokta başına anahtar + TLS.
- Tartı: 600/15 dk limiti başarılı cihaz isteklerini de sayar (firmware aralığı >= 2 sn); limit testi yok; firmware `eventId`yi yeniden başlatmalar arasında tekil üretmeli; ESP32 tarafı (T-32) bağlanmadı.
- T-70: "VERIFIED olmayan tür listede yok" testinin ön koşulu garanti değil (P3).
- G3 açık: demo adım 1-6, `uat-ajani` raporu, özellik dondurma (S17).
- T-71 (toplama önceliği, P1): yalnız ADR dalı var; uygulanmadı.

## [0.2.0] - <etiket günü> (V2 WASTE Engine)

### Eklendi
- Doğrulama transaction'ı: durum + puan + CO₂e + enerji + audit tek transaction (T-40); E-03 100 kg -> 59,5 kg CO₂e, E-04 84,75 kWh.
- `GET /me/summary` ve `GET /rewards/transactions` (T-41; `summary.test.ts`, A-08, kullanıcı izolasyonu).
- Vatandaş ana sayfası, tahmini puan, DEMO/SIMULATED etiketleri: <B doldurur> (T-50..T-52)
- Engine'in transaction'a bağlanması A-07/A-08 (C kapsamı), 7 günlük demo geçmişi seed'i: <C doldurur> (T-60, T-61)

### Değişti
- Puan DB'ye yazılan yuvarlanmış ağırlıkla hesaplanır; eşzamanlı çakışma P2002/P2034 -> 409 (f2b3dd9).
- Özet tek anlık görüntü; yarım birim yukarı yuvarlama (fdd6bb5).
- V1 testlerinin beklentileri T-40'a göre güncellendi (505c776).

### Güvenlik
- Opus security-auditor error yok; agy-review error yok.
- A-07: eşzamanlı çift doğrulamada tek puan (`verify-transaction.test.ts`).
- Test: `npm run check` 11 dosya 105/105 yeşil.

### Bilinen eksikler
- G2 açık: demo adım 1-4 ve 6, arayüzde yasak ifade grep'i, `katsayi-inceleme`.
- <C doldurur> (katsayı incelemesi çıktısı)

## [0.1.0] - <etiket günü> (V1 Teslim zinciri)

### Eklendi
- Auth: register/login/logout/me, bcrypt, HttpOnly cookie, giriş rate limit (`AUTH_LOGIN_LIMIT` env) (T-10); rol ve sahiplik yardımcısı (T-11).
- Atık türleri ve toplama noktaları uçları (T-12); teslim oluştur/listele/detay (T-13).
- Görevli listesi, doğrula (hesapsız), reddet; yalnız PENDING değişir, aksi 409 (T-14, T-15).
- Giriş/kayıt, teslim formu, görevli paneli, KVKK sayfası: <B doldurur> (T-20..T-24)
- Engine (E-01..E-05) ve API testleri A-01..A-06: <C doldurur> (T-30, T-31)

### Değişti
- İzole test veritabanı (4f8c677).

### Güvenlik
- Opus security-auditor + agy incelemesi: kritik/yüksek bulgu yok; agy P1 (görevli nokta kapsamı) düzeltildi (b5394d4, 697b962).
- Yanlış rol 403, başkasının kaydı erişilemez (`roles.test.ts`, `deposits.test.ts`, `operator.test.ts`).
- Canlı: sunucu yeniden başlatılınca veri ve oturum duruyor (A-05).
- Test: `npm run check` 8 dosya 76/76 yeşil.

### Bilinen eksikler
- `VerifyIn.notes` doğrulanır ama şemada alan olmadığı için saklanmaz.
- Sözleşmede bazı 401/403/404/422 yanıtları eksik.
- Eşzamanlı verify/reject ve audit geri alma V1 sırasında canlı denenmedi (V2'de A-07 testiyle kapandı).
- G1 açık: A-01..A-06 testlerinin yeşili (C'nin T-31'i). G0 ekip maddeleri açık: frontend açılış (T-03), sözleşme dondurma (T-06), ADR-0006.
- `npm audit` bulguları için bkz. v0.3.0 Güvenlik.
