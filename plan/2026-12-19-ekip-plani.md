# WASTE Hackathon Ekip Planı (2026-12-19)

- **Süre ve Ekip:** 24 saat (S0–S24), 3 kişi
- **Roller:** A = backend + yönetim | B = frontend | C = engine + entegrasyon + sunum
- **Repolar:** `waste-backend` (A, C) | `waste-frontend` (B) | `waste-management` (ortak)
- **Dinlenme:** C (S5–S7) | B (S9–S11) | A (S13–S15)
- **Durum (2026-12-19):** V0 başladı; G0'da açık maddeler: frontend açılış (B), sözleşme dondurma (A, B, C), yarışma kuralı teyidi. V1, A kararıyla istisna olarak başladı; A'nın V1 görevleri (T-10..T-15) tamamlandı (backend tamamlandı, 76 test yeşil).

## 1. Saat Çizelgesi

| Saat | Sürüm | A | B | C | Birleştirme/Kapı |
| --- | --- | --- | --- | --- | --- |
| S0–S2 | V0 İskelet (`v0.0.0`) | Sözleşme dondurma, yarışma kuralı teyidi | Frontend açılış, sözleşme dondurma | Sözleşme dondurma | **S2** birleştirme (`v0.0.0`); G0 kapısı |
| S2–S7 | V1 Teslim Zinciri (`v0.1.0`) | T-10..T-15 *(tamamlandı, 76 test yeşil)* | T-20..T-24 | T-30, T-31, T-32 (P1); **Dinlenme: S5–S7** | **S7** birleştirme (`v0.1.0`) |
| S7–S12 | V2 Engine (`v0.2.0`) | T-40, T-41 | T-50..T-52; **Dinlenme: S9–S11** | T-60..T-62 | **S12** birleştirme (`v0.2.0`) |
| S12–S17 | V3 Yönetim Paneli (`v0.3.0`) | T-70, T-71 (P1), T-72 (P1); **Dinlenme: S13–S15** | T-80, T-81, T-82 (P1) | T-90 | **S17** birleştirme (`v0.3.0`); **yeni özellik kapanır** |
| S17–S20 | V4 Kararlı (`v0.4.0-rc`) | T-95 | T-95 | T-96, T-97, T-98 | **S20** birleştirme (`v0.4.0-rc`); **kod donar** |
| S20–S24 | Teslim (`v0.4.0`) | Prova (S21, S23) ve teslim | Prova (S21, S23) ve teslim | Prova (S21, S23) ve teslim | `v0.4.0` etiketi; **prova S21 ve S23** |

## 2. Kişi Başına Görev Listesi

### A (Backend + Yönetim | `waste-backend`, `waste-management` | Dinlenme: S13–S15)

**V1 — Backend tamamlandı, 76 test yeşil**
- [x] T-10 auth
- [x] T-11 rol/sahiplik
- [x] T-12 atık türü/nokta uçları
- [x] T-13 teslim uçları
- [x] T-14 görevli doğrula/reddet
- [x] T-15 yalnız PENDING değişir (409)

**V2**
- [ ] T-40 doğrulama transaction
- [ ] T-41 özet uçları

**V3**
- [ ] T-70 dashboard
- [ ] T-71 (P1) öncelik
- [ ] T-72 (P1) tartı uçları

**V4**
- [ ] T-95 hata düzeltme

### B (Frontend | `waste-frontend`, `waste-management` | Dinlenme: S9–S11)

**V1**
- [ ] T-20 giriş/kayıt
- [ ] T-21 teslim formu
- [ ] T-22 görevli paneli
- [ ] T-23 boş/yükleniyor/hata
- [ ] T-24 KVKK sayfası

**V2**
- [ ] T-50 ana sayfa CO2e
- [ ] T-51 tahmini puan
- [ ] T-52 DEMO etiketleri

**V3**
- [ ] T-80 yönetici paneli
- [ ] T-81 mobil/kontrast
- [ ] T-82 (P1) tartıdan al

**V4**
- [ ] T-95 hata düzeltme

### C (Engine + Entegrasyon + Sunum | `waste-backend`, `waste-management` | Dinlenme: S5–S7)

**V1**
- [ ] T-30 engine
- [ ] T-31 API testleri A-01..A-06
- [ ] T-32 (P1) ESP32 tartı

**V2**
- [ ] T-60 engine bağlama
- [ ] T-61 demo seed
- [ ] T-62 sunum slaytları

**V3**
- [ ] T-90 uçtan uca deneme

**V4**
- [ ] T-96 test listesi
- [ ] T-97 temiz kurulum
- [ ] T-98 yedek video

## 3. Birleştirme Saatlerinde Kontrol Listesi

Birleştirme saatleri: **S2, S7, S12, S17, S20**

- [ ] Tüm check'ler yeşil.
- [ ] İnceleme, kodu yazandan farklı bir ekip üyesi tarafından yapıldı.
- [ ] Sürüm etiketi oluşturuldu (`v0.0.0`, `v0.1.0`, `v0.2.0`, `v0.3.0`, `v0.4.0-rc`; teslimde `v0.4.0`).
- [ ] Kişi dalları güncel `main` ile güncellendi.
- [ ] CI kuralı korundu: günde 1 izinsiz koşu, yalnız `main`'e birleştirmede.

## 4. Açık Riskler

- **G0 açıkken V1'e geçilmesi (istisna):** Frontend açılış (B), sözleşme dondurma (A, B, C) ve yarışma kuralı teyidi tamamlanmadan V1 başladı; sözleşme değişikliği veya kural uyuşmazlığı yeniden iş çıkarabilir.
- **CI koşu sınırı:** Günde 1 izinsiz koşu ve yalnız `main`'e birleştirmede çalışma kuralı nedeniyle hatalı birleştirme denemeleri CI hakkını tüketir.
- **Tek kişiye bağlı repolar ve dinlenme saatleri:** `waste-frontend` yalnız B'de; engine, entegrasyon ve sunum C'de. C'nin dinlenmesi (S5–S7) S7 birleştirmesine, B'nin dinlenmesi (S9–S11) V2'ye, A'nın dinlenmesi (S13–S15) V3'e denk geldiğinden inceleme ve devir gecikebilir.
- **P1 kapsam baskısı:** T-32 (ESP32 tartı), T-71 (öncelik), T-72 (tartı uçları) ve T-82 (tartıdan al) P1 görevleri çekirdek akışı aksatırsa S17 özellik kapanışı ve S20 kod donması riske girer.
- **T-31 cakismasi:** A-01..A-06 testlerinin cogu A'nin V1 sozlesme testlerinde var (auth, deposits, operator, roles; 76 test). C T-31'de yeniden yazmak yerine bunlari gozden gecirir, eksik kalan A-05'i (yeniden baslatma) otomatik teste cevirir.
