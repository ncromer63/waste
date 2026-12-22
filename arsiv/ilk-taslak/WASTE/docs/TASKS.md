# TASKS.md — 24 saatlik görev listesi

Saatler hackathon başlangıcından itibaren sayılır (S0 = başlangıç). Her görevin sahibi A (backend), B (mobil) veya C (kutu + sunum).
Görevi alan `[ ]` yerine `[~]`, bitiren `[x]` yazar. Planlanan sürenin iki katını aşan görev ekibe söylenir.

---

## S0–S1 · Başlangıç (üçü birlikte)

- [ ] **T-00** (hepsi, 20 dk) `MIMARI.md` ve `AGENTS.md` okunur. K-01 kararına itiraz varsa şimdi konuşulur; sonra değişmez.
- [ ] **T-01** (A, 15 dk) Repo açılır, `main` + üç dal oluşturulur, `.gitignore` (`.venv`, `node_modules`, `.env`, `device/secrets.h`, `*.db`).
- [ ] **T-02** (C, 10 dk) Donanım kontrolü: yük hücresi, HX711, ESP32 ve kablolar elde mi? **Hayır ise K1 iptal**, C sadece simülatöre odaklanır.
- [ ] **T-03** (hepsi, 15 dk) `contracts/openapi.yaml` birlikte gözden geçirilir ve **dondurulur**.

## S1–S4 · v0.1 İskelet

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

## S4–S12 · v0.2 Uçtan uca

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

## S12–S18 · v0.3 Tamamlama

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

## S18–S24 · v1.0-demo

- [ ] **T-130** (A, B) Sadece hata düzeltme ve arayüz cilası. Her düzeltme sonrası demo akışı baştan denenir.
- [ ] **T-131** (C) README'yi sıfırdan kurulumla dener (temiz klasörde).
- [ ] **T-132** (hepsi) **Prova 1** (S20): süre tutulur, jüri sorularına cevap verilir.
- [ ] **T-133** (hepsi) Provadan çıkan düzeltmeler.
- [ ] **T-134** (hepsi) **Prova 2** (S22).
- [ ] **T-135** (hepsi) `v1.0-demo` etiketi. Telefon şarjı, hotspot, yedek video hazır.

**Dinlenme:** Sunumu yapacak kişi S19–S21 arasında uyur.

---

## Zaman kalırsa (sadece kendi görevi bitmişse)

- K2: Çoklu kutu listesi ve kutu türüne göre filtre (B)
- K3: Ev / restoran / yemekhane özetini ayrı gösterme (A + B)

## Kesinlikle yapılmayacaklar

`MIMARI.md` §3 "Yetişmeyecekler" listesi. İstenirse cevap: "sunumda sonraki adım olarak söylüyoruz".
