# AGENTS.md — WASTE: zorunlu çalışma kuralları

Bu dosya projede çalışan **her** yapay zekâ aracı (Claude, Codex, Cursor vb.) ve ekibin 3 üyesi için bağlayıcıdır. Mimari kararlar burada değil, `MIMARI.md` içindedir. `CLAUDE.md` bu dosyayı içe aktarır; iki dosya birbirinden farklı teknik karar veremez.

## Proje

**WASTE** (Growtogether, KodRota 2026, tema: İklim Eylemi): organik atığın teslim, görevli doğrulaması, tek seferlik puan ve önlenen emisyon (kg CO₂e) + teorik biyogaz enerjisi hesabı. 24 saat, 3 kişi.

## Her göreve başlamadan önce oku

1. `MIMARI.md`: tek geçerli mimari tanım, kapsam, kararlar
2. `contracts/openapi.yaml`: API sözleşmesi
3. `docs/TASKS.md`: saat saat görev listesi; sıradaki görevini buradan al
4. `docs/UYGULANABILIRLIK.md`: hukuki ve ekonomik sınırlar (ürün metinlerini etkiler)

Bir kararı değiştirmek istiyorsan önce `MIMARI.md` §13'e karar satırı ekle ve ekibe söyle. Koda sessizce farklı bir karar gömme.

## Klasör sahipliği

| Klasör | Sahip |
|---|---|
| `backend/` (engine hariç), `contracts/` | A |
| `frontend/` | B |
| `backend/src/engine/`, `config/`, `backend/prisma/seed.ts`, `device/`, `docs/SUNUM.md` | C |
| `MIMARI.md`, `AGENTS.md`, `WASTE.md`, `docs/TASKS.md`, `README.md` | Ortak (değişiklik ekibe söylenerek) |

Bir AI aracı **sadece sahibinin klasöründe** yazar. Başka bir klasöre dokunması gerekiyorsa durur ve sahibine sorar.

## Sınırlar (asla)

- `MIMARI.md` §4'te "yetişmeyecek" olarak işaretlenen hiçbir özellik kodlanmaz. P1, P0 kapıları geçilmeden başlamaz.
- 17. saatten sonra yeni özellik eklenmez; 20. saatten sonra sadece kritik hata düzeltilir.
- Sözleşme (`contracts/openapi.yaml`) v0.0'dan sonra üç kişinin onayı olmadan değişmez.
- Puan, CO₂e ve enerji hesabı sadece `backend/src/engine/` içinde yapılır. Frontend hesap yapmaz, sunucudan gelen değeri gösterir.
- Katsayılar koda sabit yazılmaz; `config/coefficients.json` dosyasından okunur ve her sonuca `coefficientVersion` yazılır.
- Sadece VERIFIED teslimler puana, toplamlara ve iklim hesabına girer. Bir teslim iki kez doğrulanamaz.
- Demo/simüle veri arayüzde metinle "DEMO" olarak işaretlenir. Tahmini değerler gerçekleşmiş sonuç gibi yazılmaz.
- Arayüzde ve sunumda "karbon kredisi", "sertifikalı" veya "kesin azaltım" ifadesi kullanılmaz (`docs/UYGULANABILIRLIK.md`).
- Ad, e-posta ve parola özeti dışında kişisel veri toplanmaz (konum, T.C. kimlik no, fotoğraf yok).
- Sır (AUTH_SECRET, cihaz anahtarı, Wi-Fi şifresi) koda, commit'e veya loga girmez. `.env`, `*.db`, `device/secrets.h` `.gitignore`'dadır.
- Yeni bağımlılık eklemeden önce sahibine sorulur. Hackathonda az bağımlılık, az risk demektir.
- İki ajan aynı dosyaya aynı anda yazmaz.
- Kanıtsız "bitti" denmez: çalıştırılan komut ve çıktısı gösterilir.

## Dal ve birleştirme

- Dallar: `a/backend`, `b/frontend`, `c/engine`. Uzun süren iş için kısa dal: `a/V1-verify` gibi.
- `main`'e birleştirme sürüm sonlarında (2., 7., 12., 17., 20. saat) birlikte yapılır. Birleştirmeden önce `npm run check` yeşil olmalı.
- Commit örneği: `feat(waste): verify deposit`, `fix(rewards): prevent duplicate points`.
- Birleştirmeden önce kodu **yazandan farklı biri** (başka ekip üyesi veya ayrı bir denetim ajanı) en az bir kez gözden geçirir.
- Çalışan her sürüm etiketlenir: `v0.0`, `v0.1`, `v0.2`, `v0.3`, `v0.4-rc`, `v0.4-demo`.

## Görev yürütme sırası

1. `docs/TASKS.md` içinden görevi al ve kendine işaretle.
2. Değişecek dosyaları kısaca planla.
3. Küçük adımlarla kodla; her adım sonunda çalışır durumda bırak.
4. Çalıştır ve dene: `npm run check` (typecheck + test) ve ekranda elle.
5. Görevi `TASKS.md` içinde `[x]` yap, kısa not düş.
6. Raporu Türkçe, kısa ve dürüst yaz: ne çalıştı, ne denenmedi.

## Tamamlanma tanımı

- Çalışıyor ve demo akışında elle denendi.
- Sözleşmeye uyuyor.
- Backend'de en az bir olumlu ve bir olumsuz test var (MIMARI/TASKS test listesi).
- `README.md` ile sıfırdan ayağa kalkıyor.

## Kod kuralları

- TypeScript `strict` (backend ve frontend), ESLint, Prettier. Gereksiz `any` yok, sessiz hata yutma yok.
- Katman sırası: route → middleware → controller → service → repository. İş kuralı controller'da veya UI'da olmaz.
- Lockfile (`package-lock.json`) commit edilir; `latest` ile kontrolsüz sürüm kullanılmaz.
- Küçük, tek işi yapan fonksiyonlar.
- Kullanıcıya dönük metin Türkçe, kod tanımlayıcıları İngilizce.
- PowerShell betikleri ASCII yazılır (Türkçe karakter yok).
