# AGENTS.md — WASTE: zorunlu çalışma kuralları

Bu dosya projede çalışan **her** yapay zekâ aracı (Claude, Codex, Cursor vb.) ve ekibin 3 üyesi için bağlayıcıdır. Mimari kararlar burada değil, `MIMARI.md` içindedir. `CLAUDE.md` bu dosyayı içe aktarır; iki dosya birbirinden farklı teknik karar veremez.

## Proje

**WASTE**: organik atığı kaynağında tartan akıllı kutu ve uygulama. Önlenen emisyonu (kg CO₂e) anlık gösterir. 24 saatlik "İklim Eylemi" hackathonu için geliştirilir.

## Her göreve başlamadan önce oku

1. `MIMARI.md`: tek geçerli mimari tanım, kapsam, kararlar
2. `contracts/openapi.yaml`: API sözleşmesi
3. `docs/TASKS.md`: saat saat görev listesi; sıradaki görevini buradan al

Bir kararı değiştirmek istiyorsan önce `MIMARI.md` §13'e karar satırı ekle ve ekibe söyle. Koda sessizce farklı bir karar gömme.

## Klasör sahipliği

| Klasör | Sahip |
|---|---|
| `backend/`, `contracts/`, `config/` | A |
| `mobile/` | B |
| `simulator/`, `device/`, `data/`, `docs/SUNUM.md` | C |
| `MIMARI.md`, `AGENTS.md`, `docs/TASKS.md`, `README.md` | Ortak (değişiklik ekibe söylenerek) |

Bir AI aracı **sadece sahibinin klasöründe** yazar. Başka bir klasöre dokunması gerekiyorsa durur ve sahibine sorar.

## Sınırlar (asla)

- `MIMARI.md` §3'te "yetişmeyecek" olarak işaretlenen hiçbir özellik kodlanmaz.
- 18. saatten sonra yeni özellik eklenmez; sadece hata düzeltilir.
- Sözleşme (`contracts/openapi.yaml`) v0.1'den sonra üç kişinin onayı olmadan değişmez.
- CO₂e hesabı sadece `backend/src/waste/emissions.py` içinde yapılır. Uygulama hesap yapmaz.
- Emisyon faktörü, eşikler ve kapasiteler koda sabit yazılmaz; `config/settings.toml` dosyasından okunur.
- Sır (API anahtarı, parola, Wi-Fi şifresi) koda, commit'e veya loga girmez. `device/secrets.h` ve `.env` `.gitignore`'dadır.
- Yeni bağımlılık eklemeden önce sahibine sorulur. Hackathonda az bağımlılık, az risk demektir.
- İki ajan aynı dosyaya aynı anda yazmaz.
- Kanıtsız "bitti" denmez: çalıştırılan komut ve çıktısı gösterilir.

## Dal ve birleştirme

- Dallar: `a/backend`, `b/mobile`, `c/kutu`.
- `main`'e birleştirme sadece sürüm sonlarında (4., 12., 18. saat) ve birlikte yapılır.
- Birleştirmeden önce kodu **yazandan farklı biri** (başka ekip üyesi veya ayrı bir denetim ajanı) en az bir kez gözden geçirir.
- Çalışan her sürüm etiketlenir: `v0.1`, `v0.2`, `v0.3`, `v1.0-demo`.

## Görev yürütme sırası

1. `docs/TASKS.md` içinden görevi al ve kendine işaretle.
2. Değişecek dosyaları kısaca planla.
3. Küçük adımlarla kodla; her adım sonunda çalışır durumda bırak.
4. Çalıştır ve dene (backend'de `pytest`, uygulamada ekranda).
5. Görevi `TASKS.md` içinde `[x]` yap, kısa not düş.
6. Raporu Türkçe, kısa ve dürüst yaz: ne çalıştı, ne denenmedi.

## Tamamlanma tanımı

- Çalışıyor ve demo akışında elle denendi.
- Sözleşmeye uyuyor.
- Backend'de en az bir olumlu ve bir olumsuz test var.
- `README.md` ile sıfırdan ayağa kalkıyor.

## Kod kuralları

- Python 3.12+, tip ipuçları, `ruff`, `pytest`. Bağımlılıklar `backend/pyproject.toml` içinde, sanal ortam `.venv`.
- TypeScript `strict`. Expo varsayılan yapısı bozulmaz.
- Küçük, tek işi yapan fonksiyonlar.
- Kullanıcıya dönük metin Türkçe, kod tanımlayıcıları İngilizce.
- PowerShell betikleri ASCII yazılır (Türkçe karakter yok).
