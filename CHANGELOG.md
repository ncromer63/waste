# CHANGELOG — waste-frontend

Her sürüm kapısında `surum-etiketi` skill'i en üste bir bölüm ekler. Sürüm adları `waste-backend` ile aynıdır (`v0.0.0` … `v0.4.0`).

## [Yayımlanmadı]

### Eklendi
- V1–V3 ekranları (Giriş/Kayıt, Teslim oluştur & geçmiş, Görevli doğrulama/ret + P1 tartıdan al, KVKK, Vatandaş ana sayfası, Yönetici paneli + Recharts) ve sözleşmeye uyumlu DEMO modu.
- Canlı backend otomatik algılama, V1 404 uyumlu vatandaş özeti, `GET /deposits/{id}` sahiplik kontrolü (A-03) ve mobil gezinme iyileştirmesi (T-81).

### Kararlılık (V4 — 2026-12-20)
- PR #3 (`3e9497c`) birleştirildi: görevli panelinde başka teslim açılınca eski tartım notu temizleniyor.
- Kullanılmayan `PlaceholderPage.tsx` kaldırıldı, üretim derlemesinde `recharts` ayrı chunk'a ayrıldı (500 kB uyarısı giderildi), üst çubuk düğme boyutu minimum `12px` (`text-xs`) yapıldı.

### Doğrulandı (V3 Kapı G3 — 2026-12-20)
- `npm run check`: 0 tip hatası, 83/83 test geçti (7 dosya), build OK.
- T-80 masaüstü `/yonetim` (`1280×800`) + A-09 canlı toplam kontrolü (`verifiedKg = byWasteType` toplamı), T-81 mobil görünüm (`390×844`, yatay taşma yok) ve T-82 (P1 `"Tartıdan al (ESP32)"`) doğrulandı.

### Doğrulandı (V2 Kapı G2 — 2026-12-20)
- `npm run check`: 0 tip hatası, 16/16 test geçti (`E-01`..`E-04`, `A-01`..`A-09`, `T-82`), build OK.
- Canlı V2 backend (`a/V2-entegrasyon`) ile demo adım 1–4 ve 6 (çift doğrulama `409`) doğrulandı; yasak ifade taraması 0 ihlal.

## [0.0.0] — 2026-12-19

### Eklendi
- Monorepodan ayrılan arayüz iskeleti: React 19 + TypeScript + Vite 6 + Tailwind CSS v4, marka teması, `/api` proxy, API istemcisi, durum sayfası (ADR-0008, T-03).
- Tam marka logo seti `public/brand/` altında eklendi.
- Sözleşme kopyası `contracts/openapi.yaml` (`waste-backend` ile SHA-256 doğrulandı), ayrı CI ve `npm run check` (tip: 0 hata, 9/9 test geçti, build OK).
