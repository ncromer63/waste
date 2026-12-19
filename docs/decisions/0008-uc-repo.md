# ADR-0008: Üç repo (waste-backend, waste-frontend, waste-management)

- **Durum:** Kabul edildi (A, 2026-12-19; B ve C T-00'da onaylar)
- **Tarih:** 2026-12-19
- **Karşılığı:** `MIMARI.md` §14 K-08 · ADR-0001'in repo kısmının yerine geçer

## Bağlam
Ekip haci projesindeki düzeni istiyor: her kişi kendi reposunda çalışsın, yönetim belgeleri ürün kodundan ayrı dursun. Frontend yalnız `/api` proxy'si ile backend'e bağlı; kod paylaşımı yok.

## Karar
`Desktop\WASTE\` üst klasörü altında üç repo:
- `waste-backend`: backend, engine, `contracts/openapi.yaml` (tek kaynak), `config/`, `device/`, sprint/görev/ADR belgeleri, UAT. Sahip A ve C.
- `waste-frontend`: React + Vite + Tailwind; sözleşmenin etiketli kopyası `contracts/openapi.yaml`. Sahip B.
- `waste-management`: ekip planı, kararlar, dersler, değerlendirmeler.

## Sonuçlar
- Sözleşme değişikliği iki repoya dokunur: backend etiketler (`contract-vX.Y`), frontend kopyayı aynı sürümde günceller (`sozlesme-degisikligi`).
- İki CI vardır; her repo kendi `npm run check`'ini koşar.
- Sürüm etiketi backend'de esastır; frontend aynı adla etiketlenir.
- Sprint ve görev dosyaları `waste-backend` içinde kalır; B buradan okur.
