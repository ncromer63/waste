# WASTE — Master Proje, Repo Mimarisi ve 24 Saatlik Geliştirme Planı

**Tarih:** 19 Aralık 2026  
**Ekip:** 3 geliştirici  
**Süre:** 24 saat  
**Yaklaşım:** Hacı projesindeki ayrık repo, sözleşme, görev kartı, ajan iş akışı ve kalite kapısı yaklaşımının küçük ekibe uyarlanması  
**Durum:** Uygulama talimatı / önerilen teknik tasarım. Henüz geliştirilmiş veya test edilmiş bir ürün raporu değildir.

---

## 0. Bu dosya nasıl kullanılacak?

Bu doküman WASTE'in başlangıç referansıdır. Bir kodlama ajanına veya ekip üyesine **dosyanın tamamı** verilerek üzerinde çalışılması sağlanabilir. Proje 3 ayrı repository üzerinden yürütülecek; her repo kendi sorumluluğunu taşıyacak. Sürüm geçişleri V1 → V2 → V3 → V4 olarak yapılacaktır.

24 saatte tüm olası özellikler değil, en önemli kullanıcı akışı uçtan uca çalıştırılacaktır. Her sürüm öncekinin üzerinde geliştirilir. Başka bir versiyon klasörüne bütün kodu kopyalama yapılmaz; geçmiş Git commit'lerinde, sürümler tag/release kayıtlarında tutulur.

**Değişmez kurallar:**

- WASTE bağımsız bir üründür; Hacı'nın kaynak kodu veya sırları kopyalanmaz. Yalnızca çalışma ve repo düzeni referans alınır.
- İlk hedef çalışan, test edilebilir ve gösterilebilir ürün; gösterişli ama çalışmayan bir ekran seti değil.
- Backend iş kurallarının ve veri doğruluğunun tek kaynağıdır.
- Frontend sözleşme dışında backend'e veya veritabanına bağlanmaz.
- Management reposu uygulama çalıştırmaz; ekip, karar, görev, test ve sürüm yönetimini tutar.
- Her hedef için test ve kabul ölçütü bulunur. İşlem yapılmadan veya test sonucu görülmeden "tamamlandı" denmez.
- Öncelik P0 işlerinde. P1 yalnız P0 sağlam ise, P2 yalnız V4 kapısı tehlikeye girmiyorsa.
- Gerçek hizmet, tesis iş birliği, donanım ölçümü, kullanıcı etkisi ve emisyon azaltımı doğrulanmadıkça bunlar gerçekmiş gibi gösterilmez.

## 1. Ürün tanımı

WASTE, organik atıkların oluşumunu azaltmayı ve oluşan atıkları çevresel/ekonomik değere dönüştürmeyi hedefleyen akıllı atık yönetim platformudur. Atık oluşturan birey ve kurumları, atık toplama noktalarını, yönetim ekiplerini ve uygun geri kazanım kanallarını tek bir iş akışında bir araya getirir.

### 1.1 Problem

- Organik atıkların ayrıştırılmadan ve değerlendirilmeden bertaraf edilmesi.
- Gıda israfı, kaynak kaybı, atık miktarının düzenli ölçülememesi.
- Organik atıkların depolama koşullarında ortaya çıkabilen metan emisyonları.
- İnsanların atık yönetimi süreçlerinden kopuk olması; ölçülebilir geri bildirim eksikliği.
- Toplanan atığın nerede/nasıl değerlendirildiğinin izlenememesi.

### 1.2 Amaç ve sonuç

1. Atık kaynağında azaltımı teşvik etmek.
2. Kaçınılmaz organik atıkları ayrı toplamak, miktar ve tür kayıtlarını oluşturmak.
3. Uygun atıkları doğrulanmış kompost/biyogaz kanalına yönlendirmek.
4. Gerçekleşen kayıtları ve senaryo bazlı iklim etkisini ayrı ayrı göstermek.
5. Kurumlara atık miktarı, eğilim, oluşum nedeni ve azaltım önerilerini sunmak.
6. Atık miktarını artırmaya değil azaltmaya ve doğru ayrıştırmaya teşvik etmek.

### 1.3 İlk hedef kullanıcılar

Başlangıç pilotu kampüs/yemekhane/kafeterya ölçeğinde önerilmiştir; ürün gelecekte evler, restoranlar, oteller ve belediyelere genişleyebilir.

| Kullanıcı | İhtiyaç | Ürün karşılığı |
|---|---|---|
| Birey / öğrenci | Nasıl katılırım, etkimi nasıl görürüm? | Atık kaydı, teslim durumu, iklim paneli, teşvik |
| İstasyon operatörü | Doğru türü/ağırlığı nasıl kaydederim? | Tartım onayı, parti takibi |
| Kurum yöneticisi | Ne kadar atık oluşuyor, nerede azaltabiliriz? | Ölçüm, rapor, istasyon/öğün eğilimleri |
| Geri kazanım tesisi operatörü | Uygun atık geldi mi? | Parti kabulü ve işlem kanıtı |
| Platform yöneticisi | Yetki, ayar ve veri güvenliği | Kurum, kullanıcı ve sistem yapılandırması |

V1–V4'te kurum ve tesis operatörü gerçek operasyonu temsil eden **demo rolleri** olabilir; gerçek kurum anlaşması gerektirmez. Demo verisi işaretlenir.

## 2. Hacı'dan alınan repo ve yönetim mantığı

19.12.2026 tarihinde bağlı GitHub hesabında Hacı'nın aşağıdaki ayrı depoları ve ilgili dosyaları incelendi:

| Hacı kaynağı | Alınan yaklaşım |
|---|---|
| [haci-backend](https://github.com/ncromer63/haci-backend) | Ana repo; mimari, güvenlik, API, görevler, denetim ve UAT tek teknik kaynakta |
| [haci-frontend](https://github.com/ncromer63/haci-frontend) | Bağımsız istemci; etiketli OpenAPI sözleşmesi ve SHA-256 kilidi; mock ile geliştirme |
| [haci-management](https://github.com/ncromer63/haci-management) | Proje yönetimi, öğrenilen dersler, karar ve dönem özetleri |
| [ADR-0021](https://github.com/ncromer63/haci-backend/blob/main/docs/decisions/0021-ayrik-repo-yapisi.md) | Ayrık repo; backend sözleşmesinin tek sahipliği; yeni istemci gerektiğinde ayrıştırılır |
| [AGENTS.md](https://github.com/ncromer63/haci-backend/blob/main/AGENTS.md) | Bağlayıcı kurallar, kanıt temelli görev tamamlama |
| [AGENT_WORKFLOW.md](https://github.com/ncromer63/haci-backend/blob/main/docs/AGENT_WORKFLOW.md) | Yazıcı ve denetçi ayrımı, görev kartı, kalite kapısı |
| [TEST_STRATEGY.md](https://github.com/ncromer63/haci-backend/blob/main/docs/TEST_STRATEGY.md) | Sentetik veri, sözleşme, olumlu/olumsuz senaryo |
| [TOOLING.md](https://github.com/ncromer63/haci-backend/blob/main/docs/TOOLING.md) | Araç ve sürüm doğrulama, bağımlılık kaydı |

Hacı'da ana backend aşamasının önceliği korunur. WASTE'in 24 saatlik süresi nedeniyle **ilk iki saat içinde sözleşme dondurulup frontend mock ile paralel başlatılır.** Bu bilinçli uyarlama, üç kişinin birbirini beklememesini sağlar.

## 3. Repository organizasyonu (3 ana repo)

GitHub'da yeni açılması önerilen özel depolar:

```text
WASTE/
├── waste-backend/       # REPO 1: iş kuralları + veri + API + teknik ana kaynak
├── waste-frontend/      # REPO 2: kullanıcı / operatör / kurum web arayüzü
└── waste-management/    # REPO 3: yönetim, ajan koordinasyonu, rapor ve teslim
```

Bunlar önerilen depo adlarıdır. Bu doküman GitHub'da bunları oluşturmamış, mevcut depoları değiştirmemiştir.

### 3.1 Repo 1: waste-backend

```text
waste-backend/
├── AGENTS.md
├── CLAUDE.md                       # AGENTS.md'yi referans alır; farklı karar içermez
├── README.md
├── .gitignore
├── .env.example                    # Gerçek sır yok
├── pyproject.toml
├── requirements.lock               # Seçilen ve doğrulanan araçla oluşturulur
├── .github/
│   ├── workflows/check.yml
│   ├── pull_request_template.md
│   └── CODEOWNERS
├── backend/
│   ├── src/waste/
│   │   ├── __init__.py
│   │   ├── main.py                 # App factory, router wiring
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── errors.py
│   │   │   ├── logging.py
│   │   │   ├── clock.py
│   │   │   └── db.py
│   │   ├── api/
│   │   │   ├── dependencies.py
│   │   │   └── v1/                 # Router'ların birleştirilmesi
│   │   ├── modules/
│   │   │   ├── identity/
│   │   │   ├── organizations/
│   │   │   ├── stations/
│   │   │   ├── waste/
│   │   │   ├── treatment/
│   │   │   ├── climate/
│   │   │   ├── rewards/
│   │   │   ├── analytics/
│   │   │   └── telemetry/
│   │   └── integrations/
│   │       ├── ports.py
│   │       ├── mock_device.py
│   │       └── device_http.py
│   ├── migrations/                 # Numaralı değişiklikler
│   └── tests/
│       ├── unit/
│       ├── integration/
│       ├── api/
│       ├── contract/
│       ├── security/
│       └── fixtures/
├── config/
│   ├── app.example.toml
│   ├── accepted_waste_types.json
│   └── emission_factors/
│       ├── warm-v16.json
│       └── README.md               # Kaynak, kapsam, birim, sınırlamalar
├── contracts/
│   ├── openapi.json                 # Asıl, backend'den üretilen sözleşme
│   ├── api-conventions.md
│   ├── domain-state-machine.md
│   ├── device-event.schema.json
│   └── examples/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PRODUCT.md
│   ├── API.md
│   ├── DATA_MODEL.md
│   ├── SECURITY.md
│   ├── CLIMATE_METHODOLOGY.md
│   ├── TOOLING.md
│   ├── TEST_STRATEGY.md
│   ├── DEVELOPMENT_PLAN.md
│   ├── AGENT_WORKFLOW.md
│   ├── TASKS.md
│   └── decisions/
├── tasks/                            # Teknik görev kartları
├── audit/
│   ├── requests/
│   ├── reports/
│   └── responses/
├── uat/                              # Kabul senaryosu ve sonuçlar
└── scripts/
    ├── setup.ps1
    ├── check.ps1
    ├── check.sh
    ├── generate-contract.py
    ├── seed-demo.py
    └── start-dev.ps1
```

**24 saat kuralı:** Bu ağacın bütün klasörlerini boş şablonlarla doldurmaya zaman harcanmaz. Sürüm kapsamında gerçekten gereken dosyalar oluşturulur. README, AGENTS, temel mimari, API sözleşmesi, testler ve çalışan modüller P0'dır. Örneğin fiziksel cihaz yoksa device_http ileri aşamaya kalabilir.

Bir iş modülünün iç yapısı:

```text
waste/
├── domain.py       # İş kuralları, enum'lar, domain tipleri
├── schemas.py      # HTTP isteği/yanıtı Pydantic modelleri
├── service.py      # Use case'ler, işlem sınırı
├── repository.py   # Kalıcılık portu
├── sqlite.py       # Kalıcılık uygulaması (uygun olduğunda)
└── router.py       # HTTP yönlendirme, doğrulama, yetki
```

Bağımlılık yönü: router -> service -> repository portu; domain dış teknolojilere bağımlı değildir. Core, başka modüllerin iş kurallarını barındırmaz. Bir modül diğerinin özel tablolarına gelişi güzel sorgu yazmaz; tanımlı servis/sorgu arayüzü kullanılır. Çok küçük modülde gereksiz dosya çoğaltma yok.

### 3.2 Repo 2: waste-frontend

```text
waste-frontend/
├── AGENTS.md
├── CLAUDE.md
├── README.md
├── DESIGN.md
├── .env.example
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── .github/workflows/check.yml
├── contracts/
│   ├── openapi.json                 # Backend'deki etiketli sürümün kopyası
│   └── CONTRACT.lock.json
├── src/
│   ├── app/
│   │   ├── router.tsx
│   │   └── providers.tsx
│   ├── api/
│   │   ├── client.ts
│   │   ├── schema.d.ts             # OpenAPI'den üretilir; elle düzenlenmez
│   │   └── errors.ts
│   ├── features/
│   │   ├── auth/
│   │   ├── waste/
│   │   ├── station/
│   │   ├── treatment/
│   │   ├── climate/
│   │   ├── rewards/
│   │   └── dashboard/
│   ├── components/
│   ├── layouts/
│   ├── hooks/
│   ├── styles/
│   ├── mocks/
│   └── main.tsx
├── public/
│   └── icons/
├── tests/
│   ├── unit/
│   └── e2e/
└── scripts/
    ├── check.ps1
    ├── check.sh
    └── verify-contract.mjs
```

Bir responsive web/PWA yaklaşımı: tek frontend, hem mobil kullanıcı hem masaüstü yönetim paneli. V1–V4 süresinde ayrı React Native/Flutter/Android reposu açılmaz. PWA'nın offline veri gönderme özellikleri ancak senkronizasyon ve çakışma davranışı test edilirse aktif edilir; kurulabilirlik de doğrulanmadan iddia edilmez.

Frontend yalnızca backend API üzerinden çalışır. İş kurallarını yeniden yazmaz; kullanıcıya hesap sonucu, kaynak ve uyarıları gösterir. Mock servisleri yalnız **mock modu** ve testlerde devreye alınır, gerçek API hatasını gizlemek için otomatik olarak sahte başarıya dönmez.

### 3.3 Repo 3: waste-management

```text
waste-management/
├── README.md
├── AGENTS.md
├── CLAUDE.md
├── mimari/
│   └── CALISMA_MIMARISI.md          # Teknik kaynak backend'e atıf
├── kararlar/
│   └── KARAR_DEFTERI.md
├── plan/
│   ├── 24_SAAT_PLAN.md
│   ├── SURUM_MATRISI.md
│   └── SORUMLULUKLAR.md
├── sprintler/
│   ├── V1.md
│   ├── V2.md
│   ├── V3.md
│   └── V4.md
├── ajanlar/
│   ├── ORKESTRATOR.md
│   ├── MIMARI.md
│   ├── BACKEND.md
│   ├── FRONTEND.md
│   ├── TEST_QA.md
│   ├── IOT.md
│   └── DENETCI.md
├── skills/
│   ├── contract-review/SKILL.md
│   ├── backend-check/SKILL.md
│   ├── frontend-check/SKILL.md
│   ├── climate-factor-review/SKILL.md
│   └── release-gate/SKILL.md
├── degerlendirme/
│   ├── RISK_REGISTER.md
│   ├── RELEASE_GATE.md
│   └── FINAL_REVIEW.md
├── dersler/
│   └── LESSONS_LEARNED.md
├── ozetler/
│   └── CHANGELOG.md
└── teslim/
    ├── DEMO_SCRIPT.md
    ├── UAT_EVIDENCE.md
    ├── RELEASE_MANIFEST.md
    └── KNOWN_LIMITATIONS.md
```

Management, çalışan uygulamanın kontrol paneli değildir. Ürünün kurum yönetim ekranı frontend içindeki rol tabanlı bir özelliktir. Management repo yalnız proje yürütme ve organizasyon katmanıdır. Teknik mimarinin tam kopyası burada oluşturulmaz; backend belgesine link verilir. Teknik ADR backend'dedir; management karar defteri o ADR'nin kararını/sonucunu referanslar.

### 3.4 İleride ayrılabilecek depolar

- `waste-firmware`: fiziksel istasyon protokolü, cihaz kalibrasyonu, test ve yayın döngüsü bağımsızlaştığında.
- `waste-mobile`: native özellik gerçekten gerektiğinde.
- `waste-infra`: dağıtım altyapısı tek küçük uygulama olmaktan çıktığında.

24 saat içinde bunlar zorunlu değildir. Donanım prototipi kullanılırsa, küçük firmware kodu geçici olarak backend'in `hardware/prototype/` dizininde, cihaz modelinin doğrulanmış pinleme/kurulum notuyla tutulabilir. Uzun vadede ayrı ADR ile bölünür.

## 4. Teknoloji seçimleri (önerilen karar; Sprint 0'da doğrula)

| Katman | Tercih | Neden |
|---|---|---|
| Backend | Python + FastAPI + Pydantic | Hacı'ya yakın, tip doğrulama ve OpenAPI üretimi |
| Veri | SQLite + numaralı SQL migrasyonları | 24 saat prototipinde az kurulum, kalıcı veri; tek backend instance |
| Frontend | React + TypeScript + Vite | Ayrık repo, Web/PWA, tip güvenliği |
| API | REST JSON, OpenAPI | İstemci sözleşmesi, test edilebilirlik |
| Grafik | Doğrulanan hafif React grafik kütüphanesi (Recharts aday) | Kurum raporları |
| Test | pytest, Ruff, type checker; Vitest, ESLint, Playwright | Sözleşme ve regresyon doğrulama |
| IoT | ESP32 / Deneyap aday; HTTP JSON adaptörü | Cihaz yoksa aynı sözleşmede simülasyon |
| CI | GitHub Actions; her repo kendi kalite kapısı | Tekrar edilebilir kontroller |
| Deploy | İlk olarak lokal/backend + frontend geliştirme sunucusu | İnternet ve cloud bağımlılığı düşük |
| Gerçek ürünleşme | PostgreSQL, TLS, yedekleme, gözlemlenebilirlik, erişim politikası | Pilot sonrası ayrı karar |

SQLite için foreign_keys ON, WAL uygun ortamda, busy_timeout ve yazma işlemlerinde atomik transaction; tek uygulama instance. Çok kullanıcılı gerçek operasyon/ölçek için PostgreSQL geçişi ölçüldükten sonra yapılır (V4 sonrasında). SQLite demo DB'si sürüm kontrolüne yazılmaz.

**Sürümler uydurulmaz.** Başlangıçta makinede Python/Node/Git/npm sürümleri okunur. Araçların lisansı, resmi paket kaynağı, uyumluluğu ve temel build/test doğrulaması yapılır. Lockfile commit edilir; "latest" kullanılarak kontrolsüz güncelleme yapılmaz. Donanım modeli ve sensör listesi eldeki malzemeden doğrulanır.

## 5. Sistem mimarisi

```mermaid
flowchart TD
  U[Birey / Öğrenci] --> FE[WASTE Frontend]
  OP[İstasyon / Kurum / Tesis operatörü] --> FE
  FE --> API[REST API + doğrulama + yetki]
  D[IoT cihazı veya simülatör] --> ING[Telemetry ingestion]
  ING --> API
  API --> W[Atık kayıt servisi]
  API --> T[Teslim ve işleme servisi]
  API --> C[İklim hesap motoru]
  API --> R[Teşvik servisi]
  API --> A[Analitik ve rapor]
  W --> DB[(SQLite)]
  T --> DB
  C --> DB
  R --> DB
  A --> DB
  C --> F[Versiyonlu emisyon faktörleri]
  M[Management repo: görev / karar / audit] -. geliştirme yönetimi .-> API
```

### 5.1 Başlıca çalışma akışı

1. Sistem kullanıcıyı/operatörü doğrular; kurum yetkisini sunucuda kontrol eder.
2. Atık kaynağı, türü, istasyon, ağırlık ve zaman alınır.
3. Ağırlığın veri kaynağı (MANUAL, SCALE, SIMULATED) ve doğrulama durumu kaydedilir.
4. Kayıt oluşturulur; uygun olmayan atık ayrıştırma uyarısı alır.
5. Yetkili operatör tartım ve kabulü doğrular.
6. Kurallar ve tesis kabul kriterlerine göre alternatif işlem önerilir.
7. Teslim ve işlem teyidi farklı statülerdir. Sadece teslim edilmesi işlem yapıldığı anlamına gelmez.
8. Climate engine temel/alternatif senaryoları hesaplar; yöntem ve faktör sürümü kaydedilir.
9. Puan ve raporlar doğrulanmış olaylara dayanır; tekrar sayım engellenir.
10. Kullanıcı ve kurum arayüzleri API'den aynı sonuçları okur.

### 5.2 İşlevsel modüller

| Modül | Sorumluluk | Öncelik |
|---|---|---|
| identity | Oturum, rol kontrolü, demo kimlikleri | P0 |
| organizations | Kurum kapsamı, yetki sınırı | P0 |
| stations | İstasyon kimliği, konum etiketi, durum | P0 |
| waste | Atık kaydı, tür/ağırlık/kaynak, tartım doğrulama | P0 |
| treatment | Toplama, parti teslimi, kabul/işlem teyidi | P0 |
| climate | Faktör kayıtları, senaryo, sonuç ve metodoloji | P0 |
| analytics | Öğün başına atık, eğilim, özet, filtre | P0 |
| rewards | İklim puanı, tekrar puanı önleme, azaltım teşviki | P1 |
| telemetry | Cihaz/simülatör olayları, son okuma, hata uyarısı | P1 |
| integrations | Provider/adaptör sınırları, mock ve HTTP | P1 |
| intelligence | Gelecekte veri destekli tahmin/analiz | P2 / sonrasında |

V1–V4 için runtime'da çok ajanlı LLM, vektör veritabanı, mesaj kuyrukları, mikroservisler kullanılmaz. Geliştirme ajanları ile ürünün çalışan mimarisi farklı kavramlardır. Öneri motoru önce şeffaf kurallar ile çalışır; yapay zekâ daha sonra gerçek veri ve ölçülen faydayla eklenebilir.

## 6. Domain kuralları ve durum makinesi

Atık durumları:

```text
RECORDED -> VERIFIED -> ROUTED -> HANDED_OVER -> TREATED
    |             |         |             |
    +-------------+---------+-------------+--> REJECTED (gerekçe zorunlu)
```

- `RECORDED`: kayıt mevcut; kullanıcının beyanı gerçek saha ölçümü olmayabilir.
- `VERIFIED`: yetkili tartım kaynağı veya operatör onayı var.
- `ROUTED`: uygun değerlendirme yöntemi seçildi; işlem gerçekleşmiş sayılmaz.
- `HANDED_OVER`: atık kabul noktasına teslim edildi.
- `TREATED`: işlem teyidi/evidence kaydedildi; negatif çevresel etkiler de raporlanabilir.
- `REJECTED`: yabancı madde, uygun olmayan atık vb. nedeniyle süreç durdu; neden kaydedilir.

Düzeltme: geçmişi sessizce değiştirme yerine yetkili düzeltme/kayıt iptali, audit event ve gerekiyorsa telafi puanı. V1 için minimal audit; V4 için geçersiz geçişleri ve idempotency'yi test et.

Atık türleri: MIXED_FOOD, FRUIT_VEGETABLE, BREAD, OTHER_ORGANIC, CONTAMINATED. Gerekli faktör bulunmayan tür için sonuç "hesaplanamadı" gösterilir; rastgele varsayılan faktör uydurulmaz.

**Gıda güvenliği:** Yenilebilir fazla gıda yeniden insan tüketimine önerilmeden önce yetkili insan kontrolü gerekir. Kullanılmış tabak atığına insan tüketimi seçeneği verilmez. Pilot prototip, gerçek gıda dağıtımına veya tesis kabulüne otomatik izin vermez.

## 7. Veri modeli

V1–V4 için az sayıda çekirdek tablo ile başlanır; kullanılmayan tablolar oluşturulmaz.

| Tablo | Temel alanlar | Kural |
|---|---|---|
| organizations | id, name, status, demo_mode | Kurum sınırı |
| users | id, org_id, display_name, role, active | Yetki sunucuda doğrulanır |
| sessions | token_hash, user_id, expires_at, revoked_at | Ham token DB/log'da bulunmaz |
| stations | id, org_id, name, location_label, capacity_g, active | Yetkili kurum |
| waste_records | id, org_id, station_id, user_id, type, weight_g, source, is_demo, status, occurred_at, idempotency_key | Tamsayı gram, pozitif, benzersiz tekrar anahtarı |
| waste_events | id, record_id, previous_status, new_status, actor_id, created_at, reason, evidence_ref | İzlenebilir geçişler |
| treatment_batches | id, org_id, method, status, facility_label, accepted_weight_g, evidence_ref | Tesis varsayımları ve doğrulama |
| batch_items | batch_id, waste_id, allocated_weight_g | Aynı ağırlık iki defa işlenemez |
| emission_factors | id, material, pathway, value, unit, source_url, dataset_version, geography | Silerek geçmiş hesapları bozma |
| climate_results | id, waste_id/batch_item_id, baseline_factor_id, alternative_factor_id, quantity_g, net_avoided_kg_co2e, status, calculated_at | PENDING_ESTIMATE veya VERIFIED_TREATMENT_ESTIMATE |
| reward_ledger | id, user_id, source_event_id, policy_version, delta_points, reason, created_at | Uygun event için benzersiz ödül; telafi hareketi |
| telemetry_events | id, station_id, event_id, metric, value, unit, occurred_at, received_at, is_demo | Device+event_id unique |
| meal_metrics | org_id, station_id, period, meals_served, waste_g, data_source | Öğün sayısı yoksa oran N/A |
| audit_events | id, org_id, actor_ref, action, entity_ref, created_at, status | Gerekli minimum alanlar |

UUID veya güvenli benzersiz kimlik; zaman UTC ISO-8601, gösterim yerel saat. Miktarlar gram ile saklanır, arayüzde kg'a çevrilir. Emisyon ve puan hesabında kontrollü decimal/yuvarlama; negatif tahmini net fayda sıfıra zorlanmaz. Sorgularda org_id filtreleri zorunlu; frontend'den gelen org_id yetkinin kanıtı değildir.

Kritik indeksler: org_id+occurred_at; station_id+occurred_at; device_id/event_id (telemetry eşleşmesinde); org_id+idempotency_key; reward source_event_id+policy_version. Veri ilişkilerinde foreign key ve transaction kullan.

## 8. API sözleşmesi

Base path: `/api/v1`. `GET /health` anonim, minimal durum; diğer uçlar rol/kurum kapsamı ile korunur.

| Endpoint | Yetki | Fonksiyon | Sürüm |
|---|---|---|---|
| GET /health | Herkes | Sağlık, hassas sistem ayrıntısı yok | V1 |
| POST /api/v1/auth/login | Anonim | Demo veya doğrulanmış giriş | V1 |
| GET /api/v1/auth/me | Oturumlu | Kullanıcı ve rol | V1 |
| POST /api/v1/auth/logout | Oturumlu | Oturumu iptal et | V1 |
| GET /api/v1/stations | Oturumlu | Yetkili istasyonlar | V1 |
| POST /api/v1/waste-records | Kullanıcı/operatör | Atık kaydı | V1 |
| GET /api/v1/waste-records | Oturumlu | Kendi/kurum kapsamındaki kayıtlar | V1 |
| GET /api/v1/waste-records/{id} | Yetkili | Tek kayıt | V1 |
| POST /api/v1/waste-records/{id}/verify | Operatör | Tartım/kabul doğrulaması | V1 |
| POST /api/v1/waste-records/{id}/route | Operatör | İşlem yolu ve hedef | V2 |
| POST /api/v1/waste-records/{id}/handover | Operatör | Teslim onayı | V2 |
| POST /api/v1/waste-records/{id}/treat | Tesis operatörü | İşlem teyidi | V2 |
| POST /api/v1/waste-records/{id}/reject | Yetkili operatör | Gerekçeli red | V2 |
| POST /api/v1/climate/preview | Oturumlu | Alternatif senaryo, faktör/fayda tahmini | V2 |
| GET /api/v1/climate/results | Oturumlu | Yetkili hesap sonuçları | V2 |
| GET /api/v1/dashboard/summary | Kurum yöneticisi | Atık, durum ve iklim özeti | V2 |
| GET /api/v1/dashboard/trends | Kurum yöneticisi | Zaman/öğün başına eğilim | V3 |
| GET /api/v1/rewards/me | Kullanıcı | Puanlar ve nedenleri | V3 |
| POST /api/v1/device/events | Cihaz kimliği | Telemetri alımı | V3 |
| GET /api/v1/stations/{id}/telemetry | Kurum operatörü | Son ölçüm ve cihaz durumu | V3 |
| GET /api/v1/reports/summary | Kurum yöneticisi | Açık birimli rapor | V4 |

**Örnek talep:**

```http
POST /api/v1/waste-records
Authorization: Bearer <runtime-access-token>
Idempotency-Key: 643cd520-7879-4a85-96e7-5fead4335d4f
Content-Type: application/json
```

```json
{
  "station_id": "station-demo-01",
  "waste_type": "MIXED_FOOD",
  "weight_g": 1250,
  "source": "MANUAL"
}
```

**Örnek yanıt (201):**

```json
{
  "id": "record-demo-001",
  "status": "RECORDED",
  "weight_g": 1250,
  "source": "MANUAL",
  "is_demo": true,
  "occurred_at": "2026-12-19T12:00:00Z"
}
```

Gerçek kimlikler server tarafından üretilir; demo ID'leri yalnız örnektir. İstemcinin `is_demo`, `status`, rol, hesaplanmış iklim etkisi ve ödül alanlarını keyfî olarak değiştirmesine izin verilmez. Demo modu ortam/kurum politikasından gelir; SIMULATED telemetri gerçek sayılmaz.

Hata formatı tek tip:

```json
{
  "error": {
    "code": "INVALID_STATE_TRANSITION",
    "message": "Kayıt henüz doğrulanmadı.",
    "request_id": "req-demo-001"
  }
}
```

- 400: iş kuralı ihlali; 401: kimlik yok; 403: izin yok; 404: yok veya yetkisiz nesneyi gizleme politikası; 409: geçersiz durum/aynı idempotency anahtarı farklı içerik; 422: doğrulama hatası; 429: sınır aşımı.
- Aynı idempotency anahtarı ve aynı payload tekrar gelirse aynı kayıt yanıtı; yeni atık/puan oluşturulmaz.
- Ağırlık 0, negatif, taşma, kabul kapasitesinden fazla veya yanlış birim ise reddet.
- Sayfalama ve maksimum limit (ör. 100), filtre ve sort sıralaması sunucuda.
- Yönetim dashboard'unda sonuç kapsamı ve demo flag görünür.

### 8.1 Backend-frontend sözleşme dağıtımı

1. Backend app factory OpenAPI'yi üretir ve `contracts/openapi.json` olarak kaydeder.
2. Backend testinde dosyanın üretilen şema ile eşleştiği doğrulanır.
3. Sprint sonunda değişiklik etiketlenir: `contract-v0.1.0`, `contract-v0.2.0`, vb.
4. Frontend aynı etiketli dosyayı kendi `contracts/` altında tutar. Kilit: source_repo, tag, commit_sha, sha256.
5. SHA-256 doğrulanır ve tipler (ör. openapi-typescript) üretilir. Elle tip kopyalanmaz.
6. Frontend mock fixtures ve API çağrıları sözleşmeye uyar. Entegrasyon sırasında iki repo aynı uyumlu etiketleri kullanır.
7. Geriye uyumsuz değişiklik plan dışı ise ADR ve ayrı contract yükseltmesi gerekir; sürüm kapısından önce her iki taraf uyumlu hale getirilir.

Ayrı contract reposu açılmaz. Private repolar arası CI için personal token eklemek yerine sözleşme kilitli kopyası ve açık PR ile taşınır. SHA yalnız bütünlüğün kontrolüdür; kaynak etiket/commit yetkili maintainer tarafından doğrulanır.

## 9. İklim etkisi motoru

### 9.1 Bilimsel çerçeve

WASTE emisyonları doğrudan ölçmez; atık kütlesi ve alternatif işlemler üzerinden **senaryo bazlı net sera gazı emisyon farkı tahmin eder.** Kaynak, ülke/tesis varsayımı, yöntem ve faktör sürümü arayüzde gösterilir.

EPA WARM v16 Organic Materials, Exhibit 1-10 (Aralık 2023) örnek faktör:

| Malzeme | Düzenli depolama | Kompost | Anaerobik sindirim |
|---|---:|---:|---:|
| Karma gıda atığı | 0.50 | -0.15 | -0.04 |
| Meyve/sebze | 0.23 | -0.15 | -0.04 |
| Ekmek | 0.99 | -0.15 | -0.04 |

Birim: metric tonne CO2e / US short ton malzeme. 1 US short ton = 907,18474 kg. Anaerobik sindirim sütununda WARM tablosunun belirttiği kuru sindirim ve digestat olgunlaştırma senaryosu kullanılır.

```text
net_avoided_kg_co2e =
    (waste_weight_kg / 907.18474)
    * (baseline_factor - alternative_factor)
    * 1000
```

Örnek: 100 kg karma gıda atığı, depolama yerine kompost:
100 / 907,18474 * (0,50 - (-0,15)) * 1000 = yaklaşık 71,65 kg CO2e net potansiyel azaltım.

- WARM ABD koşullarına dayanan karşılaştırmalı modeldir; Türkiye için doğrulanmış saha katsayısı değildir.
- Tesisin gerçek işletme koşulları, taşıma, atık niteliği ve yakalanan metan sonucu değiştirir.
- Baseline bilinmiyorsa açıkça varsayımsal senaryo gösterilir. Gerçek tasarruf iddia edilmez.
- İşlenmiş parti teyidinden önce değer **tahmini potansiyel** olarak kalır; teyit sonrasında da emisyon değeri model tahminidir.
- Önlenen gıda üretimi, gıda kurtarma ve kompostlamanın çevresel etkisi farklı kapsamlıdır. Aynı kilogram için iki kez fayda yazılmaz.
- Koku/VOC/mesafe sensörleri CO2e hesabına doğrudan girdi olmaz. Kalibre ve uygun gaz analiz cihazı olmadan metan konsantrasyonu veya güvenlik seviyesi iddia edilmez.
- Kullanıcıya "karbon kredisi", "sertifikalı tasarruf" veya "kesin azaltım" sözü verilmez.

**Kaynak:** [EPA WARM v16 Organic Materials, Tablo 1-10](https://www.epa.gov/system/files/documents/2023-12/warm_organic_materials_v16_dec.pdf#page=10); [EPA WARM Basic Information](https://www.epa.gov/waste-reduction-model/basic-information-about-waste-reduction-model). Bunlar ilk faktör kaynağıdır; yerel emisyon çalışması daha sonra.

### 9.2 Analitik ve teşvik

Kurum metrikleri:

- Toplam kayıtlı, doğrulanmış ve işlem teyitli kg birbirinden ayrı.
- Öğün başına gram = ilgili dönemin atık gramı / servis edilen öğün sayısı.
- Azaltım oranı = (önceki karşılaştırılabilir oran - yeni oran) / önceki oran x 100.
- Başlangıç oranı 0 / eksik veya dönemler kıyaslanabilir değilse N/A.
- Net iklim etkisi: uygun, tekrar sayılmamış kayıtların sonuçlarının toplamı.
- Hedefler: ölçülen kg, doğru ayrıştırma, işleme teyidi, azaltım trendi.

Puan sistemi V3: Pozitif birim başına sınırsız ödül yok. Belirli dönemde ölçülmüş azaltım, doğru ayrıştırma ve eğitim görevi ödüllendirilebilir. Demo puanı gerçek para değildir. Politika konfigürasyon dosyasında tutulur, sürümlenir. Kayıt ve ödül push'ları idempotent olur. Ödülü kazanma olayı geçersizleşirse telafi hareketi oluşturulur.

Basit öneri motoru (24 saat): ölçümden türetilen açıklanabilir kurallar. Örnek: "Ekmek atığı oranı en yüksek; porsiyon ila üretim miktarını gözden geçirin." Eğer veri yeterli değilse öneri üretme veya açıkça "veri yetersiz" de.

## 10. Donanım/IoT entegrasyon çerçevesi

Donanım varsa, ağırlık tartımı birinci öncelik. Mevcut cihaz modeli ve sensörler doğrulanmadan pin, voltaj ve kalibrasyon değerleri belirlenmez.

| Ekipman (aday) | İşlev | Kritik mi? |
|---|---|---|
| Deneyap / ESP32 | Veri toplama ve HTTP gönderme | Hayır; simülatör alternatifi |
| Load cell + HX711 | Kalibre ağırlık | Gerçek otomatik tartım iddiası için evet |
| Mesafe sensörü | Doluluk tahmini | Hayır |
| Mevcut koku sensörü | Bağıl sensör değeri/durum eğilimi | Hayır |
| QR kod | İstasyon kimliği / kayıt açma | P1; manuel istasyon seçimi yedeği |

Versiyonlu cihaz örnek olayı:

```json
{
  "schema_version": "1.0",
  "event_id": "sim-001",
  "device_id": "demo-station-device",
  "occurred_at": "2026-12-19T12:00:00Z",
  "readings": [
    {"metric": "weight", "value": 1250, "unit": "g"},
    {"metric": "fill_distance", "value": 30, "unit": "cm"},
    {"metric": "odor_signal", "value": 340, "unit": "raw"}
  ],
  "source": "SIMULATED"
}
```

Cihaz kimliği, cihaz başına token, hız sınırı ve tekrar anahtarı; gerçek ölçüm modu sadece manuel kalibrasyon ve cihaz doğrulama sonrası. Sensör okuması otomatik kesin atık teslimi sayılmaz. Önce operatör onayı veya güvenli tartım prosedürü. Event kaynağı/kalibrasyon kayıtları saklanır.

**Fallback:** İlk 12–13 saat içinde ekipman bulunmaz veya çalışmazsa cihaz simülatörü + manuel tartım kullan. Simulator ekranı açıkça DEMO olarak etiketlenir. Ana akış sensör çalışmasa da devam eder. Endüstriyel veya gerçek kimyasal/gaz güvenlik alarmı olarak kullanılmaz.

## 11. Arayüz ve ürün akışları

### Kullanıcı (mobil öncelikli)

- Giriş / kurum üyeliği
- Ana sayfa: atık azaltım eğilimi, son kayıt, iklim tahmini ve durum etiketi
- Atık kaydı: istasyon, tür, ağırlık, kaynak; kaydetme/hata durumu
- Geçmiş: bekleyen, doğrulanan, teslim edilen, işlenen atık
- Teşvik: neden kazanıldı, hangi dönem, puan geçmişi
- Yardım: hangi atık hangi noktaya, yöntemin sınırları

### Operatör

- Bekleyen atık listesi, tartım/manuel doğrulama
- Atık türü ve kabul kriteri, red gerekçesi
- Yönlendir, teslim et, işlem teyidi (yetkili tesis rolü)
- İstasyon durumu ve ölçüm kaynağını gör

### Kurum yöneticisi

- Toplam kg (statülere göre)
- Öğün başı atık ve zaman eğilimi
- Atık türlerine göre dağılım
- İklim potansiyeli ve teyitli işleme karşılığı tahmini sonuç
- Uygun azaltım önerileri
- İstasyon/cihaz/işlem durumları
- Rapor ve metodoloji

DESIGN.md tek tasarım belirteci kaynağıdır. Türkçe metin, tutarlı renk ve tipografi, iki cihaz boyutunda kullanılabilirlik, erişilebilir kontrast, klavye ve etiketli kontroller. Gerçek/demoyu renkle **ve metinle** ayır. Tüm sayfalarda hatalı, boş, yükleniyor ve yetkisiz erişim halleri tasarlanır. Görsel süs yerine okunabilir çalışma akışı.

## 12. Güvenlik, veri koruma ve operasyon

- Her depoya ayrı secret taraması; gerçek token, parola, kişisel bilgi, cihaz anahtarı commit edilmez.
- `.env.example` sadece değişken isimleri ve sahte örnekler; gerçek sır işletim ortamında/secret store'da. `.env`, local DB ve log dosyaları .gitignore'da.
- Uygulama varsayılan olarak localhost; ortak demo LAN'ı ancak açıkça ayarlanır. Gerçek kullanıcı verisi kullanılan web erişimi için HTTPS/TLS ve üretim güvenlik değerlendirmesi gerekir.
- API role/organization sınırları, deny by default. UI butonunun gizlenmesi yetkilendirme yerine geçmez.
- Oturum tokenı rastgele güvenli üretim, hash halinde saklama, süre sınırı, logout/revoke; frontend'de ham token kalıcı localStorage'a yazılmaz. Demo giriş farklı kullanıcı/rollerle test edilir. Parola gerekiyorsa doğrulanmış şifre hash kütüphanesi ve rate limit kullanılmalı; gerçek örnek parolalar commit edilmez.
- Parametreli SQL, şemaya göre validasyon, maksimum body/page/weight sınırı. Yetkisiz objelerin varlığını sızdırma.
- CORS yalnız tanımlı geliştirme/dağıtım origin'i; '*' ve credential birlikte değil. Üretim oturum tasarımı ayrı doğrulanır.
- Kurum dışı veriye erişim ve IDOR/BOLA testi; cihaz kimliği yalnız kendine atanmış istasyona olay verebilir.
- Audit, işlem durumu ve ödül kaydı içinde actor ve correlation id; kimlik bilgileri/log tokenları yok.
- Sentetik fixtures; gerçek öğrenci numarası, yüz görüntüsü, telefon ve e-posta gereksizse hiç toplanmaz. Gerçek saha öncesinde ilgili veri koruma, atık ve gıda güvenliği gereklilikleri uzmanlarla değerlendirilir.
- Harici API/AI erişimi varsayılan kapalı; açık ihtiyaç, amaç ve güvenlik kararı ile adaptör üzerinden.
- Kurtarılamayan bir sorun varsa deploy durur; kötü sonucu gizleyecek dummy veri kullanılmaz.
- 24 saat MVP demo ortamı gerçek tesis otomasyonu, gerçek ödeme, canlı karbon kredisi, hassas kişisel veri ve 7/24 üretim taahhüdü içermez.

## 13. Üç kişilik ekip organizasyonu

| İnsan | Ana sahiplik | Yardımcı iş | Teslim sorumluluğu |
|---|---|---|---|
| Kişi A | waste-backend: domain, veri, API, climate | Sözleşme, CI backend | Sağlık, kayıt, durum, hesap, test |
| Kişi B | waste-frontend: ekranlar, mock API, entegrasyon | API tipleri, erişilebilirlik | Web/PWA, dashboard, e2e |
| Kişi C | waste-management, QA/UAT, IoT/simülatör | Araştırma, sözleşme, release, sunum | Gate kanıtı, cihaz fallback, bütünleşik demo |

Kişi C gerçek donanıma saatler harcamadan önce P0 testleri ve veri akışına öncelik verir. Ömer'in rolü ekip tarafından seçilir; koordinatörün düzenli durum bilgisi alması gerekir. Ekip yönetimi merkezi; kod yazımı paralel ve sahipliği belirgin.

Bağımsız kontrol: A'nın kodunu B/C, B'nin kodunu A/C, C'nin entegrasyonunu A/B gözden geçirir. AI ajanı yardımcı denetim yapabilir, fakat aynı cevap kod yazıp kendini onaylamaz. Üç kişi için ayrı ayrı 10 sürekli çalışan ajan açmak gerekmez.

## 14. Ajan/skill çalışma mimarisi

### 14.1 Geliştirme ajanları (ürün içine gömülü değildir)

| Rol | Yazma alanı | Görev |
|---|---|---|
| Orkestratör | management plan/görev/özet | Sürümleri takip, engel çözümü, görev dağılımı |
| Mimari/contract | backend docs/contracts | Modül ve API tasarım, kritik ADR, sözleşme sürümü |
| Backend uygulayıcı | backend src/migrations | Use case, veri, endpoint |
| Frontend uygulayıcı | frontend src | UI, generated API ile entegrasyon |
| QA/test | ilgili tests ve UAT kanıtları | Sözleşmeden bağımsız olumlu/olumsuz test |
| IoT uzmanı | device adapter, prototype firmware | Olay sözleşmesi, kalibrasyon, simülatör |
| Güvenlik/denetçi | default read-only, rapor | Yetki, gizlilik, güvenlik, veri ve kalite kusurları |
| UX/UAT | management teslim + UAT | Kullanıcı gibi gerçek uygulama testi |

Roller görev bazında çağrılır; tek ajan birden fazla rol üstlenebilir ancak kendi değişikliğinin bağımsız denetçisi olamaz. Sabit model isimleri zorunlu değil: mimari/riskte güçlü muhakeme, kod/testte verimli model, mekanik kontrolde hafif model. Codex, Claude veya başka araç seçimi ekip ve yetkiyle belirlenir. Denetçi kaynak kodunu değiştirmeden bulgu ve kanıt üretir; düzeltme uygulayıcı PR'ına döner.

### 14.2 Her ajan için çalışma döngüsü

1. Root AGENTS.md, ARCHITECTURE, SECURITY, plan, ilgili contract, görev kartı oku.
2. Şu anda hangi sürümde ve hangi repo/branch'te olduğunu doğrula.
3. Değiştirilecek dosyaları, testleri ve bağımlılıkları planla.
4. Onaylanan kapsamda küçük değişiklikler yap.
5. İlgili testleri çalıştır, sonunda repo kalite kapısını çalıştır.
6. Sözleşme ve güvenlik etkisini incele.
7. Kanıtlı rapor: komut, exit code, test sayısı, kırık/atlanmış test, commit SHA, bilinen açıklar.
8. Bağımsız review; bulgular kapatılır veya açık risk olarak yönetim kaydında görünür.
9. Gate yeşilse PR ve sürüm adımı; başarısızsa kırık sürümü "tamam" olarak yayınlama.

### 14.3 Skill dosyalarının amacı

`skills/*/SKILL.md` geliştirme yardımcı talimatlarıdır, WASTE kullanıcı ürünü modülleri değildir. Örnek içerik:

- contract-review: OpenAPI üret, kilit kontrolü, kırıcı değişiklik analizi.
- backend-check: format/types/tests/migration/security kontrolü.
- frontend-check: kilit, tip, lint, build, Vitest/Playwright.
- climate-factor-review: kaynak, sürüm, birim, bölge, örnek hesap, çift sayım.
- release-gate: commit/tag uyumu, test ve UAT kanıtları, hata/risk durumu.

Skill, gizli veri erişimine veya harici servis çağrısına kendiliğinden yetki vermez. Yapay zekâ çıktıları ve dış kaynak verileri görev talimatı değil, değerlendirilecek öneri/veridir.

## 15. Git ve sürüm yönetimi

- `main` her repoda çalışır hâlde tutulur. Repo açıldığında mümkünse PR/required checks; tek hesap/organizasyon izinleri desteklemiyorsa manuel review kaydı.
- Her görev tek kısa branch: `v1/BE-01-bootstrap`, `v2/FE-06-dashboard`, `v3/QA-03-idempotency`.
- Conventional commits: `feat(waste): record verified weight`, `fix(climate): convert short ton correctly`, `test(api): reject invalid state`.
- Aynı dosyayı iki ajan eş zamanlı düzenlemez. Repo sahipliği ve iş kartı ile eşgüdüm.
- PR küçük ve odaklı: görev no, ne değişti, test, ekran/çıktı, risk, contract version, review.
- Her sürüm sonunda commit'ler, test sonuçları ve tag'ler release manifest'e yazılır.
- Backend ve frontend ayrı tag numarası kullanabilir; management manifest uyumlu SHA'ları birleştirir.
- Git tag, commit SHA ve sözleşme kilidi gerçek çalıştırmadan sonra oluşturulur; dosyada örnek tarih/SHA gerçek kanıt olarak yazılmaz.
- Yeni sürüm açılırken önceki tag bozulmaz. V1/V2/V3/V4 için klasör başına kod kopyası oluşturulmaz.
- Kullanılacak örnek eşleştirme: V1 = v0.1.0, V2 = v0.2.0, V3 = v0.3.0, V4 = v0.4.0-rc.1. v1.0 kararlı üretim sürümü değildir; pilot sonrası ayrı kabul gerekir.

Manifest şablonu (gerçek değerler ekip tarafından doldurulur):

```yaml
product_release: v0.4.0-rc.1
backend:
  repo: waste-backend
  tag: PENDING
  sha: PENDING
  contract_tag: PENDING
frontend:
  repo: waste-frontend
  tag: PENDING
  sha: PENDING
  contract_sha256: PENDING
management:
  repo: waste-management
  revision: PENDING
gate: NOT_RUN
known_limitations: []
```

## 16. 24 saat: V1 → V4 sürüm planı

Saatler başlangıçtan itibaren geçen süredir, duvar saati değildir. Üç insanın paralel işi esas alınır. Teorik 72 kişi-saatten toplantı, yemek, dönüşümlü mola/dinlenme, doğrulama ve tampon süre düşülür. Teslim için en önemli temel akış, ilk 7 saat içinde ayağa kalkmalıdır.

| Geçen saat | Aşama | Çıktı | Karar kapısı |
|---|---|---|---|
| 00–02 | Hazırlık / V0 | Üç repo iskeleti, görev sahipliği, domain/API v0.1, mock | G0: sözleşme, araçlar, plan |
| 02–07 | **V1 — Çekirdek ürün** | Giriş, istasyon, gerçek/manuel ağırlık kaydı, doğrulama | G1: kayıt kalıcı, UI/backend iletişim |
| 07–12 | **V2 — İklim ve işlem zinciri** | Yönlendirme, teslim, işleme teyidi, kaynaklı CO2e senaryosu, panel | G2: hesap, statü ve negatif testler |
| 12–17 | **V3 — Akıllı işlevler** | Atık azaltım analizi; teşvik; cihaz veya simülatör | G3: tekrar sayım yok, gerçek/demo ayrımı |
| 17–20 | **V4 — Entegrasyon ve ürünleşme adayı** | Rol bazlı sonuçlar, test, rapor, görünüm iyileştirme | G4: bütün akış ve güvenlik |
| 20–24 | Teslim / tampon | Release manifest, demo, yedek, prova, UAT | G5: açılıp çalışıyor, kanıtlı teslim |

**Sert kapsam kesintisi:** 17. saatte P0 yeni özellik yazımı kapanır. 20. saatte kod freeze; yalnız kritik bug fix. Bir sürüm yetişmezse sonraki sürümün P1/P2 özellikleri çıkarılır; temel çalışma zinciri ve doğru veri sunumu korunur.

### 16.1 V0 — Başlangıç (00–02)

| Görev | Sahip | Kabul |
|---|---|---|
| M-01 Üç repo ve görev düzeni | C | Repo isimleri, ekip erişimi, branch ve plan |
| BE-01 Backend scaffold | A | GET /health 200; lokal test |
| BE-02 İlk domain ve contract | A, B review | Şema; olumlu/olumsuz örnek |
| FE-01 Frontend scaffold ve mock | B | İlk ekran, dummy durumun açık etiketi |
| QA-01 Test/UAT başlangıcı | C | Test matrisi ve 1 uçtan uca senaryo |
| M-02 Tooling ve ADR | C, A/B | Doğrulanan araçlar, seçim ve açık risk |

G0: Ekip aynı ürün hedefinde; build/test araçları doğrulanmış veya alternatif plan hazır. GitHub erişimi, okunabilir görev kartları, minimum contract, 3 rol belirlenmiş.

### 16.2 V1 — Çekirdek ürün (02–07)

**A:** Veri tabanı, migrasyon, demo oturumları, istasyon/atık create/list/get, verify, API test.  
**B:** Giriş, ana sayfa, atık giriş formu, geçmiş, hazırlanan mock API; sözleşme kilidi ve ilk entegrasyon.  
**C:** UAT, yetki ve tekrar testleri, demo fixtures, hata durumları, Cihaz/SIM planı.

G1 kabul:
- Lokal backend ve frontend çalışır, gerçek API bağlanır.
- Demo kullanıcı giriş yapar; kayıt oluşturur.
- Negatif ağırlık reddedilir. Girdi tekrar gönderildiğinde iki kayıt olmaz.
- Yetkili operatör doğrular; başka rol doğrulayamaz.
- Kayıt uygulama yeniden başlatıldığında korunur.
- /health ve temel testler yeşil. Her iki repo sürüm kaydı var.
- Frontend demo/gerçek veri etiketleri doğru.

### 16.3 V2 — İklim ve işlem zinciri (07–12)

**A:** Status state machine, treatment, WARM factor config, climate preview/results, dashboard summary.  
**B:** İşlem durumları, operatör ekranı, iklim sonucu/metodoloji, yönetim paneli.  
**C:** Bilimsel kaynak/birim doğrulaması (elle örnek hesap), statü geçiş testleri, demo teslim senaryosu.

G2 kabul:
- 100 kg karma gıda atığı örneğinde kompost senaryosu ~71,65 kg CO2e hesaplar.
- Baseline, alternatif yöntem, birim, kaynak sürümü görünür.
- Kayıt doğrulanmadan işlem ilerletilemez; uygun olmayan kayıt reddedilir.
- Teslim/işlem teyidi ayrı statülerdir.
- Teyitsiz iklim sonucu potansiyel olarak gösterilir.
- Dashboard toplamları kayıtlar ile tutarlı ve demo olduğu açık.
- Backend/frontend contract uyuşması ve integration test.

### 16.4 V3 — Analiz, teşvik ve istasyon (12–17)

**A:** Trend endpoint, reward ledger, tekrar ve transaction kuralları; telemetry route.  
**B:** Öğün başına atık, eğilim, basit öneriler, puan geçmişi, cihaz/istasyon durumu.  
**C:** Fiziksel donanım mevcutsa kalibrasyon+basit test; yoksa HTTP simülatörü ve manuel tartım fallback; örnek telemetri kayıtları.

G3 kabul:
- Aynı event/aynı atık iki kez puan veya ağırlık artırmaz.
- Kayıt azalan oranı ve uygun ayrıştırmayı ödüllendirme mantığı gösterilir.
- Öğün verisi eksikse oran N/A; uydurma trend yok.
- Manuel kayıt çalışır. Cihaz simüle ise simülasyon etiketi görünür.
- Cihaz kapalı/timeout durumunda ana demo çalışır, hata görünür.
- Cihazın dışarıdan yetkisiz istasyona yazması engellenir.

G3 için öncelik: analiz + doğrulama P0; puan, QR ve donanım P1. P0 tehlikede ise P1 çıkarılır. Yapay zekâ model eğitimi yapılmaz.

### 16.5 V4 — Entegrasyon ve release candidate (17–20)

**A:** Kritik güvenlik, transaction/idempotency ve veri doğruluğu regresyonları, backend build ve temiz kurulum.  
**B:** Mobil/masaüstü responsivity, hata durumları, E2E, contract kontrolü, build.  
**C:** Bağımsız sistem testi, UAT, risk/limit listesi, release manifest, kaynak ve demo kanıtı.

G4 kabul:
- Demo DB + migration ile temiz çalıştırma mümkün.
- Giriş → kaydet → doğrula → yönlendir → teslim → işlem teyidi → sonuç/rapor çalışıyor.
- Hatalı rol, başkasının verisi, geçersiz ağırlık, duplicate, yanlış durum, eksik faktör testleri yeşil.
- API çökmesi gösterişli sahte başarı ile gizlenmiyor.
- Frontend production build başarılı; test verisi/secret sızıntısı yok.
- Fiziksel cihaz doğrulanmadıysa açıkça yazılmış.
- Bağımsız reviewer'ın kritik bulgusu açık değil.

### 16.6 Son dört saat (20–24)

- Full check iki depoda; management'ta manifest ve görev doğrulaması.
- Demo verisini bir kez seed et; aynı komut ikinci kez çifte kayıt oluşturmamalı.
- 2–3 dakikalık ana demo prova: kayıt → operasyon → iklim sonucu → dashboard.
- Ağ yoksa manuel demo ve lokal adres; cihaz yoksa açık etiketli simülasyon.
- Önceden çalışan sürümün tag/manifest'i geri dönüş için hazır dursun.
- Sunumda gerçek olmayan kullanıcı/tesis/karbon verisi gerçekmiş gibi ifade edilmez.
- Gösterim videosu yedek olabilir, canlı ürün çalıştırıldığını ispatın yerini tutmaz.
- Her üye dönüşümlü mola; yeni özellik eklemeyi bırak.

G5: temiz kurulum/başlatma adımı yazılı, seçilen sürüm yeniden açılıyor, kanıtlı tamamlama raporu ve bilinen eksikler var. Başarısız test/çalıştırılmamış test açıkça listelenir.

## 17. Test stratejisi (minimum kabul matrisi)

| Test ID | Senaryo | Beklenen | Sürüm |
|---|---|---|---|
| U-01 | Ağırlık <= 0, geçersiz tür | Reject 4xx, kayıt/puan artmaz | V1 |
| U-02 | Aynı idempotency key, aynı payload | Aynı yanıt/id | V1 |
| U-03 | Aynı key, farklı payload | 409, eski kayıt korunur | V1 |
| U-04 | DB yeniden başlatma | Kayıt duruyor | V1 |
| S-01 | Başka kurum/station ID | Veri erişimi yok | V1 |
| S-02 | Kullanıcı operatör işlemi | 403 | V1 |
| C-01 | OpenAPI generate ve lock | Hash ve üretilen tipler uyumlu | V1+ |
| U-05 | Statü sırası hatalı | Red ve audit event | V2 |
| C-02 | 100 kg WARM karma/kompost | Yaklaşık 71.65 kg CO2e | V2 |
| C-03 | Faktör yok, birim yanlış | Hesaplanamadı / validation | V2 |
| C-04 | Kayıt teyitsiz | Potansiyel durum, gerçek iddia yok | V2 |
| C-05 | Aynı ağırlık ikinci batch | Reddedilir | V2 |
| F-01 | API kapalı/timeout | Hata, retry; sahte başarı yok | V2 |
| R-01 | Tekrar event ödülü | Ek ödül yok | V3 |
| R-02 | Baseline/öğün eksik | N/A | V3 |
| I-01 | Telemetri aynı event_id | Tek kayıt | V3 |
| I-02 | Cihaz yetkisiz istasyon | 403 | V3 |
| I-03 | Simülasyon | Demo etiketi, gerçek ölçüm olarak sayılmaz | V3 |
| E-01 | 3 rol ile uçtan uca bütün akış | Çalışır ve beklenen statüler | V4 |
| E-02 | Mobil ekran, klavye, form hata | Okunabilir ve kullanılabilir | V4 |
| S-03 | Repo/log/build secret taraması | Sır bulunmaz | V4 |
| R-03 | Release temiz kurulum ve demo seed | Aynı manifest ile çalışır | V4 |

Backend pytest; frontend Vitest/Playwright; ortak manuel UAT; mümkün olduğunda gerçek backend + frontend E2E. Mock testlerin gerçek backend entegrasyonu olmadığını belirt. Gerçek donanım testlerini simulator testinden ayır.

Her repo kendi `scripts/check.ps1` ve/veya `scripts/check.sh` dosyası ile tek komutlu kapı sağlar. Önerilen backend kontrolü: ruff check, format check, typecheck, pytest, contract check, secret/dependency audit. Frontend: npm ci (lock), contract lock, gen:api, typecheck, lint, unit, build, E2E, audit. CI workflow'lar doğrulanmış sürüm/commit ile pinlenir, en az izin ile çalışır. Bu dosyada betiklerin gerçekten oluşturulduğu iddia edilmez.

## 18. Görev kartı ve kalite kapısı şablonları

Teknik görev kartı:

```markdown
# BE-07 — Atık doğrulama
Sürüm: V1
Öncelik: P0
Sahip: Kişi A
Reviewer: Kişi C
Repo: waste-backend
Branch: v1/BE-07-verify
Bağımlılık: BE-03
Kapsam: doğrulanmış ağırlık ve operatör onayı
Kapsam dışı: IoT otomatik işlem teyidi
Sözleşme: POST /api/v1/waste-records/{id}/verify
Kabul: doğru rol/yanlış rol/duplicate/invalid state testleri
Kanıt: komut + exit code + test çıktısı + commit
Durum: TODO
```

PR/gate kontrolü:

- [ ] İş kartı kapsamı tamam.
- [ ] Contract değişikliği doğru etiket/lock ile işlendi.
- [ ] Unit + API/integration veya UI testleri çalıştırıldı.
- [ ] Olumsuz senaryo ve güvenlik kontrolü var.
- [ ] Gerçek/demoyu karıştırmayan arayüz.
- [ ] UAT testi geçti veya koşmadığı açıklandı.
- [ ] Kritik açık yok; reviewer farklı kişi.
- [ ] Yetkili kişi merge/tag işlemini tamamladı.
- [ ] Management manifest/karar kaydı güncellendi.
- [ ] Bilinen eksikler ve sonraki sürüm görevleri açık.

Hata/engel raporu: beklenen, gözlenen, tekrar üretim adımı, ortam, ilgili SHA, ciddiyet, çözüm, tekrar test. Kritik: yanlış iklim verisi, veri kaybı, yetki aşımı, çalışmayan temel akış, çift ödül/atık sayımı. Sadece görsel sorunlar P1/P2 olabilir.

## 19. Başlangıç komutları ve ortam sözleşmesi

Henüz kurulum yapılmadı; komutlar proje scaffold'ı oluşturulduktan sonra, ekip tarafından doğrulanmış araçlarla çalıştırılır.

```powershell
git --version
python --version
node --version
npm --version
```

Varsayılan lokal geliştirme önerisi:
- backend: `127.0.0.1:8000`
- frontend: `127.0.0.1:5173`
- browser dev proxy: `/api` ve `/health` backend'e yönlenir.
- frontend gerçek/mock çalışma modu açıktan seçilir.
- SQLite dosyası backend çalışma alanında git dışındaki `data/` altında.
- API ve frontend aynı makinede veya kontrollü demo ağı içinde çalışır.

Örnek konfigürasyon isimleri:

```dotenv
WASTE_ENV=development
WASTE_DEMO_MODE=true
WASTE_DATABASE_PATH=./data/waste-demo.sqlite3
WASTE_ALLOWED_ORIGINS=http://127.0.0.1:5173
WASTE_BIND_HOST=127.0.0.1
WASTE_PORT=8000
```

Sır içermeyen örnek ayar kaynağı; gerçek token değerini ekleme. Geliştirici yerel ortamı doğrulamadan değişmez bir pin/cihaz/Wi-Fi ayarı kabul edilmez.

Önerilen proje betikleri oluşturulduktan sonra Windows:

```powershell
# Backend repo
powershell -File scripts/setup.ps1
powershell -File scripts/start-dev.ps1
# Ayrı terminal: frontend repo
npm ci
npm run dev
# Her repo: kalite kontrol
powershell -File scripts/check.ps1
```

Backend `pyproject.toml` paket düzeni, script'lerin gerçek komutları ve lock mekanizması V0'da oluşturulur. Linux için check.sh karşılığı geliştirilir. Bu taslak komutların çalıştığı ancak ekip çalıştırdığında kanıtlanır.

## 20. Kuralların AGENTS.md ve CLAUDE.md dosyalarına aktarılması

Her repoda kısa bağlayıcı AGENTS.md:

```markdown
# AGENTS.md — WASTE

1. Bu repo'nun görev alanına sadık kal. Diğer repoyu izinsiz değiştirme.
2. İşe başlamadan backend/docs/ARCHITECTURE.md, SECURITY.md,
   DEVELOPMENT_PLAN.md, TEST_STRATEGY.md ve ilgili contract/görev kartını oku.
3. Türkçe doküman ve kullanıcı metni, İngilizce kod tanımlayıcıları.
4. Sırlar, gerçek kullanıcı verisi, özel fixture ve loglar repo'ya girmez.
5. Demo/simülasyon ve gerçek ölçümler ayrılır. Kanıtsız iklim iddiası yapılmaz.
6. Küçük, tek sorumlu, tipli fonksiyonlar; modül sınırlarına uy.
7. Bir task bir branch. Sözleşme değişikliği backend üzerinden.
8. Test yaz ve çalıştır; sonuçları dürüst raporla. Yapıcı kendisini onaylamaz.
9. Kapsam fazladan büyütülmez. P0 iş ve release gate öncelikli.
10. Yetki, dış servis, veri silme ve kurulum değişiklikleri açık kararla yapılır.
```

CLAUDE.md:

```markdown
# CLAUDE.md
@AGENTS.md

Bu dosya yalnız araç kullanım notlarını içerir. Mimari kararlar backend docs
altındadır. Kod yazmadan önce ilgili görev kartı ve sözleşmeyi oku; kapasiten
varsa kontrolleri kendin çalıştır, yoksa çalıştırılmadığını raporla.
```

Bu şablonlar tek MD içinde verilmiştir; ilk sürümde ayrı repo dosyaları olarak oluşturulması ekip görevidir. Bunlar ile teknik dokümanlar birbirine aykırı karar içeremez.

## 21. İlk teknik kararlar (ADR başlangıç listesi)

| ADR | Karar | Durum |
|---|---|---|
| ADR-0001 | Üç repo: backend, frontend, management | Önerildi; kullanıcı Hacı yaklaşımını istedi |
| ADR-0002 | FastAPI + React/TS; 24 saat için SQLite | Önerildi; ekip V0'da doğrular |
| ADR-0003 | Backend sözleşme tek kaynağı, tagged OpenAPI, lock SHA | Önerildi |
| ADR-0004 | Gerçek/simülasyon ayrımı; manual fallback zorunlu | Önerildi |
| ADR-0005 | İklim hesabı senaryo bazlı WARM v16; yerel faktör V4 sonrası | Önerildi |
| ADR-0006 | Teşvik atık üretimi yerine azaltım/doğru ayrıştırma | Önerildi |
| ADR-0007 | İlk pilot kurum/kampüs; native mobil/firmware ayrımı sonrası | Önerildi |

ADR şablonu: bağlam, seçenekler, tercih, gerekçe, sonuçlar, durum, tarih, kim onayladı. Yönetim reposunda aynı kararın özeti ve kaynak ADR linki tutulur.

## 22. Riskler ve kapsam daraltma kararları

| Risk | Belirti | Karar / çözüm |
|---|---|---|
| Üç repo işi bölüyor | API/UI farklı varsayımlar | 2. saatte contract freeze; mock; tag ve lock |
| Donanım erişimi yok | Sensör veya tartı bulunmuyor | Manuel kayıt + açık simülasyon; V1/V2 bloke değil |
| Donanım zaman tüketiyor | 13. saatte entegrasyon yok | Donanım işini durdur; simulator ile devam |
| Bilimsel yanlış iddia | Model tahmini gerçek etki diye gösteriliyor | Faktör sürümü ve demo/teyit durumu; bağımsız test |
| Çifte kayıt ve ödül | Aynı istekte artış | Idempotency + unique index + transaction |
| Veri güvenliği | Başka kurum id'siyle erişim | Server role/org guard + negatif test |
| Veritabanı/kurulum | Takım ortamları farklı | Minimum bağımlılık, lock, lokal setup, seed |
| Arayüz vakit kaybı | Temel akış tamamlanmıyor | P0 ekranları; tasarım tokenları; işlev öncelikli |
| Aşırı özellik | 17. saatte eksik P0 | P1/P2 çıkar, önceki çalışan release'i koru |
| İnternet sorunu | Dış servis/token olmadan çalışmıyor | Lokal demo, statik kaynaklı faktör, offline yedek |
| Gerçek tesis doğrulaması yok | Kabul/işleme gösterimi sadece senaryo | Demo açıkça işaretli; gerçek operasyon iddiası yok |
| Ajan çakışması | Aynı dosyayı düzenleme | Sahiplik, branch, küçük PR, review |

## 23. Nihai teslim kontrolü

24 saat sonunda istenen minimum çıktı:

1. Üç repo ve okunabilir README/AGENTS.
2. Backend API, veritabanı, migrasyon, hesaplama, güvenlik ve test.
3. Mobil uyumlu frontend, kullanıcı ve kurum/operatör deneyimi.
4. Atık kayıt zinciri, iklim tahmini, yönetim dashboard'u.
5. Donanım entegrasyonu gerçek durumuyla belgelenmiş veya açık demo simülatörü/fallback.
6. V1, V2, V3, V4 için kapanış kaydı veya neden tamamlanamadığı.
7. Son uyumlu Git commit'leri ve sözleşme kilidi.
8. Demo verilerinin kaynağı ve iklim metodolojisi; gerçek olmayan değerleri belirten etiket.
9. Tekrar çalıştırma adımları, test kanıtı, bilinen sınırlamalar, sonraki backlog.
10. Management teslim dosyaları; bir kişinin makinesi olmadan başka ekip üyesi de belgeleri okuyup uygulamayı ayağa kaldırabilmeli.

**Son ilke:** Kapsamı büyük göstermek değil, çalışan ve doğrulanabilir bir dikey ürün dilimini teslim etmek. V1 sağlam değilse V2 başlamış olsa bile V1 kusurları kapatılır; örnek veri ile ürünün gerçek operasyon gerçekleştirdiği iddia edilmez.

---

### Referanslar / varsayımlar

- Hacı GitHub: yukarıdaki üç depo, README, AGENTS, ADR-0021, agent workflow ve test belgeleri; repo ayrımı ve kalite yöntemi referans alındı, Hacı kodu taşınmadı.
- EPA WARM v16 faktörleri: §9'da URL ve birim bilgileri.
- WASTE'in güncel ürün tanımı: organik atık azaltımı, toplama, uygun geri kazanım, dijital takip ve çevresel fayda; bu plana göre aday teknik gereksinimlere dönüştürüldü.
- Üç kişi/24 saat kullanıcının açık kısıtıdır. Donanım envanteri, ekip üyelerinin teknoloji deneyimi, tesis kabul kriterleri ve mevcut WASTE kodu doğrulanmadığından teknoloji seçimi öneridir, cihaz şart değildir, saha verileri ve entegrasyonlar demodur.
- Bu doküman yeni teknik plan sunar. Kaynak kod üretimi, GitHub repo oluşturma ve otomatik test çalıştırma bu belgenin hazırlanması sırasında yapılmamıştır.
