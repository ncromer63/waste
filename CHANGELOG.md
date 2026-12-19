# CHANGELOG — waste-frontend

Her sürüm kapısında `surum-etiketi` skill'i en üste bir bölüm ekler. Sürüm adları `waste-backend` ile aynıdır (`v0.0.0` … `v0.4.0`).

## [Yayımlanmadı]

### Eklendi
- V1–V3 ekranları (Giriş/Kayıt, Teslim oluştur & geçmiş, Görevli doğrulama/ret + P1 tartıdan al, KVKK, Vatandaş ana sayfası, Yönetici paneli + Recharts) ve sözleşmeye uyumlu DEMO modu.

## [0.0.0] — 2026-12-19

### Eklendi
- Monorepodan ayrılan arayüz iskeleti: React 19 + TypeScript + Vite 6 + Tailwind CSS v4, marka teması, `/api` proxy, API istemcisi, durum sayfası (ADR-0008, T-03).
- Tam marka logo seti `public/brand/` altında eklendi.
- Sözleşme kopyası `contracts/openapi.yaml` (`waste-backend` ile SHA-256 doğrulandı), ayrı CI ve `npm run check` (tip: 0 hata, 9/9 test geçti, build OK).
