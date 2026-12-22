# Birleştirme kaydı (2026-12-22)

## Hangi sürüm alındı

| Parça | Alınan uç | Not |
|---|---|---|
| Backend | `a/V5-kod` (`f45214a`) + `main` (`df5d408`) + `a/surum-taslak` (`f256d57`) | `main`'deki 3 commit V5 dalında yoktu, eklendi |
| Frontend | PR #10 `b/V5-mobil` (`d856453`, Hayrunnisa) + PR #6 `b/T-71-oncelik-rozeti` (`b5097e8`) | PR #10, PR 1-5 ve 7-9'u içerir. 8 dosyadaki çakışma elle çözüldü |
| Engine | `c/engine` (keremalcc) | V5 dalının içindeydi |
| Yönetim | `waste-management/main` (`7aec2e0`) + commit edilmemiş 2 plan dosyası | |

## Klasörler

| Klasör | Kaynak |
|---|---|
| `sunum/son/` | Teslim sunumu (QR'lı), teslim PDF'i, demo videosu, konuşma metinleri |
| `sunum/eski-surumler/` | Önceki sunumlar ve ara denemeler |
| `sunum/onizleme/`, `ekran-goruntuleri/`, `taslak-gorselleri/` | Slayt görüntüleri ve ekran görüntüleri |
| `assets/branding/` | Logolar, fotoğraf kaynakçası |
| `docs/arastirma/`, `docs/raporlar/` | Araştırma notları, proje raporları |
| `.claude/devir/` | Devir notları ve durum kayıtları |
| `arsiv/ilk-taslak/` | İlk `WASTE.zip` içeriği |
| `arsiv/gunlukler/`, `arsiv/calisma-dosyalari/` | Test ve yük günlükleri, görev istemleri, inceleme çıktıları |
| `arsiv/github/` | Eski depoların PR kayıtları |

## Eski dallar

`git tag -l 'arsiv/*'` hepsini listeler. Örnek: `git switch -c deneme arsiv/frontend/pr-9`.
Main'e girmeyen taslaklar: `arsiv/frontend/taslak-animasyon`, `arsiv/backend/taslak-e2e`, `arsiv/backend/oneri/c-t71-engine`, `arsiv/backend/tmp/e2e-t71`.

## Bilerek alınmayanlar

Yarışma rehberi ve sunum şablonu (düzenleyenin belgeleri), `.env`, veritabanı dosyaları (`*.db`), `node_modules`, `dist`, Office kilit dosyaları ve birebir aynı kopyalar.
