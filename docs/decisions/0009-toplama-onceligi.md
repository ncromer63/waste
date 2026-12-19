# ADR-0009: Toplama önceliği skoru ve ucu (T-71, P1)

- **Durum:** Kabul edildi (2026-12-20, A, B, C; kullanıcı bildirdi)
- **Tarih:** 2026-12-19 (revizyon 2: iki bağımsız incelemenin bulguları işlendi, bkz. "İnceleme notları")
- **Karar verenler:** A, B, C (onay bekliyor)
- **Karşılığı:** `MIMARI.md` §14 K-09 · §4 P1 "Toplama önceliği skoru" · §9.4

## Bağlam
`MIMARI.md` §9.4 yalnız formülü verir: `S = 0,45F + 0,35T + 0,20E` (0–100), 75+ yüksek, 45+ orta. Bileşenlerin nasıl hesaplanacağı, hangi veriden geleceği, hesabın nerede yapılacağı ve hangi uçtan döneceği belirsiz. Sözleşme v0.0.0'da dondu; yeni uç üç kişinin onayını ister.

Mevcut durum (kodda doğrulandı):
- `config/coefficients.json` → `collection_priority: { w_fill 0.45, w_wait 0.35, w_energy 0.20, high 75, medium 45 }`.
- `backend/src/config/coefficients.ts` Zod şemasında `collection_priority` yok. Zod 3.25.76 `z.object` bilinmeyen anahtarı atar (denendi). Bu anahtar bugün yüklenen katsayılarda **görünmez**. `engine/types.ts` → `Coefficients` tipinde de yok.
- `EngineError` `middleware/error.ts` içinde **422**'ye eşlenir (kodda okundu). Bir noktadaki hata, yakalanmazsa tüm listeyi 422 ile düşürür.
- Teslim girişinde ağırlık sınırı `0,001–50 kg` (`waste/schemas.ts` `weightKgSchema`). Ağırlık DB'de tamsayı gram (`declaredWeightG Int`). `capacityKg` `Float NOT NULL`, DB'de > 0 kısıtı yok.
- Doluluk sensörü yok (§4 yetişmeyecek). Veride "nokta boşaltıldı" olayı yok. VERIFIED teslimler sonsuza kadar birikir.
- Gerilim: AGENTS.md "Sadece VERIFIED teslimler puana, toplamlara ve iklim hesabına girer." Öncelik ise doğrulanmamış (PENDING) yükü ölçmek zorunda.

## Seçenekler

### 1. Skor bileşenleri
| Seçenek | Artı | Eksi |
|---|---|---|
| a. Üç bileşen, her biri 0–100'e normalize, tavanlar config'de **(önerilen)** | §9.4 ile birebir; katsayı sürümlenir | İki yeni katsayı gerekir |
| b. Yalnız doluluk | Basit | Organik atığın bekleme süresi kaybolur; §9.4'ten sapar |
| c. VERIFIED ağırlığından doluluk | Doğrulanmış veri | Boşaltma olayı yok; doluluk zamanla hep 100 olur |

### 2. Hesabın yeri
| Seçenek | Değerlendirme |
|---|---|
| a. Saf fonksiyon `backend/src/engine/` + A'nın servisi girdileri toplar **(önerilen)** | AGENTS.md: enerji hesabı yalnız engine'de. Birim testli, saat dışarıdan verilir |
| b. Repository'de SQL ile | Enerji hesabı engine dışına çıkar; kural ihlali |
| c. Frontend'de | Yasak (AGENTS.md) |

### 3. Uç ve yetki
| Seçenek | Değerlendirme |
|---|---|
| a. Tek uç `GET /operator/collection-priority`; OPERATOR yalnız kendi noktaları, ADMIN tüm aktif noktalar **(önerilen)** | `/operator/deposits` ile aynı kapsam deseni (`operatorIdFor`); tek route, tek test seti |
| b. `GET /admin/collection-priority` + operatör varyantı | İki uç, aynı mantık; tekrar |
| c. `GET /collection-points` yanıtına alan eklemek | CITIZEN de görür; tahmini operasyon verisi kataloğa karışır |

### 4. Uzun bekleme ve dolu kap (formülün kör noktası)
Ölçüm (örnek katsayılar, seed kapasiteleri 80/200 kg, yük 3–200 kg, bekleme 0–72 sa; Node ile koşuldu): yeni yükte F ve E tavanda olsa da skor en fazla **65** (MEDIUM). Kap dolu ama taze ise HIGH olamaz. 200 kg noktada 3 kg, 48 saat bekleyen yük **36** (LOW) kalır; kokuşma riski görünmez.

| Seçenek | Değerlendirme |
|---|---|
| a. Formül aynen, yalnız eşikler | Basit; dolu-taze kap ve küçük-eski yük sorunu çözülmez |
| b. Eşikleri düşürmek (ör. 60/30) | §9.4'ten sapar; küçük taze yükler de MEDIUM olur, sıralama ayrışmaz |
| c. Skor formülü aynen + iki **seviye tabanı** kuralı, nedeni yanıtta **(önerilen)** | §9.4 skoru korunur; fiziksel zorunluluklar (dolu kap, hijyen) seviyeye yansır; neden açıkça görünür |

## Karar
Seçenek 1a, 2a, 3a, 4c.

### Skor tanımı
Girdi: bir aktif noktanın `capacityKg` değeri, o noktadaki **PENDING** teslimlerin **tür bazında toplulaştırılmış** hâli (tür kodu, tamsayı gram toplamı, en eski `createdAt`) ve `now`.

```
clamp(x)   = min(100, max(0, x))
pendingKg  = (Σ_tür declaredWeightG) / 1000          (tamsayılar toplanır, tek bölme; float kayması yok)
F (fill)   = clamp(100 × pendingKg / capacityKg)
T (wait)   = clamp(100 × (now − en eski createdAt) [saat] / wait_cap_hours)      (negatif fark 0 olur)
E (energy) = clamp(100 × Σ_tür E_t / energy_cap_kwh)
             E_t = calculateEnergyKwh(calculateMethaneM3(g_t / 1000, ts, vs, bmp), H)   (mevcut engine fonksiyonları)
S_ham      = w_fill × F + w_wait × T + w_energy × E
score      = Math.round(S_ham)                        (tamsayı 0–100)
scoreLevel = score ≥ high → HIGH · score ≥ medium → MEDIUM · aksi LOW   (yuvarlanmış skordan)
level      = max(scoreLevel, taban)
             taban: F = 100 → HIGH (FULL) · aksi T = 100 → MEDIUM (WAIT_CAP)
levelReason = taban seviyeyi yükselttiyse FULL / WAIT_CAP, aksi SCORE
```
- Bileşenler yanıtta 1 ondalığa yuvarlanır. Skor yuvarlanmamış bileşenlerden hesaplanır.
- `score` her zaman §9.4 formülüdür; taban kuralı skoru değiştirmez, yalnız seviyeyi yükseltir. Arayüz nedeni metinle gösterir ("Kap dolu", "48 saati aşan bekleme").
- PENDING teslimi olmayan nokta: tüm bileşenler 0, `score` 0, `level` LOW, `levelReason` SCORE, `oldestPendingAt` null.

### Yeni katsayılar (C, `config/coefficients.json`, sürüm `2026-12-19.2`)
```json
"collection_priority": { "w_fill": 0.45, "w_wait": 0.35, "w_energy": 0.20, "high": 75, "medium": 45,
                         "wait_cap_hours": 48, "energy_cap_kwh": 100 }
```
- `wait_cap_hours: 48`: Organik atık oda sıcaklığında 1–2 günde koku ve sızıntı üretir; 48 saat iki günlük toplama döngüsünü temsil eder. **Varsayım; kaynakla doğrulanmadı.** Pilotta ayarlanır. WAIT_CAP tabanı da bu değere bağlıdır.
- `energy_cap_kwh: 100`: Örnek katsayılarla 1 kg ≈ 0,84745 kWh (0,25 × 0,85 × 0,40 × 9,97; hesaplandı). 100 kWh ≈ 118 kg beyan. Bu değer seed noktalarının kapasite aralığında (80 ve 200 kg). F göreli yükü, E mutlak yükü ölçer: büyük noktadaki çok yük öne geçer. **Varsayım.** Bugün üç türün TS/VS/BMP değerleri aynı olduğundan E kg ile orantılıdır; tür katsayıları ayrışınca fark artar.
- Doğrulama (Zod, zorunlu alanlar, `.optional()` yok): ağırlıklar ≥ 0 ve toplamı 1 (tolerans 1e-9; `0.45+0.35+0.20 === 1` denendi, true). `0 < medium < high ≤ 100`. Tavanlar > 0. Eksikse uygulama başlamaz (mevcut kural).
- Katsayı sürümü artar. Testler sürümü `coefficients.version` üzerinden okur, sabit yazılmış sürüm yok (grep ile kontrol edildi).

### VERIFIED kuralı ile ilişki (açık sınır)
Öncelik **operasyonel bir sıralamadır**. İklim toplamı, puan ya da sonuç metriği değildir.
- Yalnız PENDING **beyan** ağırlığı kullanır. Yanıtta `basis: DECLARED_PENDING` sabittir.
- `pendingDeclaredKg` ve skor hiçbir toplama (`/admin/dashboard`, `/me/summary`), puana, CO₂e'ye ya da kWh gösterimine girmez. Enerji bileşeni yalnız normalize bir sayıdır; kWh olarak dönmez ve gösterilmez.
- Arayüz metni: "Tahmini öncelik (beyan edilen, doğrulanmamış ağırlık)". Seviye renkle **ve** metinle gösterilir. Bekleyen teslimlerden biri `isDemo` ise `includesDemoData: true` ve "DEMO" etiketi.
- Emsal: `AdminDashboard.pendingCount` zaten PENDING sayar; sayım toplama değildir. Bu ADR aynı sınırı ağırlık için yazılı kılar.

### Engine imzası (C)
`backend/src/engine/priority.engine.ts`, `index.ts` üzerinden dışa açılır:
```ts
export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type PriorityLevelReason = 'SCORE' | 'FULL' | 'WAIT_CAP';
export interface PendingTypeLoad { wasteTypeCode: string; declaredWeightG: number; oldestCreatedAt: Date }
export interface PriorityResult {
  score: number; level: PriorityLevel; levelReason: PriorityLevelReason;
  components: { fill: number; wait: number; energy: number };
  coefficientVersion: string;
}
export function calculateCollectionPriority(
  coefficients: Coefficients, capacityKg: number, loads: PendingTypeLoad[], now: Date,
): PriorityResult;
/** Yuvarlama ve taban kuralı tek yerde; E-09 bunu doğrudan sınar. */
export function priorityLevel(
  rawScore: number, fill: number, wait: number, t: { high: number; medium: number },
): { score: number; level: PriorityLevel; levelReason: PriorityLevelReason };
```
Girdi doğrulaması (sessiz varsayılan yok, E-05 ilkesi), hatalar `EngineError`:
- `capacityKg` sonlu değil veya ≤ 0 → `INVALID_CAPACITY`.
- `declaredWeightG` güvenli tamsayı değil veya ≤ 0 → `INVALID_WEIGHT`. Teslim başına 50 kg sınırı engine'in değil girişin sorumluluğudur (`weightKgSchema`, mevcut); engine toplam aldığı için tek teslimi göremez.
- `now` veya `oldestCreatedAt` geçersiz `Date` (`Number.isFinite(d.getTime())` değil) → `INVALID_DATE`.
- Bilinmeyen tür → `UNKNOWN_WASTE_TYPE`.
- `collection_priority` eksik, bir alanı sonlu değil ya da tavan ≤ 0 → `MISSING_COEFFICIENT` (mevcut kod; "eksik veya geçersiz").

### Uç (A)
`GET /api/v1/operator/collection-priority`
- OPERATOR: `operatorId = user.id` olan aktif noktalar. ADMIN: tüm aktif noktalar. CITIZEN 403, oturumsuz 401. Noktası olmayan görevli 200 ve boş dizi.
- Sıra: `score` azalan (null sonda) → `oldestPendingAt` artan (null sonda) → `name` artan.
- Katman: route → middleware (rol) → controller → service → repository.
- Repository (tek `$transaction`, admin panosuyla aynı desen; bellekte satır satır toplama yok): kapsamdaki aktif noktalar; `deposit.groupBy({ by: ['pointId','wasteTypeId'], where: PENDING ve pointId ∈ kapsam, _sum: declaredWeightG, _min: createdAt, _count })`; demo için `deposit.groupBy({ by: ['pointId'], where: PENDING ve isDemo, _count })`; tür id → kod eşlemesi.
- Service: `new Date()` verir; nokta başına `pendingCount` (Σ count), `pendingDeclaredKg` (`gToKg(Σ gram)`), `oldestPendingAt` (min) değerlerini toplulaştırmadan alır; engine'i çağırır.
- **Hata yalıtımı:** service engine çağrısını nokta başına `try` içinde yapar. `EngineError` o noktayı işaretler: `level: UNKNOWN`, `score`/`components`/`levelReason` null, `error: { code, message }`; diğer noktalar normal hesaplanır; `console.error` ile `pointId` ve `code` loglanır (kişisel veri yok). Atlamak yerine işaretlemenin nedeni: atlanan nokta görevliye hiç görünmez ve hata sessizce yutulur (AGENTS.md "sessiz hata yutma yok"). `EngineError` dışı hata (DB) yakalanmaz → 500 `INTERNAL_ERROR` (mevcut middleware). Bu uç 422 dönmez.
- Yan etkisi yok. AuditLog yazılmaz (okuma).

### Önerilen sözleşme eki (0.0.0 → 0.1.0, ekleme, kırıcı değil)
Bu blok onaydan sonra A tarafından `contracts/openapi.yaml`'a eklenir (`sozlesme-degisikligi`; backend `contract-v0.1.0` etiketi, frontend kopyası aynı sürüm). Onaydan önce dosyaya dokunulmaz.
```yaml
paths:
  /operator/collection-priority:
    get:
      summary: "P1 - Toplama onceligi. Tahmini; yalniz PENDING beyan agirligi. Toplamlara ve iklim hesabina girmez. OPERATOR kendi noktalari, ADMIN tum aktif noktalar. Hesaplanamayan nokta listeden dusmez, level UNKNOWN ve error ile doner."
      responses:
        "200": { description: "score azalan (null sonda), oldestPendingAt artan (null sonda), name artan", content: { application/json: { schema: { type: array, items: { $ref: "#/components/schemas/CollectionPriority" } } } } }
        "401": { $ref: "#/components/responses/Error" }
        "403": { $ref: "#/components/responses/Error" }
        "500": { $ref: "#/components/responses/Error" }
components:
  schemas:
    PriorityLevel: { type: string, enum: [HIGH, MEDIUM, LOW, UNKNOWN] }
    PriorityLevelReason: { type: string, enum: [SCORE, FULL, WAIT_CAP] }
    CollectionPriority:
      type: object
      required: [pointId, name, score, level, levelReason, pendingCount, pendingDeclaredKg, oldestPendingAt, components, includesDemoData, coefficientVersion, basis, error]
      properties:
        pointId: { type: string }
        name: { type: string }
        score: { type: [integer, "null"], minimum: 0, maximum: 100, description: "S.9.4 formulu. level UNKNOWN ise null." }
        level: { $ref: "#/components/schemas/PriorityLevel" }
        levelReason: { oneOf: [{ $ref: "#/components/schemas/PriorityLevelReason" }, { type: "null" }], description: "FULL/WAIT_CAP: taban kurali seviyeyi skorun ustune cikardi. UNKNOWN ise null." }
        pendingCount: { type: integer, minimum: 0 }
        pendingDeclaredKg: { type: number, minimum: 0, description: "Beyan edilen, dogrulanmamis agirlik. Toplam veya sonuc degildir." }
        oldestPendingAt: { type: [string, "null"], format: date-time }
        components:
          type: [object, "null"]
          required: [fill, wait, energy]
          description: "Her biri 0-100, 1 ondalik. energy normalize bir sayidir, kWh degildir. UNKNOWN ise null."
          properties:
            fill: { type: number, minimum: 0, maximum: 100 }
            wait: { type: number, minimum: 0, maximum: 100 }
            energy: { type: number, minimum: 0, maximum: 100 }
        includesDemoData: { type: boolean }
        coefficientVersion: { type: string }
        basis: { type: string, const: DECLARED_PENDING }
        error:
          type: [object, "null"]
          required: [code, message]
          description: "Yalniz level UNKNOWN iken dolu (INVALID_CAPACITY, UNKNOWN_WASTE_TYPE, INVALID_WEIGHT, INVALID_DATE, MISSING_COEFFICIENT)."
          properties: { code: { type: string }, message: { type: string } }
```

### İş bölüşümü ve birleştirme sırası
| Adım | Kişi | İş | Dosyalar |
|---|---|---|---|
| PR-1 | C açar, A onaylar | Katsayı entegrasyonu, **tek commit**: JSON eki + `Coefficients.collection_priority` (zorunlu) + Zod şeması (zorunlu, refine) + K-01/K-02 | `config/coefficients.json`, `backend/src/engine/types.ts`, `backend/src/config/coefficients.ts`, `backend/tests/` |
| PR-2 | C | Engine fonksiyonu, E-06…E-11 | `backend/src/engine/priority.engine.ts`, `engine/index.ts`, `backend/tests/engine.test.ts` |
| PR-3 | A | Sözleşme 0.1.0, repository, service, route, A-10…A-14 | `contracts/openapi.yaml`, `backend/src/modules/priority/` (veya `modules/waste/`), `backend/tests/` |
| PR-4 | B | Görevli ve yönetici panelinde seviye rozeti, neden metni, sıralı liste, UNKNOWN satırı | `waste-frontend` |

- PR-1 neden tek commit: tip zorunlu ama Zod alanı yoksa `loadCoefficients()` derlenmez (TS2741; tsc 5 `--strict` ile kısa denemede görüldü). Zod zorunlu ama JSON eksikse uygulama başlamaz. Üçü ayrı girerse ara durum kırık olur. `coefficients.ts` A'nın klasöründe olduğu için PR-1 A onayı olmadan birleşmez.
- Sıra: ADR kabul → PR-1 → (PR-2 ‖ PR-3 sözleşme ve repository) → PR-3 service PR-2'den sonra → sözleşme etiketlenince PR-4.

### Test kabul ölçütleri (`docs/TASKS.md` test listesine eklenir)
Ortak katsayılar: sürüm `2026-12-19.2`, türler `FRUIT_VEG` ve `COFFEE` (ikisi de 0,25 · 0,85 · 0,40), H 9,97.

| # | Vaka | Beklenen |
|---|---|---|
| K-01 | Gerçek `loadCoefficients()` (varsayılan yol) | `collection_priority`'nin 7 alanı JSON'daki değerlere eşit |
| K-02 | `collection_priority` olmayan geçici JSON; ağırlık toplamı 1 değil; `wait_cap_hours` 0 | Üçü de yüklemede hata |
| E-06 | Kapasite 100 kg; iki teslim 30 + 30 kg FRUIT_VEG → girdi `{FRUIT_VEG, 60000 g}`; en eski 12 saat önce | F 60 · T 25 · E 50,8 → S_ham 45,92 → **46, MEDIUM, SCORE** |
| E-07 | PENDING yok (`loads` boş) | score 0, LOW, SCORE, bileşenler 0 |
| E-08 | Kapasite 80 kg; FRUIT_VEG 50 kg (en eski 60 sa) + COFFEE 40 kg (en eski 10 sa) | F 100 · T 100 (en eski 60 sa) · E 76,3 → S_ham 95,25 → **95, HIGH, SCORE** |
| E-09 | `priorityLevel`, F ve T < 100 | S_ham 74,6 → 75 HIGH · 74,4 → 74 MEDIUM · 44,6 → 45 MEDIUM · 44,4 → 44 LOW |
| E-10 | Hatalı girdi (vaka → kod) | `capacityKg` 0 ve NaN → `INVALID_CAPACITY` · `declaredWeightG` −1, 0, NaN, 1,5 → `INVALID_WEIGHT` · geçersiz `now` ve `oldestCreatedAt` → `INVALID_DATE` · bilinmeyen tür → `UNKNOWN_WASTE_TYPE` · `collection_priority` eksik ve `energy_cap_kwh` 0 → `MISSING_COEFFICIENT` · `now` en eski kayıttan önce → hata yok, T = 0 |
| E-11 | Taban kuralları: kapasite 200 kg, 3 kg, 48 sa · kapasite 80 kg, 50 + 30 kg, 0 sa | 36 → **MEDIUM, WAIT_CAP** · F 100, E 67,8, S_ham 58,56 → 59 → **HIGH, FULL** |
| A-10 | CITIZEN ve oturumsuz istek | 403 · 401 |
| A-11 | OPERATOR iki nokta görür mü? (biri başkasının, biri pasif) | Yalnız kendi aktif noktası; ADMIN tüm aktif noktalar |
| A-12 | Noktada VERIFIED ve REJECTED teslim var | Skora girmez; uç çağrısı `/admin/dashboard` ve `/me/summary` sonuçlarını değiştirmez |
| A-13 | Yanıt sözleşmeye uyar | `basis` DECLARED_PENDING, `coefficientVersion` = `coefficients.version`, sıra kuralı, demo teslimde `includesDemoData` true, `pendingDeclaredKg` 0,1 + 0,2 kg teslimde tam 0,3 |
| A-14 | Bir noktanın `capacityKg` değeri 0 (test DB'ye doğrudan yazılır) | 200; o nokta `level` UNKNOWN, `error.code` INVALID_CAPACITY, `score` null, listenin sonunda; diğer nokta normal skorlu |

Hesaplar (Node ile koşuldu): E-06: E = 60 × 0,84745 = 50,847 → 50,8; S_ham = 27 + 8,75 + 10,169 = 45,919 → 46. E-08: F = min(100, 112,5); T = min(100, 125); E = 90 × 0,84745 = 76,27; S_ham = 45 + 35 + 15,254 = 95,254 → 95. E-11: 0,675 + 35 + 0,508 = 36,183 → 36; 45 + 0 + 13,559 = 58,559 → 59.

### Kapsam dışı (§4 ile uyumlu)
Rota optimizasyonu, harita ve konum, doluluk tahmin modeli, otomatik bildirim, doluluk sensörü, "nokta boşaltıldı" olayı ve şema değişikliği. Tartı okuması (`ScaleReading`) doluluk kaynağı olarak kullanılmaz: tek teslimi tartar, kap seviyesini ölçmez.

## Sonuçlar
- Olumlu: §9.4 uygulanabilir ve test edilebilir tanıma kavuşur. Hesap engine'de kalır, katsayılar sürümlü kalır. Sözleşme değişikliği yalnız eklemedir. Bozuk veri tek noktayı etkiler, listeyi düşürmez.
- Olumsuz: Skor beyana dayanır. Boşaltma olayı olmadığı için yalnız bekleyen yükü görür. Tavanlar varsayımdır. Taban kuralı yüzünden seviye skor bandından yüksek olabilir (neden alanı ile açıklanır).
- Riskler ve önlemler:

| Risk | Etki | Önlem |
|---|---|---|
| Beyan şişirme (vatandaş 50 kg beyan eder, çok kez) | Nokta yapay olarak HIGH olur (FULL tabanı bunu kolaylaştırır); toplama sırası kayar | Skor yalnız sıralamadır; puan, CO₂e, toplam etkilenmez. Teslim başına 50 kg sınırı (mevcut). Bileşenler 100'de kesilir. Görevli `pendingCount` ve `pendingDeclaredKg` değerlerini görür, reddedebilir. Kişi başı günlük üst sınır pilotta (`UYGULANABILIRLIK.md` §5) |
| Zaman (P1) | P0'dan zaman çalar | Tahmini süre: C ~1,5 sa (PR-1 + PR-2), A ~1,5 sa, B ~1 sa (tahmin, ölçülmedi). Kesinti kuralı: P0 sağlam değilse başlanmaz |
| S17 kuralı | S17'den sonra yeni özellik yok | T-71 ancak bu ADR **S17'den önce** kabul edilirse başlar. S17'ye kadar birleşmezse dal bırakılır, özellik sunumda "gelecek vizyonu" olur |
| Tavanların demoda etkisi | Canlı demoda teslimler dakikalık; T ≈ 0 | Beklenen davranış. Gösterim için C, seed'de eski tarihli PENDING demo teslimi ekleyebilir (`isDemo = true`, T-90) |

- Etkilenen dosyalar (bu ADR): `docs/decisions/0009-toplama-onceligi.md`, `docs/decisions/README.md`, `MIMARI.md` §14 (K-09). Kabulden sonra `MIMARI.md` §9.4 ve §10 tablosu güncellenir, sözleşme 0.1.0 olur.

## İnceleme notları (revizyon 2)
İki bağımsız inceleme (agy/Gemini, Codex adversarial) 10 bulgu verdi; 9'u işlendi, 1'i kısmen.
- 1 İşlendi: girdi doğrulaması ve `clamp` alt sınırı eklendi (Engine imzası).
- 2 Kısmen: "500 ile düşer" iddiası yanlış, `EngineError` mevcut middleware'de 422 olur; listeyi düşürme sorunu geçerli, nokta başına yalıtım eklendi.
- 3 İşlendi: repository `groupBy` toplulaştırması; engine tür bazında toplam alır.
- 4, 8 İşlendi (tek çözüm): PR-1 tek commit, K-01 gerçek yükleyiciyi sınar.
- 5 İşlendi: gram tamsayıları toplanıp tek bölme; A-13'te 0,1 + 0,2 kontrolü.
- 6 İşlendi: E-09 `priorityLevel` üzerinden yuvarlama sınırlarını sınar.
- 7 İşlendi: dağılım ölçüldü, Seçenek 4c (seviye tabanı) eklendi.
- 9 İşlendi: YAML'a UNKNOWN, `error`, 500 ve liste davranışı eklendi.
- 10 İşlendi: E-06 30 + 30 kg; teslim başına sınırın sahibi giriş şeması olarak yazıldı.
