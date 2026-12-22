# WASTE — Mimari ve Kapsam (KodRota 2026 · Growtogether)

> Yarışma: **KodRota 2026** · Tema: **İklim Eylemi** · Süre: **24 saat** · Ekip: **Growtogether (3 kişi)**
> Bu belge projenin tek geçerli mimari tanımıdır. Kararı değiştirmek için önce §14'e karar satırı yazılır.
>
> **Dayanaklar:**
> 1. Ekibin kendi planı: `WASTE_Teknik_Mimari_Raporu.pdf` (7 Aralık 2026) ve konuşmacı notları. Ürün, roller, puan ve enerji motoru buradan gelir.
> 2. Veri doğruluğu kuralları: ağırlık kaynağı etiketi, çift kayıt koruması, "tahmini" dili, tek hata formatı, test listesi.
> 3. Hukuk, ekonomi ve sürdürülebilirlik çerçevesi: `docs/UYGULANABILIRLIK.md`. WASTE atığı taşımaz ve işlemez; kayıt ve raporlama platformudur.
> 4. `haci` çalışma düzeni: AGENTS.md, önce sözleşme, görev listesi, yazan ile denetleyenin ayrı olması. 24 saate göre hafifletildi.

---

## 1. Ürün

**Problem:** Organik atık çöp sahasında oksijensiz çürür ve metan üretir. Ekonomik değeri de kaybolur.

**Çözüm:** WASTE, organik atığın toplama noktasına teslim edilmesini, görevli tarafından tartılıp doğrulanmasını, vatandaşa bir kez puan verilmesini ve her doğrulanmış kilogram için **önlenen emisyon (kg CO₂e)** ile **teorik biyogaz enerjisinin (kWh)** hesaplanmasını tek akışta birleştirir.

**Motto:** Bugünün atıkları, yarının enerjisi.

**İklim teması için ana metrik:** Doğrulanmış atıktan hesaplanan **önlenen kg CO₂e**. Enerji (kWh) ve puan bunu destekler. Ana sayfada ve yönetim panelinde en büyük sayı budur.

## 2. Roller

| Rol | Ne yapar |
|---|---|
| **Vatandaş** (CITIZEN) | Teslim kaydı oluşturur (tür, nokta, tahmini kg). Puanını, doğrulanmış kg'ını, CO₂e ve enerji katkısını görür. |
| **Görevli** (OPERATOR) | Atandığı noktadaki bekleyen teslimleri tartar; doğrular veya gerekçeyle reddeder. |
| **Yönetici** (ADMIN) | Toplam doğrulanmış kg, CO₂e, enerji, tür dağılımı ve bekleyen teslimleri görür; noktaları yönetir. |

Kayıt olan herkes CITIZEN'dir. Görevli ve yönetici hesapları seed ile gelir.

## 3. Demo akışı (jüriye gösterilecek, 2 dakika)

1. Vatandaş giriş yapar, "3 kg sebze-meyve, Kampüs Yemekhane noktası" teslim kaydı oluşturur → durum **BEKLİYOR**.
2. Görevli panelinde kayıt görünür; tartım **2,8 kg**, kalite **iyi** girilir → **DOĞRULANDI**.
3. Aynı anda: puan bir kez yüklenir, CO₂e ve enerji hesaplanır.
4. Vatandaş ana sayfasında puan, kg, **önlenen CO₂e** ve kWh güncellenmiş görünür.
5. Yönetici panelinde toplamlar ve tür dağılımı güncellenir.
6. (Gösterilirse) Aynı doğrulama ikinci kez gönderilir → reddedilir, puan artmaz.

---

## 4. Kapsam

### P0: yetişecek (çekirdek)

| # | Özellik |
|---|---|
| P0-1 | Kayıt, giriş, çıkış (cookie oturum, bcrypt) ve rol kontrolü |
| P0-2 | Atık türleri ve toplama noktaları (seed) |
| P0-3 | Teslim kaydı oluşturma ve kendi geçmişini görme |
| P0-4 | Görevli: bekleyen liste, doğrulama (gerçek kg + kalite), gerekçeli ret |
| P0-5 | Doğrulamada tek transaction: durum + puan + CO₂e + enerji + denetim kaydı |
| P0-6 | WASTE Engine: puan, CO₂e, enerji (saf fonksiyonlar, birim testli) |
| P0-7 | Vatandaş ana sayfası: puan, doğrulanmış kg, CO₂e, kWh, son işlemler |
| P0-8 | Yönetici paneli: toplamlar, tür dağılımı, bekleyen sayısı |
| P0-9 | Ağırlık kaynağı etiketi (MANUAL / SCALE / SIMULATED) ve demo verisi işareti |
| P0-10 | Sentetik seed verisi (açıkça demo olarak işaretli) |

### P1: koşullu (P0 sağlamsa)

- Toplama önceliği skoru (S = 0,45F + 0,35T + 0,20E)
- ESP32 + HX711 tartı: görevli ekranına ağırlık gönderir (kaynak = SCALE)
- Puan cüzdanı ayrı sayfa, tarih filtresi
- Nokta yönetimi formu (oluştur/düzenle)

### Yetişmeyecek (sunumda "gelecek vizyonu" olarak anlatılır, kodlanmaz)

Harita ve rota, QR tek kullanımlık kod, ödül kataloğu ve harcama, bildirim, dışa aktarma, sıcaklık/nem/gaz sensörleri, görüntü ile tür tanıma, tesis entegrasyonu, belediye entegrasyonu, PostgreSQL ve canlı dağıtım.

---

## 5. Sürüm planı (V0 → V4)

| Sürüm | Saat | Çıkış ölçütü (kapı) | Etiket |
|---|---|---|---|
| **V0 — İskelet** | 0–2 | `npm install` tamam, `npm run check` yeşil, `/api/v1/health` 200, frontend açılıyor, seed çalışıyor, sözleşme donmuş | `v0.0.0` |
| **V1 — Teslim zinciri** | 2–7 | Giriş → teslim oluştur → görevli doğrula/reddet; yanlış rol 403; veri yeniden başlatmada duruyor | `v0.1.0` |
| **V2 — WASTE Engine** | 7–12 | Doğrulamada tek transaction ile puan + CO₂e + enerji; vatandaş ana sayfası gerçek veriyle; çift puan yok | `v0.2.0` |
| **V3 — Yönetim paneli** | 12–17 | Yönetici paneli; demo akışı 1–6 eksiksiz; P1 sadece P0 sağlamsa. **17. saatte yeni özellik kapanır** | `v0.3.0` |
| **V4 — Kararlı sürüm** | 17–20 | Sadece hata düzeltme, test listesinin tamamı, temiz kurulum denemesi, gerçek ekran görüntüleri. **20. saatte kod dondurma** | `v0.4.0-rc` |
| **Teslim** | 20–24 | Kritik hata dışında değişiklik yok; 2 prova, yedek video | `v0.4.0` |

Kesinti kuralları:
- Bir kapı geçilmeden sonraki sürümün işine başlanmaz.
- V1 çalışmıyorsa P1 (tartı, öncelik skoru) hiç başlamaz.
- V2 yetişmezse puan korunur, enerji çıkarılır; CO₂e (ana metrik) asla çıkarılmaz.
- Çalışan son etiket her zaman geri dönüş noktasıdır.

---

## 6. Mimari

```
Tarayıcı (React)  ──HTTP /api/v1──▶  Express API
                                       │ routes → middleware (oturum, rol) → controller
                                       │ → service (iş kuralı) → repository (Prisma)
                                       │ → WASTE Engine (saf fonksiyonlar)
                                       ▼
                                     SQLite (Prisma)

ESP32 tartı (P1) ──POST /api/v1/scale/readings──▶ görevli ekranında son okuma
```

### Kesin kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Repo | Tek repo `waste` (ADR-0011). Önceki düzen: üç repo (ADR-0008): `waste-backend` (backend, engine, sözleşme, belgeler), `waste-frontend`, `waste-management` | Her kişi kendi reposunda; sözleşme backend'de tek kaynak, frontend etiketli kopyayı kullanır |
| Backend | Node.js + Express + TypeScript + Zod | Ekip raporundaki seçim |
| Veri | **Prisma + SQLite** | Rapor PostgreSQL diyordu; 24 saatte kurulum riskini sıfırlar. Prisma ile sonradan PostgreSQL'e geçiş tek satır (K-04) |
| Frontend | React + TypeScript + Vite + Tailwind, React Router | Ekip raporundaki seçim; tek web uygulaması, mobil öncelikli |
| Grafik | Recharts | Ekip raporundaki seçim |
| Oturum | Aynı origin, HttpOnly cookie oturumu | Raporun önerdiği sade yol; JWT yenileme yükü yok |
| Test | Vitest (engine + birim), Supertest (API) | Ekip raporundaki seçim; Playwright sadece zaman kalırsa |
| Canlılık | Sayfa yenileme / 3 sn polling | WebSocket gereksiz risk |
| Dağıtım | Yerel: backend 3000, frontend 5173 (Vite proxy `/api`) | İnternet bağımsız demo |

### Modüller (backend)

`auth`, `users`, `waste` (türler, noktalar, teslimler), `rewards` (puan defteri), `analytics` (özetler), `audit`. Hesaplar `engine/` altında saf fonksiyonlardır; HTTP ve veritabanını bilmez.

---

## 7. Repo yapısı

```
Desktop\WASTE\
├── waste-backend\   → bu repo (aşağıda)
├── frontend\  → React + Vite + Tailwind; contracts/openapi.yaml etiketli kopya
└── management\ → plan, kararlar, dersler, değerlendirmeler

waste-backend/
├── AGENTS.md  CLAUDE.md  README.md  MIMARI.md  WASTE.md  VERSION  CHANGELOG.md
├── .claude/
│   ├── agents/      # mimari, backend/engine/frontend/test geliştirici, güvenlik/tutarlılık denetçi, uat
│   ├── skills/      # surum-baslat, gorev-karti, kalite-kapisi, surum-kapisi, sozlesme-degisikligi, katsayi-inceleme, demo-prova, devir
│   ├── devir/       # oturum devir notları
│   └── settings.json  # izinler: .env okunmaz; push/merge/kurulum sorulur
├── package.json                    # npm workspaces: backend · check/dev/db betikleri
├── .github/workflows/check.yml     # CI: install → typecheck → test → build
├── .github/pull_request_template.md
├── scripts/{setup.ps1,check.ps1}   # Windows kurulum ve kalite kapısı (ASCII)
├── contracts/openapi.yaml          # v0.0'da donar
├── config/coefficients.json        # Tüm katsayılar ve kaynakları (sürümlü)
├── backend/
│   ├── src/
│   │   ├── app.ts  server.ts
│   │   ├── config/{env.ts,coefficients.ts}      # Zod ile doğrulanır; geçersizse başlamaz
│   │   ├── middleware/{auth.ts,error.ts}        # Oturum, rol, tek tip hata
│   │   ├── shared/{db.ts,errors.ts,units.ts}
│   │   ├── engine/                              # HAZIR: puan, CO₂e, enerji (saf, testli)
│   │   └── modules/                             # V1'den itibaren (modules/README.md)
│   ├── prisma/{schema.prisma,seed.ts}           # HAZIR
│   └── tests/                                   # engine, katsayı, health testleri
├── device/scale/                   # P1: ESP32 + HX711
├── docs/
│   ├── TASKS.md  SUNUM.md  UYGULANABILIRLIK.md  AGENT_WORKFLOW.md  CLAUDE_CODE_BASLANGIC.md
│   ├── sprints/{V0..V4,TESLIM}.md   # hedef, sahip, kapı, durum
│   ├── decisions/0001..0009         # ADR
│   └── releases/                    # sürüm manifestleri
├── tasks/                           # görev kartları (_SABLON.md)
└── uat/{SENARYOLAR.md,reports/}
```

---

## 8. Veri modeli (Prisma, SQLite)

| Tablo | Alanlar | Kural |
|---|---|---|
| `User` | id, name, email (unique), passwordHash, role, createdAt | Rol sunucuda atanır |
| `WasteType` | id, code, name, pointFactor, ts, vs, bmp, climateFactorKey, active | Katsayılar `coefficients.json`'dan seed |
| `CollectionPoint` | id, name, address, capacityKg, operatorId, active | |
| `Deposit` | id, userId, wasteTypeId, pointId, declaredWeightG, verifiedWeightG?, quality?, status, weightSource?, isDemo, rejectReason?, co2eAvoidedG?, methaneL?, energyWh?, coefficientVersion?, createdAt, verifiedAt? | Ağırlık **tamsayı gram**; hesaplar doğrulamada yazılır |
| `PointTransaction` | id, userId, depositId, amount, type (EARN/REVERSAL), idempotencyKey (unique), createdAt | Teslim başına tek EARN |
| `AuditLog` | id, actorId, action, entityType, entityId, createdAt | Hassas veri yok |

- Durumlar: `PENDING → VERIFIED` veya `PENDING → REJECTED`. Başka geçiş yok.
- Doğrulama: `UPDATE ... WHERE status = 'PENDING'` koşullu güncelleme + puan + hesaplar + audit **tek transaction**. Yarışan iki istekten sadece biri kazanır.
- Gösterimde gram → kg (Türkçe sayı biçimi: `2,8 kg`).

---

## 9. WASTE Engine

Tüm katsayılar `config/coefficients.json` içinde, `version` alanıyla. Her hesap sonucuna kullanılan sürüm yazılır.

### 9.1 Puan

```
P = floor(M × Kt × Kq)
```

M doğrulanmış kg, Kt tür katsayısı, Kq kalite çarpanı. Sebze/meyve 10, kahve posası 12, uygun yemek atığı 15 WP/kg. Kalite: iyi 1,2 · normal 1 · düşük 0,5 · ret 0. Örnek: 5 kg × 10 × 1,2 = **60 WP**. Katsayılar deneyseldir, parasal karşılığı yoktur.

### 9.2 Önlenen emisyon (iklim, ana metrik)

```
önlenen_kg_co2e = M_kg × (F_depolama − F_biyogaz) / 907,185 × 1000
```

- Kaynak: US EPA WARM v16 (Aralık 2023), Management Practices, Exhibit 1-1, "Food Waste" satırı (MTCO₂E / short ton): düzenli depolama **+0,50**, kuru anaerobik çürütme + olgunlaştırma **−0,04**, ıslak AD + olgunlaştırma −0,06, kompost −0,15.
- WASTE'in yönü biyogaz olduğu için **kuru AD + olgunlaştırma** seçildi; AD seçenekleri içinde en düşük faydayı verdiği için temkinli.
- Faktör: (0,50 − (−0,04)) / 0,907185 = **0,595 ≈ 0,60 kg CO₂e / kg** karma gıda atığı.
- Örnek: 100 kg → **59,5 kg CO₂e** (test C-02).
- Atık türüne göre farklı WARM satırları (ekmek, meyve-sebze) P1'dir; V2'de tüm türler "karma gıda atığı" faktörünü kullanır ve bu arayüzde yazar.
- **Sınırlamalar (arayüzde ve sunumda):** ABD ortalaması, Türkiye saha katsayısı değildir. Değer **tahmini potansiyeldir**; tesis teslimi doğrulanmadığı için gerçekleşmiş azaltım değildir. "Karbon kredisi" veya "kesin azaltım" denmez.

### 9.3 Teorik enerji

```
V(CH₄) [m³] = M × TS × VS × BMP
E [kWh]     = V(CH₄) × H      (H = 9,97 kWh/m³)
```

Örnek: 100 kg × 0,25 × 0,85 × 0,40 = 8,5 m³ → **84,75 kWh** brüt kimyasal enerji. Bu elektrik üretimi değildir; tesis kayıpları hariçtir. TS/VS/BMP değerleri ekip raporundaki örnek değerlerdir ve **kaynakla doğrulanmadı**; doğrulanana kadar arayüzde "örnek katsayı" etiketi görünür.

### 9.4 Toplama önceliği (P1)

`S = 0,45F + 0,35T + 0,20E` (0–100). 75+ yüksek, 45+ orta. Ağırlıklar varsayımsaldır. Doluluk sensör değil, bekleyen teslimlerden tahmin edilir.

### 9.5 Çift sayım ve dürüstlük kuralları

- Sadece **VERIFIED** teslimler toplamlara, puana ve iklim hesabına girer.
- Aynı teslim ikinci kez doğrulanamaz; puan `idempotencyKey = deposit:<id>:earn` ile tekildir.
- SIMULATED kaynaklı ağırlık ve `isDemo` kayıtlar arayüzde metinle "DEMO" olarak etiketlenir.

---

## 10. API sözleşmesi (özet)

Tam tanım `contracts/openapi.yaml`. Taban yol `/api/v1`. v0.0'dan sonra değişiklik üç kişinin onayıyla yapılır.

| Uç | Rol | Sürüm |
|---|---|---|
| `GET /health` | herkes | V0 |
| `POST /auth/register` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` | – / oturumlu | V1 |
| `GET /waste-types` · `GET /collection-points` | oturumlu | V1 |
| `POST /deposits` | CITIZEN | V1 |
| `GET /deposits/me` · `GET /deposits/{id}` | sahibi / OPERATOR / ADMIN | V1 |
| `GET /operator/deposits?status=PENDING` | OPERATOR (atandığı nokta), ADMIN | V1 |
| `POST /operator/deposits/{id}/verify` | OPERATOR, ADMIN | V1 (hesaplar V2) |
| `POST /operator/deposits/{id}/reject` | OPERATOR, ADMIN | V1 |
| `GET /me/summary` | CITIZEN | V2 |
| `GET /rewards/transactions` | CITIZEN | V2 |
| `GET /admin/dashboard` | ADMIN | V3 |
| `GET /operator/collection-priority` | OPERATOR, ADMIN | V3 (P1, ADR-0009) |
| `POST /scale/readings` · `GET /scale/latest?pointId=` | cihaz anahtarı / OPERATOR | P1 |

**Hata formatı (tek tip):**

```json
{ "error": { "code": "DEPOSIT_ALREADY_VERIFIED", "message": "Bu atık teslimi daha önce doğrulanmıştır." } }
```

400 veri, 401 oturum, 403 yetki, 404 yok, 409 çakışma (zaten doğrulanmış), 422 doğrulama, 429 hız sınırı. Üretimde stack trace dönülmez.

---

## 11. Arayüz

Mobil öncelikli vatandaş ekranları; masaüstü ağırlıklı görevli ve yönetici panelleri.

**Marka renkleri (ekip raporu):** ana `#0F5D3A`, vurgu `#7CC242`, metin `#2E3A3F`, zemin `#FAFCF8`, destek `#F0F6EA`, koyu `#182C25`, beyaz `#FFFFFF`, hata `#DC2626`. Logolar: `WASTE_Growtogether_Final/Marka/`.

| Ekran | İçerik |
|---|---|
| Giriş / kayıt | Türkçe hata, yükleniyor durumu |
| Vatandaş ana sayfa | **Önlenen CO₂e (büyük)**, puan, doğrulanmış kg, kWh, son teslimler ve durumları |
| Teslim oluştur | Tür, nokta, tahmini kg, tahmini puan |
| Görevli paneli | Bekleyen liste; gerçek kg, kalite, ağırlık kaynağı; doğrula / reddet (gerekçe zorunlu) |
| Yönetici paneli | Toplam CO₂e, kg, kWh, kullanıcı, bekleyen; tür dağılımı grafiği |

Her ekranda boş, yükleniyor, hata ve yetkisiz durum tasarlanır. Çift tıklama arayüzde engellenir; asıl koruma backend'dedir. Demo ve tahmini değerler renkle **ve metinle** ayrılır.

## 12. Güvenlik (hackathon minimumu)

- bcrypt ile parola hash; HttpOnly + SameSite cookie; girişte rate limit ve genel hata mesajı.
- Her istekte rol ve sahiplik kontrolü (IDOR testi). Arayüzde butonu gizlemek yetki değildir.
- Zod ile girdi doğrulama; ağırlık > 0 ve ≤ 50 kg.
- `.env`, `*.db`, `device/secrets.h` `.gitignore`'da. Seed parolaları sadece demo içindir.
- KVKK minimizasyonu: sadece ad, e-posta, parola hash'i. T.C. kimlik no ve konum yok.

## 13. Ekip

| Kişi | Alan | Klasörler |
|---|---|---|
| **A — Backend** | API, veritabanı, oturum, transaction | `backend/` (engine hariç), `contracts/` |
| **B — Arayüz** | Tüm ekranlar, API istemcisi | `frontend/` |
| **C — Engine + entegrasyon** | WASTE Engine, katsayılar, seed, test, tartı (P1), sunum ve demo | `backend/src/engine/`, `config/`, `backend/prisma/seed.ts`, `device/`, `docs/SUNUM.md` |

Kodu yazandan farklı biri gözden geçirir: A'yı C, B'yi A, C'yi B.

## 14. Karar kaydı

| # | Karar | Durum |
|---|---|---|
| K-01 | Tek repo; ekip raporundaki yığın (Express/TS, React/Vite/Tailwind, Prisma) | Ekip raporuyla uyumlu |
| K-02 | Ana iklim metriği önlenen CO₂e; yöntem biyogaz (kuru AD + olgunlaştırma), faktör 0,60 kg CO₂e/kg (EPA WARM v16) | Önceki kompost (0,72) kararının yerine geçer |
| K-03 | V1'de ağırlık görevli tartımıyla (MANUAL) girilir. ESP32 tartı P1; 12. saatte çalışmıyorsa bırakılır | Ekip raporu ile uyumlu |
| K-04 | PostgreSQL yerine SQLite (Prisma) | Raporla fark; gerekçe kurulum riski |
| K-05 | Yeni özellik 17. saatte kapanır, kod dondurma 20. saat (raporda 21) | V0–V4 düzeni; son 7 saat stabilizasyon ve prova |
| K-08 | Tek repo yerine üç repo: `waste-backend`, `waste-frontend`, `waste-management` (K-01'in repo kısmının yerine geçer) | ADR-0008; ADR-0011 ile kaldırıldı |
| K-07 | WASTE yazılım ve kayıt platformudur; taşıma ve işleme lisanslı belediye/tesislerde kalır. CO₂e karbon kredisi olarak sunulmaz (7552 sayılı İklim Kanunu) | `docs/UYGULANABILIRLIK.md` |
| K-06 | V0 altyapısı (repo, iskelet, engine, CI) yarışma öncesi hazırlandı | Yarışma kuralı ön hazırlığa izin vermiyorsa bu karar geri alınır (bkz. §15) |
| K-09 | Toplama önceliği (P1, T-71): skor engine'de, yalnız PENDING beyan ağırlığından (tür bazında DB toplamı); operasyonel sıralama, toplamlara ve iklim hesabına girmez. Seviye tabanı: dolu kap HIGH, `wait_cap_hours` aşımı en az MEDIUM. Hesaplanamayan nokta listeden düşmez, UNKNOWN işaretlenir. Uç `GET /operator/collection-priority`, sözleşme 0.1.0 | Kabul edildi 2026-12-20 (ADR-0009) |
| K-10 | V5 (yarışma sonrası): şeffaf puan defteri — kişisel veri zincir dışında, defterde yalnız anahtarlı taahhüt + hash zinciri + günlük Merkle kökü + kullanıcı makbuzu; silme = kripto-parçalama. Kurum hesapları, nakde dönmeyen kapalı devre ödül, PostgreSQL. Sözleşme 0.2.0 | Önerildi 2026-12-20 (ADR-0010) |

## 15. Riskler

| Risk | Önlem |
|---|---|
| Teslim zinciri 7. saatte bitmez | P1'in tamamı iptal; engine C tarafından paralel ve hazır |
| Yarışma kuralı önceden yazılmış koda izin vermiyor | S0'dan önce jüriye/kurallara bakılır; yasaksa repo sadece belgelerle başlatılır, kod S0'da yeniden yazılır |
| Çift puan | Koşullu güncelleme + unique key + test |
| Bilimsel yanlış iddia | "Tahmini potansiyel" etiketi, kaynak ve sürüm her ekranda |
| Donanım zaman yer | K-03 kesme noktası |
| Wi-Fi yok | Her şey yerelde; telefon hotspot'u; yedek ekran kaydı |
| Yorgunluk | Dönüşümlü uyku (TASKS.md) |

## 16. Hackathon sonrası büyüme

Yapı, 24 saatten sonra yeniden yazılmadan büyüyecek şekilde kuruldu:

| İhtiyaç | Yol | Değişen yer |
|---|---|---|
| Gerçek pilot, çok kullanıcı | SQLite → PostgreSQL | `schema.prisma` içinde `provider` ve `DATABASE_URL` |
| Mobil uygulama | Aynı `/api/v1` sözleşmesini kullanan yeni istemci (`mobile/` workspace) | Backend değişmez |
| Gerçek tartı ve sensörler | `device/` ayrı repoya (`waste-firmware`) taşınır | `scale` modülü ve sözleşme |
| Yerel emisyon faktörü, türe göre faktör | `coefficients.json` yeni sürüm | Engine değişmez; eski kayıtlar kendi `coefficientVersion` değerini korur |
| Tesis entegrasyonu, ödül kataloğu | Yeni modül (`modules/<ad>`) | Mevcut modüllere dokunulmaz |
| Ekip büyür | Klasör sahipliği → GitHub CODEOWNERS; zorunlu PR kontrolü | `.github/` |

Kural: yeni karar önce §14'e yazılır, sonra koda girer.
