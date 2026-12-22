# TASKS.md — 24 saatlik görev listesi

> Ana görev listesi. Sürüm hedefleri ve kapılar: `docs/sprints/`. Görev kartları: `tasks/`.

S0 = yarışma başlangıcı. A backend, B arayüz, C engine + entegrasyon + sunum.
Görevi alan `[ ]` → `[~]`, bitiren `[x]` yazar ve kanıt (komut/ekran) notu düşer. Planlanan sürenin iki katını aşan görev ekibe söylenir.

---

## V0 · İskelet (S0–S2)

> Altyapı yarışma öncesi hazırlandı (K-06): repo, backend/frontend iskeleti, Prisma şeması, seed, engine + testler, CI. S0'daki iş: kurulum ve doğrulama.

- [ ] **T-00** (hepsi, 15 dk) `WASTE.md` okunur. Yığın ve kapsam itirazı varsa şimdi; sonra değişmez.
- [x] **T-01** (A) `npm install` (kökte), `package-lock.json` commit; `npm run check` yeşil; `GET /api/v1/health` 200. Kanıt (2026-12-19, N-6): temiz klonda `scripts/setup.ps1` (`npm ci`) 23 sn, health `{"status":"ok"}`; `npm run check` 180/180 (a/V2-entegrasyon 3ea6ad1).
- [x] **T-02** (A) `npm run db:migrate` ile ilk migration; şema hazır (`backend/prisma/schema.prisma`). Kanıt: temiz klonda migration 2/2 uygulandı (`init`, `scale_reading`), seed çalıştı, giriş 200.
- [x] **T-03** (B) `npm run dev:frontend` açılıyor; marka renkleri ve proxy hazır; logolar `frontend/public/brand/` içine kopyalanır. Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): Vite 5173 açılıyor, /api proxy 3000'e gidiyor, logo görünüyor.
- [x] **T-04** (C) Engine testleri (`npm test -w backend`) yeşil; katsayılar gözden geçirilir. Kanıt (2026-12-20): engine testleri E-01…E-11 yeşil (backend 218/218).
- [x] **T-05** (C) `npm run db:seed` çalışıyor: 3 atık türü, 2 nokta, 3 demo kullanıcı.
- [ ] **T-06** (hepsi, 15 dk) `contracts/openapi.yaml` gözden geçirilir ve **dondurulur**.

**Kapı G0 (S2):** health 200, frontend açılıyor, seed çalışıyor, sözleşme donmuş → `v0.0.0`.

## V1 · Teslim zinciri (S2–S7)

**A**
- [x] **T-10** Auth: register / login / logout / me; bcrypt; HttpOnly cookie; giriş rate limit.
- [x] **T-11** Rol ve sahiplik middleware'i.
- [x] **T-12** `GET /waste-types`, `GET /collection-points`.
- [x] **T-13** `POST /deposits`, `GET /deposits/me`, `GET /deposits/{id}`.
- [x] **T-14** `GET /operator/deposits`, `POST .../verify` (şimdilik hesapsız), `POST .../reject` (gerekçe zorunlu). Kanıt: a/V1-entegrasyon, `npm run check` yeşil; canlı: görevli doğrular, ikinci doğrulama 409.
- [x] **T-15** Koşullu güncelleme: sadece PENDING doğrulanır/reddedilir; aksi 409. Kanıt: a/V1-entegrasyon, `npm run check` yeşil; canlı: görevli doğrular, ikinci doğrulama 409.

**B**
- [x] **T-20** Giriş / kayıt ekranları, rol bazlı yönlendirme. Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): giriş sonrası vatandaş /vatandas, görevli /gorevli, yönetici /yonetim.
- [x] **T-21** Teslim oluştur formu, teslim geçmişi (durum etiketleri). Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): 4 kg teslim oluşturuldu (PENDING), geçmişte durum etiketleri.
- [x] **T-22** Görevli paneli: bekleyen liste, doğrula (kg + kalite + kaynak) ve reddet (gerekçe). Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): tart + doğrula (3,85 kg, 55 WP), gerekçeyle ret (3 karakterden kısa engelli).
- [x] **T-23** Boş, yükleniyor, hata durumları; çift tıklama engeli. Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8): backend kapalıyken "Erişilemiyor" + etiketli DEMO modu; yetkisiz rota mesajı; kısa ret gerekçesi hata bandı; gönder düğmeleri istek sürerken disabled (AuthPage, DepositPage, OperatorPage).
- [x] **T-24** `/kvkk` aydınlatma metni sayfası ve kayıt ekranında bağlantı; teslim formunda "yenilebilir gıdayı atık olarak teslim etmeyin" uyarısı. Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): altbilgide KVKK bağlantısı, teslim formunda yenilebilir gıda uyarısı.

**C**
- [x] **T-30** Engine: `reward.engine.ts`, `climate.engine.ts`, `energy.engine.ts` + birim testleri (E-01…E-05). Kanıt (2026-12-20): E-01…E-05 testleri yeşil (T-96 sonucu).
- [x] **T-31** API testleri (Supertest): A-01…A-06. Kanıt (2026-12-20): A-01…A-04, A-06 testleri yeşil; A-05 canlı (T-96 sonucu).
- [ ] **T-32** (P1, sadece parçalar S0'da eldeyse) ESP32 + HX711 kalibrasyonu. **S12'de çalışmıyorsa bırakılır.**

**Dinlenme:** C, S5–S7 arası.

**Kapı G1 (S7):** demo adım 1–2 çalışıyor; yanlış rol 403; veri yeniden başlatmada duruyor → `v0.1.0`.

## V2 · WASTE Engine (S7–S12)

**A**
- [x] **T-40** Doğrulama transaction'ı: durum + `PointTransaction` (idempotencyKey) + CO₂e + metan + enerji + `coefficientVersion` + AuditLog. Kanıt: a/V2-entegrasyon, `npm run check` 105/105 yeşil; `verify-transaction.test.ts` (E-01..E-04, A-07, A-08).
- [x] **T-41** `GET /me/summary`, `GET /rewards/transactions`.

**B**
- [x] **T-50** Vatandaş ana sayfası: **önlenen CO₂e büyük sayı**, puan, kg, kWh, son teslimler; "tahmini potansiyel" ve kaynak satırı. Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): CO₂e büyük sayı, puan, kg, kWh, son teslimler, kaynak satırı; değerler /me/summary ile aynı.
- [x] **T-51** Teslim formunda tahmini puan gösterimi (sunucudan gelen katsayıyla). Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): formda tahmini puan (~36 WP, 3 kg kahve posası).
- [x] **T-52** DEMO / SIMULATED etiketleri; "puanın parasal değeri yoktur" notu. Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): DEMO etiketleri ve "puanların parasal değeri yoktur" notu.

**C**
- [x] **T-60** Hazır engine'i A'nın transaction'ına bağlama ve uçtan uca test (A-07, A-08). Kanıt (2026-12-20): A-07, A-08 testleri yeşil; arayüzde çift doğrulama 409.
- [x] **T-61** Seed'e demo geçmişi: son 7 günde doğrulanmış teslimler (`isDemo = true`). (10 VERIFIED + 10 EARN, 270cf04)
- [x] **T-62** Sunum: mevcut `WASTE.pptx` üzerinde iklim slaytı (CO₂e yöntemi) ve uygulanabilirlik slaytı (konum, mevzuat, gelir modeli; `docs/UYGULANABILIRLIK.md` §1, §4) taslağı. Kanıt (2026-12-20, A, C onayı kullanıcı üzerinden): `WASTE_guncel.pptx` (15 slayt): iklim etkisi slaytı (EPA WARM v16, 0,60 kg CO₂e/kg), uygulanabilirlik ve ticarileşme metinleri; asıl `WASTE.pptx` PowerPoint'te açılmıyordu (slayt 7–8 çizgilerde negatif boyut), onarıldı.

**Dinlenme:** B, S9–S11 arası.

**Kapı G2 (S12):** demo adım 1–4 ve 6; 100 kg → 59,5 kg CO₂e ve 84,75 kWh testleri geçiyor → `v0.2.0`.

## V3 · Yönetim paneli (S12–S17)

**A**
- [x] **T-70** `GET /admin/dashboard`: toplam kg, CO₂e, kWh, kullanıcı sayısı, bekleyen, tür dağılımı (sadece VERIFIED).
- [x] **T-71** (P1) Toplama önceliği ucu. Kanıt (2026-12-20): ADR-0009 kabul; engine + uç + sözleşme 0.1.0; `npm run check` ve canlı `npm run smoke -w backend` (öncelik 200).
- [x] **T-72** (P1) `POST /scale/readings`, `GET /scale/latest` (cihaz anahtarı ile).

**B**
- [x] **T-80** Yönetici paneli: kartlar + Recharts tür dağılımı. Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): kartlar + tür dağılımı grafiği; 64,85 kg / 36,94 kg CO₂e / 52,6 kWh = /admin/dashboard.
- [x] **T-81** Mobil görünüm ve kontrast kontrolü. Not (2026-12-20, A): 375 px mobilde /yonetim ve /gorevli yatay taşma yok; kontrast ölçülmedi (B). Kanıt (2026-12-20, A): 4 sayfada 302 metin öğesi WCAG AA kontrast ölçümü, eşik altı 0; 375 px mobilde 4 sayfada yatay taşma 0.
- [x] **T-82** (P1) Görevli ekranında "tartıdan al" düğmesi. Kanıt (2026-12-20, A tarayıcıda canlı, b/frontend 5a31aa8 + V2 backend): "Tartıdan al" ESP32 okumasını (3,85 kg) getirip kaynağı SCALE yaptı.

**C**
- [x] **T-90** Demo seed verisinin son hali; uçtan uca elle deneme. (oncelik demosu: Kafeterya HIGH, Yemekhane MEDIUM; smoke 19/19, 270cf04)

**Dinlenme:** A, S13–S15 arası.

**Kapı G3 (S17) — YENİ ÖZELLİK KAPANIR:** demo adım 1–6 eksiksiz → `v0.3.0`.

## V4 · Kararlı sürüm (S17–S20)

- [ ] **T-95** (A, B) Sadece hata düzeltme; her düzeltmeden sonra demo akışı baştan.
- [x] **T-96** (C) Test listesinin tamamı çalıştırılır; sonuç bu dosyanın sonuna yazılır. Kanıt (2026-12-20): sonuç dosyanın sonunda.
- [x] **T-97** (C) README ile temiz klasörde sıfırdan kurulum. Kanıt (2026-12-20, A): backend temiz klon `setup.ps1` 21 sn + check 218/218 + smoke 19/19; frontend temiz klon `npm ci` 9 sn + check 83/83 + build.
- [ ] **T-98** (C) Yedek: demo akışının ekran kaydı; gerçek ekran görüntüleri `WASTE.pptx` slayt 07 ve 08'e. Not (2026-12-20, A): gerçek ekran görüntüleri `WASTE_guncel.pptx` slayt 07 ve 08'de; demo ekran kaydı (video) henüz yok.

**Kapı G4 (S20) — KOD DONDURMA:** test listesi yeşil, temiz kurulum çalışıyor → `v0.4.0-rc`.

## Teslim (S20–S24)

- [ ] **T-100** (A, B) Sadece kritik hata düzeltme.
- [ ] **T-102** (hepsi) Prova 1 (S21), düzeltmeler, Prova 2 (S23).
- [ ] **T-103** (hepsi) `v0.4.0` etiketi; şarj, hotspot, yedek video hazır.

**Dinlenme:** Sunumu yapacak kişi S19–S21 arası uyur.

---

## V5 · Şeffaf defter, kurum, sadakat (yarışma sonrası; ADR-0010)

Ayrıntı ve test listesi: `docs/sprints/V5.md`.

- [ ] **T-110** (A) Defter: `ledger_event` hash zinciri + `user_key`; doğrulamada EARN olayı.
- [ ] **T-111** (A) Günlük Merkle kökü + şeffaflık uçları.
- [ ] **T-112** (A) Makbuz uçları (Merkle kanıtı).
- [ ] **T-113** (A) `POST /me/erase` kripto-parçalama.
- [ ] **T-114** (A) Kurum hesabı, üyelik, davet, kurum paneli ucu.
- [ ] **T-115** (C) Engine: sadakat seviyesi, puan son kullanma.
- [ ] **T-116** (A) Ödül teklifi + kapalı devre harcama.
- [ ] **T-117** (A) PostgreSQL profili, indeks, cursor sayfalama.
- [ ] **T-118** (A) Yük testi, `docs/olcek.md`.
- [ ] **T-119** (C) `config/public-stats.json` kaynaklı gerçek veri.
- [ ] **T-120** (B) Tasarım yenileme (etki sayaçları, adım kartları, zaman çizgisi).
- [ ] **T-121** (B) Bireysel/Kurumsal giriş + kurum paneli.
- [ ] **T-122** (B) Şeffaflık sayfası + makbuz doğrulama.
- [ ] **T-123** (B) Cüzdan, rozet, ödül mağazası.
- [ ] **T-124** (B) Verilerimi sil + KVKK metni.
- [ ] **T-125** (hepsi) Güvenlik incelemesi, DPIA, avukat soruları.

**Kapı G5:** test listesi yeşil, güvenlik temiz, şeffaflık canlı denendi → `v0.5.0`.

---

## Test listesi (minimum)

| ID | Senaryo | Beklenen | Sürüm |
|---|---|---|---|
| E-01 | Puan: 5 kg, Kt 10, iyi (1,2) | 60 | V1 |
| E-02 | Puan: ret | 0 | V1 |
| E-03 | CO₂e: 100 kg karma gıda | 59,5 kg (±0,1) | V1 |
| E-04 | Enerji: 100 kg, TS 0,25 VS 0,85 BMP 0,40 | 8,5 m³ · 84,75 kWh | V1 |
| E-05 | Eksik/geçersiz katsayı | Hata; sessiz varsayılan yok | V1 |
| A-01 | Ağırlık ≤ 0 veya > 50 kg | 422, kayıt yok | V1 |
| A-02 | Vatandaş doğrulama ucunu çağırır | 403 | V1 |
| A-03 | Başkasının teslimini okuma | 404/403 | V1 |
| A-04 | Ret gerekçesiz | 422 | V1 |
| A-05 | Yeniden başlatma sonrası veri | Duruyor | V1 |
| A-06 | Yanlış parola tekrarları | 429 | V1 |
| A-07 | Aynı teslimi iki kez doğrulama (eşzamanlı dahil) | Biri 200, diğeri 409; tek puan | V2 |
| A-08 | Reddedilen teslim toplamlarda | Görünmez | V2 |
| A-09 | Dashboard toplamı = VERIFIED kayıt toplamı | Eşit | V3 |

## Zaman kalırsa (sadece kendi görevi bitmişse)

P1 listesi (`MIMARI.md` §4). Yetişmeyecekler listesi kesinlikle kodlanmaz.

## T-96 sonucu (2026-12-20)

Komut: `npx vitest run --root backend --reporter=verbose` (V2) → 218/218. Frontend `npm run check` (b/frontend 5a31aa8) → 83/83 + build.

| ID | Sonuç | Kanıt |
|---|---|---|
| E-01 … E-05 | Geçti | otomatik test (ID adlı testler, kalan 0) |
| A-01 … A-04, A-06 | Geçti | otomatik test |
| A-05 | Geçti | canlı: giriş → sunucu kapatıldı (health 000) → yeniden açıldı; aynı cookie /auth/me 200, puan/kg/bekleyen aynı |
| A-07 | Geçti | otomatik test (eşzamanlı dahil) + arayüzde ikinci doğrulama 409 |
| A-08 | Geçti | otomatik test |
| A-09 | Geçti | otomatik test + canlı: yönetici paneli = /admin/dashboard |

Başarısız senaryo yok. Denenmeyen: ESP32 donanımı (tartı ucu cihaz yerine curl ile beslendi), mobil görünüm (B'nin V3 kanıtı var, A denemedi).

