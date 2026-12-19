# AGENTS.md — waste-frontend

WASTE (Growtogether, KodRota 2026) arayüzü. Sahip: **B**. Proje kurallarının tamamı `waste-backend/AGENTS.md` içindedir ve burada da bağlayıcıdır; bu dosya yalnız frontend'e özgü olanları ekler. Çelişirse `waste-backend/AGENTS.md` geçerlidir (ADR-0008).

## Kaynaklar
- Mimari, kapsam, sprintler, görev kartları: `../waste-backend/` (`MIMARI.md`, `docs/sprints/`, `docs/TASKS.md`, `tasks/`).
- API sözleşmesi: `contracts/openapi.yaml`, `waste-backend` reposundaki `contract-vX.Y` etiketinin kopyasıdır. Burada elle değiştirilmez; değişiklik `sozlesme-degisikligi` akışıyla backend'de yapılır, sonra kopyalanır.

## Sınırlar
- Frontend puan, CO₂e veya enerji hesaplamaz; sunucudan gelen değeri gösterir.
- Demo veriler "DEMO" etiketiyle gösterilir. "karbon kredisi", "sertifikalı", "kesin azaltım" ifadeleri kullanılmaz.
- Yeni bağımlılık B'ye sorulmadan eklenmez. Lockfile commit edilir.
- TypeScript `strict`, gereksiz `any` yok. Kullanıcı metni Türkçe, tanımlayıcılar İngilizce.

## Dal
`b/frontend` B'nin ana dalıdır. Her görev kartı kısa dalda: `b/T-21-teslim-formu` → PR ile `b/frontend`. Sürüm sonunda `main`'e birleştirilir ve backend ile aynı etiket atılır.

## Çalıştırma
`npm install` · `npm run dev` (http://127.0.0.1:5173; `/api` → http://127.0.0.1:3000, backend `../waste-backend` içinde çalışmalı) · `npm run check`.
