# WASTE — Proje, Repo ve Mimari Belgesi (Hackathon sürümü)

> Tema: **İklim Eylemi** · Süre: **24 saat** · Ekip: **3 kişi**
> Bu belge projenin tek geçerli mimari tanımıdır. Bir kararı değiştirmek için önce §13'e karar kaydı yazılır, sonra bu belge güncellenir. Koda sessizce farklı bir karar gömülmez.
> Yapı, `haci` projesinin mantığından (AGENTS.md, sözleşme önce, görev listesi, yapan ve denetleyenin ayrı olması) türetilmiş, 24 saate sığacak şekilde hafifletilmiştir.

---

## 1. Ürün tek cümlede

Organik atık çöp sahasında çürürken metan üretir. WASTE, organik atığı kaynağında **tartan** akıllı kutu ve bu veriyi işleyen uygulama ile **önlenen emisyonu (kg CO₂e) anlık ve görünür** hale getirir.

**Tek ana metrik:** önlenen CO₂e (kg). Sunumdaki her şey bu sayıya bağlanır.

## 2. Demo senaryosu (jüriye gösterilecek akış)

1. Kutuya organik atık konur (gerçek tartı veya simülatör).
2. Ölçüm backend'e gider, kayıt oluşur.
3. Uygulamada "Bugün X kg organik atık → Y kg CO₂e önlendi" sayısı canlı artar.
4. Kutu doluluğu eşiği geçince "toplama gerekli" uyarısı çıkar.
5. Kullanıcı/işletme özet ekranında haftalık katkısını görür.

Bu 5 adım çalışıyorsa demo başarılıdır. Geri kalan her şey ikincildir.

---

## 3. Kapsam: ne yetişir, ne yetişmez

### Yetişecekler (24 saat içinde hedef)

| # | Özellik | Not |
|---|---|---|
| Y1 | Ölçüm alma API'si (kutudan ağırlık verisi) | Tek uç, sözleşmeli |
| Y2 | Kutu simülatörü | Donanım olmasa da demo çalışır |
| Y3 | CO₂e hesaplama | Faktör ayar dosyasından gelir |
| Y4 | Doluluk eşiği ve "toplama gerekli" uyarısı | Basit kural |
| Y5 | Mobil uygulama: ana ekran (canlı CO₂e), kutu durumu, haftalık özet | 3 ekran |
| Y6 | Sentetik demo verisi (geçmiş haftalar) | Grafik boş görünmesin |
| Y7 | Sunum ve demo provası | Son 3 saat buna ayrılır |

### Koşullu (zaman kalırsa)

| # | Özellik | Koşul |
|---|---|---|
| K1 | Gerçek tartı donanımı (yük hücresi + HX711 + ESP32) | K-03: parçalar 0. saatte elde varsa; 12. saatte çalışmıyorsa bırakılır |
| K2 | Çoklu kutu / işletme bazlı liste | Y1–Y6 bittiyse |
| K3 | Basit kullanıcı ayrımı (ev / restoran / yemekhane) | Kimlik doğrulamasız, sadece etiket |

### Yetişmeyecekler (sunumda "sonraki adım" olarak söylenir, kodlanmaz)

- Organik atık tespiti (görüntü/sensörle tür ayrımı)
- Toplama rotası optimizasyonu
- Kompost/biyogaz tesisi entegrasyonu
- Belediye/kurum paneli
- Ödül veya puan sistemi
- Gerçek kimlik doğrulama, hesap sistemi
- Uygulama mağazası yayını
- Tam güvenlik denetimi, yük testi

---

## 4. Sürüm planı (24 saat)

| Sürüm | Saat | Çıkış ölçütü |
|---|---|---|
| **v0.1 — İskelet** | 0–4 | Repo kurulu, sözleşme (`contracts/openapi.yaml`) donmuş, backend `/health` dönüyor, uygulama açılıyor, simülatör veri gönderiyor |
| **v0.2 — Uçtan uca** | 4–12 | Simülatör → backend → uygulamada canlı CO₂e sayısı. Demo adım 1–3 çalışıyor |
| **v0.3 — Tamamlama** | 12–18 | Doluluk uyarısı, haftalık özet, sentetik geçmiş veri. Demo adım 1–5 çalışıyor. **Kod dondurma: 18. saat** |
| **v1.0-demo** | 18–24 | Yeni özellik yok. Sadece hata düzeltme, arayüz cilası, sunum, 2 tam prova |

Kural: Bir sürümün çıkış ölçütü sağlanmadan sonrakinin işine geçilmez. 18. saatten sonra yeni özellik eklenmez.

---

## 5. Mimari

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

### Kesin kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Repo | **Tek repo (monorepo)** | 3 kişi ve 24 saat için ayrı repo yönetimi gereksiz yük |
| Backend | Python + FastAPI + SQLite | Hızlı, tek dosya veritabanı, kurulum yok |
| Mobil | Expo (React Native) | Telefonda anında test (Expo Go), web'de de açılır |
| Canlılık | 2 saniyelik polling | WebSocket'e göre daha az hata riski |
| Kutu | Simülatör önce, donanım sonra | Donanım gecikirse demo durmaz; ikisi aynı API'yi kullanır |
| Kimlik | Yok (demo) | Kapsam dışı, §3 |
| Emisyon faktörü | `config/settings.toml` içinde, kaynağıyla birlikte | Jüri sorduğunda kaynak gösterilir |

### Modül sınırları

- Kutu (simülatör veya cihaz) sadece `POST /measurements` bilir, başka bir şey bilmez.
- Uygulama sadece sözleşmedeki `GET` uçlarını bilir; backend iç yapısına bağlı değildir.
- CO₂e hesabı backend'de tek bir fonksiyondadır (`emissions.py`); uygulama hesap yapmaz, sadece gösterir.

---

## 6. Repo yapısı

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

## 7. API sözleşmesi (özet)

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

## 8. Veri modeli

```
Bin:          id, name, type (ev|restoran|yemekhane), capacity_kg
Measurement:  id, bin_id, weight_kg, created_at
```

Doluluk = kutudaki son toplamadan bu yana biriken ağırlık / `capacity_kg`. Eşik `config/settings.toml` içindedir (öneri: %80).

## 9. CO₂e hesabı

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

## 10. Ekip ve iş bölümü (3 kişi)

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

## 11. AI ajanlarıyla çalışma kuralları (haci mantığı, hafif)

- `AGENTS.md` her AI aracı için bağlayıcıdır; `CLAUDE.md` onu içe aktarır, farklı karar veremez.
- Her kişinin AI aracı sadece o kişinin klasöründe ve dalında yazar. İki ajan aynı dosyaya aynı anda yazmaz.
- **Yapan ile denetleyen farklıdır:** Bir kişinin AI ile yazdığı kod, birleştirmeden önce başka bir kişi (veya ayrı bir denetim ajanı, ör. Codex) tarafından en az bir kez gözden geçirilir.
- Kanıtsız "bitti" denmez: çalıştırılan komut ve çıktısı ile söylenir.
- Sır (API anahtarı, parola, Wi-Fi şifresi) repoya ve commit'e girmez. ESP32 Wi-Fi bilgisi `device/secrets.h` içinde tutulur ve `.gitignore`'dadır.
- Hackathonda kaldırılanlar: sprint kapıları, iki turluk güvenlik denetimi, görev başına PR, UAT raporları.

## 12. Tamamlanma tanımı (hackathon)

Bir özellik şunlar sağlanınca bitmiştir:

- Çalışıyor ve demo akışında elle denendi.
- Sözleşmeye uyuyor.
- Backend tarafında en az bir olumlu ve bir olumsuz test var.
- `README.md` ile sıfırdan ayağa kaldırılabiliyor.

## 13. Karar kaydı

| Tarih | Karar | Kim |
|---|---|---|
| 2026-12-19 | K-01: Tek repo, FastAPI + SQLite + Expo, simülatör önce | Claude (öneri), ekip onayı bekliyor |
| 2026-12-19 | K-02: Geri kazanım yolu kompost; emisyon faktörü 0,72 kg CO₂e/kg (EPA WARM v16) | Claude |
| 2026-12-19 | K-03: Demo simülatörle yapılır. Donanım sadece parçalar 0. saatte elde ise denenir; 12. saatte çalışmıyorsa bırakılır | Claude |

## 14. Riskler

| Risk | Etki | Önlem |
|---|---|---|
| Donanım çalışmaz | Demo adım 1 gerçek değil | Simülatör her zaman hazır; sunumda donanım "prototip" olarak gösterilir |
| Salon Wi-Fi'si kötü | Uygulama backend'e bağlanamaz | Telefon hotspot'u; yedek olarak uygulamanın web sürümü dizüstünde |
| Emisyon faktörü kaynaksız | Jüri güvenilirliği sorgular | §9, kaynak bulunmadan sunuma girmez |
| Son saatlerde kırılma | Demo çöker | 18. saatte kod dondurma; çalışan son sürüm `v0.3` etiketiyle işaretlenir |
| Yorgunluk | Hata artar | Dönüşümlü 2'şer saat dinlenme, sunum yapacak kişi son 6 saatte dinlenmiş olmalı |

## 15. Açık sorular

Yok. Kararlar §13'te. Ekip K-01'e itiraz ederse 0. saatte değiştirilir, sonra değiştirilmez.
