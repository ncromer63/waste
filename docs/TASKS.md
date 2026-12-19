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
- [ ] **T-03** (B) `npm run dev:frontend` açılıyor; marka renkleri ve proxy hazır; logolar `frontend/public/brand/` içine kopyalanır.
- [ ] **T-04** (C) Engine testleri (`npm test -w backend`) yeşil; katsayılar gözden geçirilir.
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
- [ ] **T-20** Giriş / kayıt ekranları, rol bazlı yönlendirme.
- [ ] **T-21** Teslim oluştur formu, teslim geçmişi (durum etiketleri).
- [ ] **T-22** Görevli paneli: bekleyen liste, doğrula (kg + kalite + kaynak) ve reddet (gerekçe).
- [ ] **T-23** Boş, yükleniyor, hata durumları; çift tıklama engeli.
- [ ] **T-24** `/kvkk` aydınlatma metni sayfası ve kayıt ekranında bağlantı; teslim formunda "yenilebilir gıdayı atık olarak teslim etmeyin" uyarısı.

**C**
- [ ] **T-30** Engine: `reward.engine.ts`, `climate.engine.ts`, `energy.engine.ts` + birim testleri (E-01…E-05).
- [ ] **T-31** API testleri (Supertest): A-01…A-06.
- [ ] **T-32** (P1, sadece parçalar S0'da eldeyse) ESP32 + HX711 kalibrasyonu. **S12'de çalışmıyorsa bırakılır.**

**Dinlenme:** C, S5–S7 arası.

**Kapı G1 (S7):** demo adım 1–2 çalışıyor; yanlış rol 403; veri yeniden başlatmada duruyor → `v0.1.0`.

## V2 · WASTE Engine (S7–S12)

**A**
- [x] **T-40** Doğrulama transaction'ı: durum + `PointTransaction` (idempotencyKey) + CO₂e + metan + enerji + `coefficientVersion` + AuditLog. Kanıt: a/V2-entegrasyon, `npm run check` 105/105 yeşil; `verify-transaction.test.ts` (E-01..E-04, A-07, A-08).
- [x] **T-41** `GET /me/summary`, `GET /rewards/transactions`.

**B**
- [ ] **T-50** Vatandaş ana sayfası: **önlenen CO₂e büyük sayı**, puan, kg, kWh, son teslimler; "tahmini potansiyel" ve kaynak satırı.
- [ ] **T-51** Teslim formunda tahmini puan gösterimi (sunucudan gelen katsayıyla).
- [ ] **T-52** DEMO / SIMULATED etiketleri; "puanın parasal değeri yoktur" notu.

**C**
- [ ] **T-60** Hazır engine'i A'nın transaction'ına bağlama ve uçtan uca test (A-07, A-08).
- [x] **T-61** Seed'e demo geçmişi: son 7 günde doğrulanmış teslimler (`isDemo = true`). (10 VERIFIED + 10 EARN, 270cf04)
- [ ] **T-62** Sunum: mevcut `WASTE.pptx` üzerinde iklim slaytı (CO₂e yöntemi) ve uygulanabilirlik slaytı (konum, mevzuat, gelir modeli; `docs/UYGULANABILIRLIK.md` §1, §4) taslağı.

**Dinlenme:** B, S9–S11 arası.

**Kapı G2 (S12):** demo adım 1–4 ve 6; 100 kg → 59,5 kg CO₂e ve 84,75 kWh testleri geçiyor → `v0.2.0`.

## V3 · Yönetim paneli (S12–S17)

**A**
- [x] **T-70** `GET /admin/dashboard`: toplam kg, CO₂e, kWh, kullanıcı sayısı, bekleyen, tür dağılımı (sadece VERIFIED).
- [x] **T-71** (P1) Toplama önceliği ucu. Kanıt (2026-12-20): ADR-0009 kabul; engine + uç + sözleşme 0.1.0; `npm run check` ve canlı `npm run smoke -w backend` (öncelik 200).
- [x] **T-72** (P1) `POST /scale/readings`, `GET /scale/latest` (cihaz anahtarı ile).

**B**
- [ ] **T-80** Yönetici paneli: kartlar + Recharts tür dağılımı.
- [ ] **T-81** Mobil görünüm ve kontrast kontrolü.
- [ ] **T-82** (P1) Görevli ekranında "tartıdan al" düğmesi.

**C**
- [x] **T-90** Demo seed verisinin son hali; uçtan uca elle deneme. (oncelik demosu: Kafeterya HIGH, Yemekhane MEDIUM; smoke 19/19, 270cf04)

**Dinlenme:** A, S13–S15 arası.

**Kapı G3 (S17) — YENİ ÖZELLİK KAPANIR:** demo adım 1–6 eksiksiz → `v0.3.0`.

## V4 · Kararlı sürüm (S17–S20)

- [ ] **T-95** (A, B) Sadece hata düzeltme; her düzeltmeden sonra demo akışı baştan.
- [ ] **T-96** (C) Test listesinin tamamı çalıştırılır; sonuç bu dosyanın sonuna yazılır.
- [ ] **T-97** (C) README ile temiz klasörde sıfırdan kurulum.
- [ ] **T-98** (C) Yedek: demo akışının ekran kaydı; gerçek ekran görüntüleri `WASTE.pptx` slayt 07 ve 08'e.

**Kapı G4 (S20) — KOD DONDURMA:** test listesi yeşil, temiz kurulum çalışıyor → `v0.4.0-rc`.

## Teslim (S20–S24)

- [ ] **T-100** (A, B) Sadece kritik hata düzeltme.
- [ ] **T-102** (hepsi) Prova 1 (S21), düzeltmeler, Prova 2 (S23).
- [ ] **T-103** (hepsi) `v0.4.0` etiketi; şarj, hotspot, yedek video hazır.

**Dinlenme:** Sunumu yapacak kişi S19–S21 arası uyur.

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
