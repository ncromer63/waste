# CLAUDE.md — waste-management

Bu repo WASTE ekibinin yönetim katmanıdır (`README.md`). Kod ve ürün kuralları burada değil: `../waste-backend/AGENTS.md` (tümü), `../waste-frontend/AGENTS.md` (arayüz).

## Repo ayrımı (ADR-0008)

| Konu | waste-backend | waste-frontend | waste-management |
|---|---|---|---|
| Ajanlar | mimari, backend, engine, test, güvenlik, tutarlılık, uat | frontend, test (sahte API), tutarlılık | — (genel skill'ler) |
| Skill'ler | surum-baslat, surum-kapisi, gorev-karti, kalite-kapisi, sozlesme-degisikligi, katsayi-inceleme, demo-prova, devir | surum-etiketi, sozlesme-guncelle, gorev-karti, kalite-kapisi, devir | faz-degerlendirme, ozet-uret (genel) |
| Sürüm | VERSION, CHANGELOG (esas) | VERSION, CHANGELOG (aynı etiket adları) | — |
| Sprint | docs/sprints (asıl, kapılar) | docs/sprints/README.md (B görünümü) | degerlendirme/ (sprint sonu raporu) |
| Plan | docs/TASKS.md (görev listesi) | — | plan/ (ekip dağılımı, saat planı) |

## Kurallar
- Sır, parola, e-posta bu repoya yazılmaz; commit öncesi gitleaks.
- Ürün kararı burada alınmaz; ADR `waste-backend/docs/decisions/` içinde. Burada yalnız ekip kararı (`kararlar/`).
- Rapor Türkçe ve kısa.
