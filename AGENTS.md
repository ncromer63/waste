# AGENTS.md — WASTE: zorunlu çalışma kuralları

Bu dosya projede çalışan **her** yapay zekâ aracı (Claude, Codex, Cursor vb.) ve ekibin 3 üyesi için bağlayıcıdır. Mimari kararlar burada değil, `MIMARI.md` içindedir. `CLAUDE.md` bu dosyayı içe aktarır; iki dosya birbirinden farklı teknik karar veremez.

## Proje

**WASTE** (Growtogether, KodRota 2026, tema: İklim Eylemi): organik atığın teslim, görevli doğrulaması, tek seferlik puan ve önlenen emisyon (kg CO₂e) + teorik biyogaz enerjisi hesabı. 24 saat, 3 kişi.

## Her göreve başlamadan önce oku

1. `MIMARI.md`: tek geçerli mimari tanım, kapsam, kararlar
2. `contracts/openapi.yaml`: API sözleşmesi
3. `docs/TASKS.md`: saat saat görev listesi; sıradaki görevini buradan al
4. `docs/UYGULANABILIRLIK.md`: hukuki ve ekonomik sınırlar (ürün metinlerini etkiler)
5. `docs/sprints/<aktif sürüm>.md` ve ilgili görev kartı (`tasks/`)
6. `docs/AGENT_WORKFLOW.md`: ajan rolleri, skill'ler, yazan/denetleyen ayrımı

Bir kararı değiştirmek istiyorsan önce `docs/decisions/` altına ADR yaz, `MIMARI.md` §14'e satır ekle ve ekibe söyle. Koda sessizce farklı bir karar gömme.

## Klasör sahipliği

| Klasör | Sahip |
|---|---|
| `backend/` (engine hariç), `contracts/` | A |
| `waste-frontend` reposu (ayrı repo) | B |
| `backend/src/engine/`, `config/`, `backend/prisma/seed.ts`, `device/`, `docs/SUNUM.md` | C |
| `MIMARI.md`, `docs/decisions/` | `mimari` ajanı, ekip onayıyla |
| `uat/` | C (`uat-ajani`) |
| `AGENTS.md`, `CLAUDE.md`, `.claude/`, `WASTE.md`, `docs/`, `tasks/`, `README.md`, `VERSION`, `CHANGELOG.md` | Ortak (değişiklik ekibe söylenerek) |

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

- Repolar (ADR-0008): `waste-backend` (A, C), `waste-frontend` (B), `waste-management` (ortak). Dallar: `waste-backend` içinde `a/backend` ve `c/engine`, `waste-frontend` içinde `b/frontend`; bunlar kişinin ana dalıdır. Her görev kartı kendi kısa dalında yapılır: kişi dalından `a/T-11-verify` gibi açılır, PR ile kişi dalına döner ve silinir. PR hedefi en fazla 400 satır (test ve lockfile hariç), tavan 1000.
- Sürüm dosyalarını (`VERSION`, `CHANGELOG.md`, `docs/sprints/*.md` durum satırı) yalnızca `main` üzerinde ve sürüm başında/sonunda tek kişi günceller: `surum-baslat` ve `surum-kapisi` skill'lerini A çalıştırır. B ve C bu dosyaları kendi dallarında değiştirmez; `main`'i çeker.
- Kişi dalı her sürüm birleştirmesinden sonra `main` ile güncellenir (`git merge main`); force-push yapılmaz.
- `main`'e birleştirme sürüm sonlarında (2., 7., 12., 17., 20. saat) birlikte yapılır. Birleştirmeden önce `npm run check` yeşil olmalı.
- Commit örneği: `feat(waste): verify deposit`, `fix(rewards): prevent duplicate points`.
- Birleştirmeden önce kodu **yazandan farklı biri** (başka ekip üyesi veya ayrı bir denetim ajanı) en az bir kez gözden geçirir.
- Çalışan her sürüm etiketlenir ve `VERSION` + `CHANGELOG.md` güncellenir: `v0.0.0`, `v0.1.0`, `v0.2.0`, `v0.3.0`, `v0.4.0-rc`, `v0.4.0` (`surum-kapisi` skill'i).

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
