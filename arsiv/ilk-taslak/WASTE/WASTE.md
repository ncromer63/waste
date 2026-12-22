# WASTE — Tek Belge (Hackathon)

> Bu dosya projenin gerekli her şeyini tek yerde toplar: kurallar, mimari, görevler, API sözleşmesi, ayarlar, sunum. Ekip üyeleri ve AI ajanları için tek başlangıç noktasıdır. Ayrı dosyalar (AGENTS.md, MIMARI.md vb.) bunun parçalarıdır.

## İçindekiler

1. Çalışma kuralları (AGENTS)
2. Claude notları
3. Mimari ve kapsam
4. 24 saatlik görev listesi
5. API sözleşmesi
6. Ayarlar
7. Kurulum ve çalıştırma
8. Sunum ve demo

---

## 1. Çalışma kuralları (AGENTS)

Bu dosya projede çalışan **her** yapay zekâ aracı (Claude, Codex, Cursor vb.) ve ekibin 3 üyesi için bağlayıcıdır. Mimari kararlar burada değil, `MIMARI.md` içindedir. `CLAUDE.md` bu dosyayı içe aktarır; iki dosya birbirinden farklı teknik karar veremez.

### Proje

**WASTE**: organik atığı kaynağında tartan akıllı kutu ve uygulama. Önlenen emisyonu (kg CO₂e) anlık gösterir. 24 saatlik "İklim Eylemi" hackathonu için geliştirilir.

### Her göreve başlamadan önce oku

1. `MIMARI.md`: tek geçerli mimari tanım, kapsam, kararlar
2. `contracts/openapi.yaml`: API sözleşmesi
3. `docs/TASKS.md`: saat saat görev listesi; sıradaki görevini buradan al

Bir kararı değiştirmek istiyorsan önce `MIMARI.md` §13'e karar satırı ekle ve ekibe söyle. Koda sessizce farklı bir karar gömme.

### Klasör sahipliği

| Klasör | Sahip |
|---|---|
| `backend/`, `contracts/`, `config/` | A |
| `mobile/` | B |
| `simulator/`, `device/`, `data/`, `docs/SUNUM.md` | C |
| `MIMARI.md`, `AGENTS.md`, `docs/TASKS.md`, `README.md` | Ortak (değişiklik ekibe söylenerek) |

Bir AI aracı **sadece sahibinin klasöründe** yazar. Başka bir klasöre dokunması gerekiyorsa durur ve sahibine sorar.

### Sınırlar (asla)

- `MIMARI.md` §3'te "yetişmeyecek" olarak işaretlenen hiçbir özellik kodlanmaz.
- 18. saatten sonra yeni özellik eklenmez; sadece hata düzeltilir.
- Sözleşme (`contracts/openapi.yaml`) v0.1'den sonra üç kişinin onayı olmadan değişmez.
- CO₂e hesabı sadece `backend/src/waste/emissions.py` içinde yapılır. Uygulama hesap yapmaz.
- Emisyon faktörü, eşikler ve kapasiteler koda sabit yazılmaz; `config/settings.toml` dosyasından okunur.
- Sır (API anahtarı, parola, Wi-Fi şifresi) koda, commit'e veya loga girmez. `device/secrets.h` ve `.env` `.gitignore`'dadır.
- Yeni bağımlılık eklemeden önce sahibine sorulur. Hackathonda az bağımlılık, az risk demektir.
- İki ajan aynı dosyaya aynı anda yazmaz.
- Kanıtsız "bitti" denmez: çalıştırılan komut ve çıktısı gösterilir.

### Dal ve birleştirme

- Dallar: `a/backend`, `b/mobile`, `c/kutu`.
- `main`'e birleştirme sadece sürüm sonlarında (4., 12., 18. saat) ve birlikte yapılır.
- Birleştirmeden önce kodu **yazandan farklı biri** (başka ekip üyesi veya ayrı bir denetim ajanı) en az bir kez gözden geçirir.
- Çalışan her sürüm etiketlenir: `v0.1`, `v0.2`, `v0.3`, `v1.0-demo`.

### Görev yürütme sırası

1. `docs/TASKS.md` içinden görevi al ve kendine işaretle.
2. Değişecek dosyaları kısaca planla.
3. Küçük adımlarla kodla; her adım sonunda çalışır durumda bırak.
4. Çalıştır ve dene (backend'de `pytest`, uygulamada ekranda).
5. Görevi `TASKS.md` içinde `[x]` yap, kısa not düş.
6. Raporu Türkçe, kısa ve dürüst yaz: ne çalıştı, ne denenmedi.

### Tamamlanma tanımı

- Çalışıyor ve demo akışında elle denendi.
- Sözleşmeye uyuyor.
- Backend'de en az bir olumlu ve bir olumsuz test var.
- `README.md` ile sıfırdan ayağa kalkıyor.

### Kod kuralları

- Python 3.12+, tip ipuçları, `ruff`, `pytest`. Bağımlılıklar `backend/pyproject.toml` içinde, sanal ortam `.venv`.
- TypeScript `strict`. Expo varsayılan yapısı bozulmaz.
- Küçük, tek işi yapan fonksiyonlar.
- Kullanıcıya dönük metin Türkçe, kod tanımlayıcıları İngilizce.
- PowerShell betikleri ASCII yazılır (Türkçe karakter yok).

---

## 2. Claude notları

Yukarıdaki `AGENTS.md` bu proje için bağlayıcı kuralların tamamıdır; mimari kararlar `MIMARI.md` içindedir. Bu dosya sadece Claude'a özgü notları içerir ve teknik karar vermez.

### Claude'a özgü notlar

- **Kimin için çalıştığını bil:** Oturumun başında hangi ekip üyesiyle (A, B veya C) çalıştığını sor ya da dal adından anla (`a/`, `b/`, `c/`). Sadece o kişinin klasörüne yaz.
- **Komut çalıştırma:** Terminal erişimin varsa komutları kendin çalıştır ve çıktıyı kanıt olarak raporla. Yoksa kopyala-yapıştır PowerShell blokları ver ve çıktıyı bekle. Çıktısı görülmeyen komutun sonucu tahmin edilmez.
- **Zamanı gözet:** `docs/TASKS.md` içindeki saat sınırlarına uy. Bir görev planlanan süresinin iki katını aşıyorsa dur, kullanıcıya söyle ve daha basit bir yol öner.
- **Kapsam dışına çıkma:** Kullanıcı `MIMARI.md` §3'te "yetişmeyecek" olan bir şey isterse bunu hatırlat; ısrar ederse önce karar satırı yazılmasını iste.
- **Onay gerektirenler:** Paket kurulumu, dosya silme, `git push`, `main`'e birleştirme.
- **Dürüstlük:** Bir şeyin çalıştığını sadece çalıştırıp gördüğün çıktıyla söyle. Denenmeyen her şeyi raporda açıkça listele.

---

## 3. Mimari ve kapsam

> Tema: **İklim Eylemi** · Süre: **24 saat** · Ekip: **3 kişi**
> Bu belge projenin tek geçerli mimari tanımıdır. Bir kararı değiştirmek için önce §13'e karar kaydı yazılır, sonra bu belge güncellenir. Koda sessizce farklı bir karar gömülmez.
> Yapı, `haci` projesinin mantığından (AGENTS.md, sözleşme önce, görev listesi, yapan ve denetleyenin ayrı olması) türetilmiş, 24 saate sığacak şekilde hafifletilmiştir.

---

### 1. Ürün tek cümlede

Organik atık çöp sahasında çürürken metan üretir. WASTE, organik atığı kaynağında **tartan** akıllı kutu ve bu veriyi işleyen uygulama ile **önlenen emisyonu (kg CO₂e) anlık ve görünür** hale getirir.

**Tek ana metrik:** önlenen CO₂e (kg). Sunumdaki her şey bu sayıya bağlanır.

### 2. Demo senaryosu (jüriye gösterilecek akış)

1. Kutuya organik atık konur (gerçek tartı veya simülatör).
2. Ölçüm backend'e gider, kayıt oluşur.
3. Uygulamada "Bugün X kg organik atık → Y kg CO₂e önlendi" sayısı canlı artar.
4. Kutu doluluğu eşiği geçince "toplama gerekli" uyarısı çıkar.
5. Kullanıcı/işletme özet ekranında haftalık katkısını görür.

Bu 5 adım çalışıyorsa demo başarılıdır. Geri kalan her şey ikincildir.

---

### 3. Kapsam: ne yetişir, ne yetişmez

#### Yetişecekler (24 saat içinde hedef)

| # | Özellik | Not |
|---|---|---|
| Y1 | Ölçüm alma API'si (kutudan ağırlık verisi) | Tek uç, sözleşmeli |
| Y2 | Kutu simülatörü | Donanım olmasa da demo çalışır |
| Y3 | CO₂e hesaplama | Faktör ayar dosyasından gelir |
| Y4 | Doluluk eşiği ve "toplama gerekli" uyarısı | Basit kural |
| Y5 | Mobil uygulama: ana ekran (canlı CO₂e), kutu durumu, haftalık özet | 3 ekran |
| Y6 | Sentetik demo verisi (geçmiş haftalar) | Grafik boş görünmesin |
| Y7 | Sunum ve demo provası | Son 3 saat buna ayrılır |

#### Koşullu (zaman kalırsa)

| # | Özellik | Koşul |
|---|---|---|
| K1 | Gerçek tartı donanımı (yük hücresi + HX711 + ESP32) | K-03: parçalar 0. saatte elde varsa; 12. saatte çalışmıyorsa bırakılır |
| K2 | Çoklu kutu / işletme bazlı liste | Y1–Y6 bittiyse |
| K3 | Basit kullanıcı ayrımı (ev / restoran / yemekhane) | Kimlik doğrulamasız, sadece etiket |

#### Yetişmeyecekler (sunumda "sonraki adım" olarak söylenir, kodlanmaz)

- Organik atık tespiti (görüntü/sensörle tür ayrımı)
- Toplama rotası optimizasyonu
- Kompost/biyogaz tesisi entegrasyonu
- Belediye/kurum paneli
- Ödül veya puan sistemi
- Gerçek kimlik doğrulama, hesap sistemi
- Uygulama mağazası yayını
- Tam güvenlik denetimi, yük testi

---

### 4. Sürüm planı (24 saat)

| Sürüm | Saat | Çıkış ölçütü |
|---|---|---|
| **v0.1 — İskelet** | 0–4 | Repo kurulu, sözleşme (`contracts/openapi.yaml`) donmuş, backend `/health` dönüyor, uygulama açılıyor, simülatör veri gönderiyor |
| **v0.2 — Uçtan uca** | 4–12 | Simülatör → backend → uygulamada canlı CO₂e sayısı. Demo adım 1–3 çalışıyor |
| **v0.3 — Tamamlama** | 12–18 | Doluluk uyarısı, haftalık özet, sentetik geçmiş veri. Demo adım 1–5 çalışıyor. **Kod dondurma: 18. saat** |
| **v1.0-demo** | 18–24 | Yeni özellik yok. Sadece hata düzeltme, arayüz cilası, sunum, 2 tam prova |

Kural: Bir sürümün çıkış ölçütü sağlanmadan sonrakinin işine geçilmez. 18. saatten sonra yeni özellik eklenmez.

---

### 5. Mimari

```
 ┌──────────────────┐      HTTP POST /measurements      ┌────────────────────┐
 │  Kutu             │ ─────────────────────────────────▶ │  Backend            │
 │  - simulator/     │                                    │  FastAPI + SQLite   │
 │  - device/ (ESP32)│                                    │  - ölçüm kaydı      │
 └──────────────────┘                                    │  - CO₂e hesabı      │
                                                          │  - doluluk kuralı   │
                                                          └─────────┬──────────┘
                                                                    │ HTTP GET (polling, 2 sn)
                                                          ┌─────────▼──────────┐
                                                          │  Mobil uygulama     │
                                                          │  Expo (React Native)│
                                                          └────────────────────┘
```

#### Kesin kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Repo | **Tek repo (monorepo)** | 3 kişi ve 24 saat için ayrı repo yönetimi gereksiz yük |
| Backend | Python + FastAPI + SQLite | Hızlı, tek dosya veritabanı, kurulum yok |
| Mobil | Expo (React Native) | Telefonda anında test (Expo Go), web'de de açılır |
| Canlılık | 2 saniyelik polling | WebSocket'e göre daha az hata riski |
| Kutu | Simülatör önce, donanım sonra | Donanım gecikirse demo durmaz; ikisi aynı API'yi kullanır |
| Kimlik | Yok (demo) | Kapsam dışı, §3 |
| Emisyon faktörü | `config/settings.toml` içinde, kaynağıyla birlikte | Jüri sorduğunda kaynak gösterilir |

#### Modül sınırları

- Kutu (simülatör veya cihaz) sadece `POST /measurements` bilir, başka bir şey bilmez.
- Uygulama sadece sözleşmedeki `GET` uçlarını bilir; backend iç yapısına bağlı değildir.
- CO₂e hesabı backend'de tek bir fonksiyondadır (`emissions.py`); uygulama hesap yapmaz, sadece gösterir.

---

### 6. Repo yapısı

```
WASTE/
├── AGENTS.md                 # Tüm AI araçları ve ekip için bağlayıcı kurallar
├── CLAUDE.md                 # @AGENTS.md + Claude'a özgü notlar
├── README.md                 # Kurulum ve çalıştırma (5 dakikada ayağa kalkmalı)
├── MIMARI.md                 # Bu belge
├── contracts/
│   └── openapi.yaml          # API sözleşmesi — v0.1'de donar
├── config/
│   └── settings.toml         # Emisyon faktörü, doluluk eşiği, kutu kapasitesi
├── backend/
│   ├── pyproject.toml
│   ├── src/waste/
│   │   ├── main.py           # FastAPI uygulaması, uçlar
│   │   ├── models.py         # Veri modeli
│   │   ├── db.py             # SQLite erişimi
│   │   ├── emissions.py      # CO₂e hesabı (tek yer)
│   │   └── rules.py          # Doluluk kuralı
│   └── tests/
├── mobile/
│   ├── package.json
│   ├── app/                  # Ekranlar: ana, kutu, özet
│   └── src/api/              # Sözleşmeye göre istemci
├── simulator/
│   └── simulate.py           # Gerçekçi ölçüm akışı üretir
├── device/                   # (K1) ESP32 + HX711 kodu
│   └── waste_bin/waste_bin.ino
├── data/
│   └── seed.py               # Sentetik geçmiş veri
├── docs/
│   ├── TASKS.md              # Kronolojik görev listesi ve sahipleri
│   └── SUNUM.md              # Sunum akışı, konuşma notları, olası jüri soruları
└── scripts/
    └── run-all.ps1           # Backend + simülatör + uygulamayı tek komutla açar
```

---

### 7. API sözleşmesi (özet)

Tam tanım `contracts/openapi.yaml` içindedir. v0.1'den sonra değiştirmek için üç kişinin onayı gerekir.

| Uç | Yöntem | Kullanan | Açıklama |
|---|---|---|---|
| `/health` | GET | herkes | Sağlık kontrolü |
| `/measurements` | POST | kutu | `{ bin_id, weight_kg, timestamp }` |
| `/bins` | GET | uygulama | Kutular, doluluk yüzdesi, `needs_pickup` |
| `/bins/{bin_id}` | GET | uygulama | Tek kutu ayrıntısı |
| `/bins/{bin_id}/pickup` | POST | uygulama | Toplandı: doluluğu sıfırlar |
| `/stats/summary` | GET | uygulama | Bugün / bu hafta: toplam kg, önlenen kg CO₂e |
| `/stats/weekly` | GET | uygulama | Son 7 günün günlük dağılımı (grafik için) |

### 8. Veri modeli

```
Bin:          id, name, type (ev|restoran|yemekhane), capacity_kg
Measurement:  id, bin_id, weight_kg, created_at
```

Doluluk = kutudaki son toplamadan bu yana biriken ağırlık / `capacity_kg`. Eşik `config/settings.toml` içindedir (öneri: %80).

### 9. CO₂e hesabı

```
önlenen_co2e_kg = organik_atık_kg × 0.72
```

- **Faktör: 0,72 kg CO₂e / kg organik atık.** Gıda atığının düzenli depolama yerine kompostlanmasıyla önlenen emisyondur.
- **Kaynak:** US EPA, WARM v16 (Aralık 2023), *Management Practices Chapters*, Exhibit 1-1, "Food Waste" satırı: düzenli depolama +0,50, kompost −0,15 MTCO₂E/short ton. Fark 0,65 MTCO₂E/short ton; 1 short ton = 907,185 kg → 0,7165 ≈ **0,72**.
  https://www.epa.gov/system/files/documents/2024-01/warm_management_practices_v16_dec.pdf
- **Jüriye söylenecek sınırlama:** Değer ABD ortalamasıdır ve ABD düzenli depolama alanlarındaki gaz toplamayı varsayar. Gaz toplama oranı daha düşük olan sahalarda gerçek fayda daha yüksek olabilir; bu nedenle 0,72 **temkinli** bir tahmindir.
- Değer `config/settings.toml` içindedir, kodda sabit yazılmaz.
- Geri kazanım yolu olarak **kompost** varsayılmıştır (karar K-02).

---

### 10. Ekip ve iş bölümü (3 kişi)

| Kişi | Alan | Sahip olduğu klasörler | v0.1 | v0.2 | v0.3 | v1.0-demo |
|---|---|---|---|---|---|---|
| **A — Backend** | API, veri, hesap | `backend/`, `contracts/`, `config/` | Sözleşme + iskelet | Ölçüm, CO₂e, özet uçları | Doluluk kuralı, testler | Hata düzeltme |
| **B — Mobil** | Uygulama | `mobile/` | Expo iskelet, sahte veri ile ekranlar | Gerçek API'ye bağlama | Özet grafiği, cila | Arayüz cilası |
| **C — Kutu + Sunum** | Simülatör, donanım, sunum | `simulator/`, `device/`, `data/`, `docs/SUNUM.md` | Simülatör | Seed verisi, (K1) donanım | Sunum taslağı | Sunum + prova yönetimi |

Kurallar:

- Herkes **kendi klasöründe** yazar. Başkasının klasörüne değişiklik o kişiye sorularak yapılır.
- Her kişi kendi dalında çalışır: `a/backend`, `b/mobile`, `c/kutu`. `main`'e birleştirme her sürüm sonunda birlikte yapılır.
- Sözleşme (`contracts/openapi.yaml`) A'nındır ama değişikliği üçü birlikte onaylar.
- B, backend hazır olmadan **sözleşmeye göre sahte veriyle** çalışır; beklemez.

### 11. AI ajanlarıyla çalışma kuralları (haci mantığı, hafif)

- `AGENTS.md` her AI aracı için bağlayıcıdır; `CLAUDE.md` onu içe aktarır, farklı karar veremez.
- Her kişinin AI aracı sadece o kişinin klasöründe ve dalında yazar. İki ajan aynı dosyaya aynı anda yazmaz.
- **Yapan ile denetleyen farklıdır:** Bir kişinin AI ile yazdığı kod, birleştirmeden önce başka bir kişi (veya ayrı bir denetim ajanı, ör. Codex) tarafından en az bir kez gözden geçirilir.
- Kanıtsız "bitti" denmez: çalıştırılan komut ve çıktısı ile söylenir.
- Sır (API anahtarı, parola, Wi-Fi şifresi) repoya ve commit'e girmez. ESP32 Wi-Fi bilgisi `device/secrets.h` içinde tutulur ve `.gitignore`'dadır.
- Hackathonda kaldırılanlar: sprint kapıları, iki turluk güvenlik denetimi, görev başına PR, UAT raporları.

### 12. Tamamlanma tanımı (hackathon)

Bir özellik şunlar sağlanınca bitmiştir:

- Çalışıyor ve demo akışında elle denendi.
- Sözleşmeye uyuyor.
- Backend tarafında en az bir olumlu ve bir olumsuz test var.
- `README.md` ile sıfırdan ayağa kaldırılabiliyor.

### 13. Karar kaydı

| Tarih | Karar | Kim |
|---|---|---|
| 2026-12-19 | K-01: Tek repo, FastAPI + SQLite + Expo, simülatör önce | Claude (öneri), ekip onayı bekliyor |
| 2026-12-19 | K-02: Geri kazanım yolu kompost; emisyon faktörü 0,72 kg CO₂e/kg (EPA WARM v16) | Claude |
| 2026-12-19 | K-03: Demo simülatörle yapılır. Donanım sadece parçalar 0. saatte elde ise denenir; 12. saatte çalışmıyorsa bırakılır | Claude |

### 14. Riskler

| Risk | Etki | Önlem |
|---|---|---|
| Donanım çalışmaz | Demo adım 1 gerçek değil | Simülatör her zaman hazır; sunumda donanım "prototip" olarak gösterilir |
| Salon Wi-Fi'si kötü | Uygulama backend'e bağlanamaz | Telefon hotspot'u; yedek olarak uygulamanın web sürümü dizüstünde |
| Emisyon faktörü kaynaksız | Jüri güvenilirliği sorgular | §9, kaynak bulunmadan sunuma girmez |
| Son saatlerde kırılma | Demo çöker | 18. saatte kod dondurma; çalışan son sürüm `v0.3` etiketiyle işaretlenir |
| Yorgunluk | Hata artar | Dönüşümlü 2'şer saat dinlenme, sunum yapacak kişi son 6 saatte dinlenmiş olmalı |

### 15. Açık sorular

Yok. Kararlar §13'te. Ekip K-01'e itiraz ederse 0. saatte değiştirilir, sonra değiştirilmez.

---

## 4. 24 saatlik görev listesi

Saatler hackathon başlangıcından itibaren sayılır (S0 = başlangıç). Her görevin sahibi A (backend), B (mobil) veya C (kutu + sunum).
Görevi alan `[ ]` yerine `[~]`, bitiren `[x]` yazar. Planlanan sürenin iki katını aşan görev ekibe söylenir.

---

### S0–S1 · Başlangıç (üçü birlikte)

- [ ] **T-00** (hepsi, 20 dk) `MIMARI.md` ve `AGENTS.md` okunur. K-01 kararına itiraz varsa şimdi konuşulur; sonra değişmez.
- [ ] **T-01** (A, 15 dk) Repo açılır, `main` + üç dal oluşturulur, `.gitignore` (`.venv`, `node_modules`, `.env`, `device/secrets.h`, `*.db`).
- [ ] **T-02** (C, 10 dk) Donanım kontrolü: yük hücresi, HX711, ESP32 ve kablolar elde mi? **Hayır ise K1 iptal**, C sadece simülatöre odaklanır.
- [ ] **T-03** (hepsi, 15 dk) `contracts/openapi.yaml` birlikte gözden geçirilir ve **dondurulur**.

### S1–S4 · v0.1 İskelet

**A**
- [ ] **T-10** `backend/` iskeleti: FastAPI, `/health`, SQLite bağlantısı, `settings.toml` okuma.
- [ ] **T-11** `Bin` ve `Measurement` tabloları, başlangıçta 3 demo kutusu (ev, restoran, yemekhane).
- [ ] **T-12** `POST /measurements` (doğrulama: `weight_kg > 0`, bilinen `bin_id`).

**B**
- [ ] **T-20** Expo projesi, sekmeli gezinme: Ana / Kutular / Özet.
- [ ] **T-21** `src/api/` istemcisi sözleşmeye göre yazılır; şimdilik sahte veri döner.
- [ ] **T-22** Ana ekran taslağı: büyük CO₂e sayacı, bugünkü kg.

**C**
- [ ] **T-30** `simulator/simulate.py`: 3 kutu için birkaç saniyede bir gerçekçi ağırlık (0,1–1,5 kg) gönderir. Hız ayarlanabilir (`--hizli` demo için).
- [ ] **T-31** `docs/SUNUM.md` üzerinden sunum iskeleti (slayt başlıkları).

**Sürüm sonu (S4, birlikte, 20 dk)**
- [ ] **T-40** Birleştirme, `v0.1` etiketi. Kontrol: simülatör → `/measurements` 201 dönüyor; uygulama açılıyor.

### S4–S12 · v0.2 Uçtan uca

**A**
- [ ] **T-50** `emissions.py`: `kg × faktör`; birim testi (0 kg, normal, negatif ret).
- [ ] **T-51** `GET /stats/summary` (bugün ve bu hafta: kg, CO₂e).
- [ ] **T-52** `GET /bins` ve `GET /bins/{id}` (doluluk yüzdesi henüz basit).
- [ ] **T-53** CORS açık (uygulamanın web sürümü için).

**B**
- [ ] **T-60** İstemci gerçek backend'e bağlanır; adres ayardan gelir (dizüstü IP'si).
- [ ] **T-61** Ana ekran 2 saniyede bir `/stats/summary` çeker; sayı artınca kısa animasyon.
- [ ] **T-62** Kutular ekranı: liste, doluluk çubuğu.

**C**
- [ ] **T-70** `data/seed.py`: son 7 gün için sentetik ölçümler (grafik boş görünmesin).
- [ ] **T-71** (K1, sadece T-02 evet ise) ESP32 + HX711 kalibrasyonu, Wi-Fi ile `POST /measurements`. **S12'de çalışmıyorsa bırakılır.**
- [ ] **T-72** Sunum metni ilk taslak: problem → çözüm → demo → etki.

**Dinlenme:** S8–S10 arasında C, S10–S12 arasında B 1,5 saat uyur. A, S12 sonrasında dinlenir.

**Sürüm sonu (S12, birlikte, 30 dk)**
- [ ] **T-80** Birleştirme, `v0.2` etiketi. Kontrol: demo adım 1–3 (atık → kayıt → uygulamada sayı artıyor).

### S12–S18 · v0.3 Tamamlama

**A**
- [ ] **T-90** `rules.py`: doluluk eşiği (`settings.toml`), `needs_pickup` alanı.
- [ ] **T-91** `POST /bins/{id}/pickup`: toplama sonrası doluluğu sıfırlar (demo için).
- [ ] **T-92** `GET /stats/weekly`.
- [ ] **T-93** Olumsuz testler: bilinmeyen kutu 404, hatalı ağırlık 422.

**B**
- [ ] **T-100** Kutu kartında "Toplama gerekli" uyarısı ve "Toplandı" düğmesi.
- [ ] **T-101** Özet ekranı: 7 günlük çubuk grafik, haftalık toplam CO₂e.
- [ ] **T-102** CO₂e her yerde kg olarak gösterilir. Kaynaksız eşdeğerlik ("X ağaç", "X km araç") eklenmez.

**C**
- [ ] **T-110** `scripts/run-all.ps1`: backend + seed + simülatör tek komutla.
- [ ] **T-111** Sunum slaytları ve demo senaryosu son hali.
- [ ] **T-112** Yedek: demo akışının ekran kaydı (canlı demo çökerse bu oynatılır).

**Dinlenme:** A, S13–S15 arasında uyur.

**Sürüm sonu (S18, birlikte, 30 dk) — KOD DONDURMA**
- [ ] **T-120** Birleştirme, `v0.3` etiketi. Kontrol: demo adım 1–5. Bundan sonra yeni özellik yok.

### S18–S24 · v1.0-demo

- [ ] **T-130** (A, B) Sadece hata düzeltme ve arayüz cilası. Her düzeltme sonrası demo akışı baştan denenir.
- [ ] **T-131** (C) README'yi sıfırdan kurulumla dener (temiz klasörde).
- [ ] **T-132** (hepsi) **Prova 1** (S20): süre tutulur, jüri sorularına cevap verilir.
- [ ] **T-133** (hepsi) Provadan çıkan düzeltmeler.
- [ ] **T-134** (hepsi) **Prova 2** (S22).
- [ ] **T-135** (hepsi) `v1.0-demo` etiketi. Telefon şarjı, hotspot, yedek video hazır.

**Dinlenme:** Sunumu yapacak kişi S19–S21 arasında uyur.

---

### Zaman kalırsa (sadece kendi görevi bitmişse)

- K2: Çoklu kutu listesi ve kutu türüne göre filtre (B)
- K3: Ev / restoran / yemekhane özetini ayrı gösterme (A + B)

### Kesinlikle yapılmayacaklar

`MIMARI.md` §3 "Yetişmeyecekler" listesi. İstenirse cevap: "sunumda sonraki adım olarak söylüyoruz".

---

## 5. API sözleşmesi

Dosya karşılığı: `contracts/openapi.yaml`. v0.1'de donar.

```yaml
openapi: 3.1.0
info:
  title: WASTE API
  version: 0.1.0
  description: >
    WASTE hackathon API sozlesmesi. v0.1'de donar; degisiklik icin uc kisinin onayi gerekir.
    Agirlik birimi kg, emisyon birimi kg CO2e. Zaman damgalari ISO 8601 (UTC).
servers:
  - url: http://localhost:8000
paths:
  /health:
    get:
      summary: Saglik kontrolu
      responses:
        "200":
          description: Calisiyor
          content:
            application/json:
              schema:
                type: object
                required: [status]
                properties:
                  status: { type: string, const: ok }
  /measurements:
    post:
      summary: Kutudan olcum gonderir (simulator veya cihaz)
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: "#/components/schemas/MeasurementIn" }
      responses:
        "201":
          description: Kaydedildi
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Measurement" }
        "404": { description: Bilinmeyen bin_id }
        "422": { description: Gecersiz veri (or. weight_kg <= 0) }
  /bins:
    get:
      summary: Tum kutular ve doluluk durumu
      responses:
        "200":
          description: Kutu listesi
          content:
            application/json:
              schema:
                type: array
                items: { $ref: "#/components/schemas/Bin" }
  /bins/{bin_id}:
    get:
      summary: Tek kutu
      parameters:
        - { name: bin_id, in: path, required: true, schema: { type: string } }
      responses:
        "200":
          description: Kutu
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Bin" }
        "404": { description: Bulunamadi }
  /bins/{bin_id}/pickup:
    post:
      summary: Kutu toplandi; doluluk sifirlanir
      parameters:
        - { name: bin_id, in: path, required: true, schema: { type: string } }
      responses:
        "200":
          description: Guncel kutu
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Bin" }
        "404": { description: Bulunamadi }
  /stats/summary:
    get:
      summary: Bugun ve bu hafta toplamlari
      responses:
        "200":
          description: Ozet
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Summary" }
  /stats/weekly:
    get:
      summary: Son 7 gunun gunluk dagilimi
      responses:
        "200":
          description: 7 elemanli liste, eskiden yeniye
          content:
            application/json:
              schema:
                type: array
                items: { $ref: "#/components/schemas/DailyStat" }
components:
  schemas:
    MeasurementIn:
      type: object
      required: [bin_id, weight_kg]
      properties:
        bin_id: { type: string, examples: [restoran-1] }
        weight_kg: { type: number, exclusiveMinimum: 0, maximum: 50 }
        timestamp:
          type: string
          format: date-time
          description: Verilmezse sunucu zamani kullanilir
    Measurement:
      type: object
      required: [id, bin_id, weight_kg, co2e_kg, created_at]
      properties:
        id: { type: integer }
        bin_id: { type: string }
        weight_kg: { type: number }
        co2e_kg: { type: number, description: Bu olcumun onledigi emisyon }
        created_at: { type: string, format: date-time }
    Bin:
      type: object
      required: [id, name, type, capacity_kg, current_kg, fill_percent, needs_pickup]
      properties:
        id: { type: string }
        name: { type: string }
        type: { type: string, enum: [ev, restoran, yemekhane] }
        capacity_kg: { type: number }
        current_kg: { type: number, description: Son toplamadan beri biriken }
        fill_percent: { type: number, minimum: 0 }
        needs_pickup: { type: boolean }
    Summary:
      type: object
      required: [today_kg, today_co2e_kg, week_kg, week_co2e_kg, emission_factor, factor_source]
      properties:
        today_kg: { type: number }
        today_co2e_kg: { type: number }
        week_kg: { type: number }
        week_co2e_kg: { type: number }
        emission_factor: { type: number }
        factor_source: { type: string }
    DailyStat:
      type: object
      required: [date, kg, co2e_kg]
      properties:
        date: { type: string, format: date }
        kg: { type: number }
        co2e_kg: { type: number }
```

---

## 6. Ayarlar

Dosya karşılığı: `config/settings.toml`.

```toml
# WASTE ayarlari. Davranis koddan degil bu dosyadan gelir.

[emissions]
# kg CO2e / kg organik atik: duzenli depolama yerine kompost.
# EPA WARM v16 (Aralik 2023), Exhibit 1-1, Food Waste: landfill +0.50, compost -0.15 MTCO2E/short ton
# fark 0.65 MTCO2E/short ton / 0.907185 = 0.7165
factor = 0.72
source = "US EPA WARM v16 (2023), Food Waste: landfill vs compost"
source_url = "https://www.epa.gov/system/files/documents/2024-01/warm_management_practices_v16_dec.pdf"

[rules]
pickup_threshold_percent = 80

[[bins]]
id = "ev-1"
name = "Ev"
type = "ev"
capacity_kg = 5.0

[[bins]]
id = "restoran-1"
name = "Restoran"
type = "restoran"
capacity_kg = 25.0

[[bins]]
id = "yemekhane-1"
name = "Yemekhane"
type = "yemekhane"
capacity_kg = 40.0

[server]
host = "0.0.0.0"
port = 8000
database = "waste.db"
```

---

## 7. Kurulum ve çalıştırma

Organik atığı kaynağında tartan akıllı kutu ve uygulama. Önlenen emisyonu (kg CO₂e) anlık gösterir.
İklim Eylemi hackathonu, 24 saat, 3 kişi.

**Önce oku:** `AGENTS.md` (kurallar) → `MIMARI.md` (mimari ve kapsam) → `docs/TASKS.md` (görevler).

### Gereksinimler

- Python 3.12+
- Node.js LTS
- Telefonda Expo Go (veya uygulamanın web sürümü)

### Çalıştırma

> Bu bölüm v0.1 sonunda (S4) A ve B tarafından gerçek komutlarla doldurulur ve T-131'de temiz klasörde denenir.

```powershell
# Hepsi birden (T-110 ile gelecek)
.\scripts\run-all.ps1
```

Tek tek:

```powershell
# 1) Backend (A)
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e .
uvicorn waste.main:app --host 0.0.0.0 --port 8000

# 2) Sentetik geçmiş veri (C)
python data\seed.py

# 3) Kutu simülatörü (C)
python simulator\simulate.py --hizli

# 4) Mobil uygulama (B)
cd mobile
npm install
npx expo start
```

Telefon ve dizüstü aynı ağda olmalı. Uygulamadaki backend adresi dizüstünün yerel IP'sidir.

### Klasörler

| Klasör | İçerik | Sahip |
|---|---|---|
| `backend/` | FastAPI + SQLite | A |
| `contracts/` | API sözleşmesi | A |
| `config/` | Ayarlar (emisyon faktörü, eşik, kutular) | A |
| `mobile/` | Expo uygulaması | B |
| `simulator/` | Kutu simülatörü | C |
| `device/` | ESP32 + HX711 (koşullu) | C |
| `data/` | Sentetik veri | C |
| `docs/` | Görevler, sunum | Ortak / C |

### Emisyon faktörü

0,72 kg CO₂e / kg organik atık (düzenli depolama yerine kompost). Kaynak ve sınırlamalar: `MIMARI.md` §9.

---

## 8. Sunum ve demo

Sahip: C. Süre hedefi: **5 dakika sunum + demo** (jüri süresi farklıysa orantılı kısaltılır).

### Akış

| # | Bölüm | Süre | İçerik |
|---|---|---|---|
| 1 | Problem | 45 sn | Organik atık çöp sahasında oksijensiz çürür ve metan üretir. Evlerde, restoranlarda ve yemekhanelerde bu atık ayrılmadan çöpe gidiyor. |
| 2 | Çözüm | 45 sn | WASTE: organik atığı kaynağında tartan akıllı kutu + uygulama. Her kilogramın önlediği emisyon anında görünür. |
| 3 | Canlı demo | 2 dk | Aşağıdaki demo senaryosu |
| 4 | Etki | 45 sn | Tek metrik: önlenen kg CO₂e. Hesabın kaynağı (EPA WARM v16). |
| 5 | Sonraki adımlar | 30 sn | Organik tespiti, toplama rotası, kompost tesisi entegrasyonu, belediye paneli |
| 6 | Kapanış | 15 sn | Tek cümle: "Organik atığı çöpten çıkarıp ölçülebilir bir iklim eylemine dönüştürüyoruz." |

### Demo senaryosu

1. Uygulama ana ekranı açık: bugünkü CO₂e sayacı görünür.
2. Kutuya atık konur (gerçek tartı) **veya** simülatör hızlı modda çalıştırılır.
3. Sayaç canlı artar: "+0,8 kg atık → +0,58 kg CO₂e".
4. Kutular ekranında restoran kutusu eşiği geçer, "Toplama gerekli" uyarısı çıkar.
5. "Toplandı" düğmesine basılır, doluluk sıfırlanır.
6. Özet ekranında haftalık grafik ve toplam gösterilir.

### Yedek planlar

- Wi-Fi yoksa: telefon hotspot'u.
- Telefon bağlanamazsa: uygulamanın web sürümü dizüstünde.
- Her şey çökerse: T-112 ekran kaydı oynatılır.

### Olası jüri soruları

| Soru | Cevap |
|---|---|
| 0,72 nereden geliyor? | EPA WARM v16, gıda atığı: düzenli depolama ile kompost arasındaki fark (0,65 MTCO₂E/short ton). ABD ortalamasıdır, temkinli bir tahmindir. |
| Kutu atığın organik olduğunu nasıl biliyor? | Şu an bilmiyor; organik atık kutusu ayrı ve kullanıcı ayrıştırıyor. Tür tespiti sonraki adım. |
| Toplanan atık nereye gidiyor? | Hedefimiz kompost. Tesis entegrasyonu sonraki adım. |
| Neden kullanıcı bunu kullansın? | Katkısını somut bir sayıyla görüyor. İşletmeler için sürdürülebilirlik raporuna doğrudan veri. |
| Donanım maliyeti? | Yük hücresi + HX711 + ESP32 düşük maliyetli hazır parçalardır. (Fiyat söylenecekse güncel fiyat önceden kontrol edilir.) |
| Ölçeklenir mi? | Kutu sadece tek bir API ucuna veri gönderiyor; kutu sayısı artınca mimari değişmiyor. |

### Söylenmeyecekler

- Ölçülmemiş saha sonucu ("şu kadar ton azalttık" gibi).
- Kaynaksız eşdeğerlik ("şu kadar ağaç" gibi).
