# waste-management

Amac: WASTE (Growtogether, KodRota 2026) projesinin yonetim ve ogrenme katmani. Ekip plani, gorev dagilimi, alinan kararlar, dersler ve sprint/surum degerlendirmeleri burada tutulur.

Urun mimarisi ve kurallari (`MIMARI.md`, `AGENTS.md`, `contracts/openapi.yaml`, ADR'ler) `waste` reposunda kalir; burada tekrarlanmaz, yalniz baglanti verilir.

## Klasorler

| Klasor | Icerik |
|---|---|
| `plan/` | 3 kisilik gorev dagilimi, saat plani, sorumluluk tablosu |
| `kararlar/` | Tarihli ekip kararlari (urun ADR'leri `waste/docs/decisions/` icinde) |
| `dersler/` | Hata kayitlari ve benimsenen kurallar |
| `ozetler/` | Surum sonu commit/PR ozetleri |
| `degerlendirme/` | Surum (V0-V4) ve teslim degerlendirmeleri |
| `mimari/` | AI calisma duzeni (ajan, skill, orkestrasyon) kisa ozeti |

## Kural

Gizli bilgi (token, anahtar, e-posta, parola, Wi-Fi sifresi) bu repoya KONMAZ. Commit'ten once gitleaks ile tara.
