Nobet turlarinda (N-2..N-10) acilan gorev dallarinin toplu hali. Her dal tek tek push edildi ve bagimsiz incelendi; bu PR yalniz birlesik hali gosterir. **Birlestirme kullanici karari.**

| Is | Dal | Ne | Inceleme |
|---|---|---|---|
| N-2 | a/N2-dashboard-test | dashboard "VERIFIED olmayan tur" testi on kosullu (mutasyonla dogrulandi) | - |
| N-7 | a/N7-dogrulama-kodu | tarti ucu gecersiz girdi 400 -> 422 (diger uclarla ayni) | Codex temiz |
| N-3 | a/N3-scale-limit | tarti readingLimit secenegi, 429 testi (yanlis anahtar sayilir) | agy 1 warning duzeltildi |
| N-6 | a/N6-readme | temiz klon kurulumu denendi (23 sn); README tarti anahtari, setup mesaji | Haiku 4/4 |
| N-8 | a/N8-hata-isleyici | 413/415 artik 500 degil | Codex 2 warning duzeltildi |
| N-9 | a/N9-giris-limiti | giris limiti IP+e-posta, genel 100/15dk; XFF taklidi testi | Opus 2 tur, error kapandi |
| N-10 | a/N10-teslim-limiti | POST /deposits kullanici basina 60/15dk + en fazla 20 acik PENDING (429) | agy 2 warning |

Kanit: `npm run check` birlesik halde 180/180, cakisma yok.

Acik warning'ler: N-9 genel kilit 100/15dk (paylasilan IP'de demo riski dusuk); N-10 bekleyen tavan ve hiz limiti ayni 429 kodu; sozlesmede 400/422/429 tanimlari eksik ([S] isi).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
