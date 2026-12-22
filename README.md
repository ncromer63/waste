# WASTE · Growtogether

Organik atığın teslimi, görevli doğrulaması, tek seferlik puan ve doğrulanmış her kilogram için **önlenen emisyon (kg CO₂e)** ile teorik biyogaz enerjisi.
KodRota 2026 · İklim Eylemi · 24 saat · 3 kişi. *Bugünün atıkları, yarının enerjisi.*

**Claude Code ile başlamak için:** `docs/CLAUDE_CODE_BASLANGIC.md`.

**Önce oku:** `WASTE.md` (her şey tek dosyada) veya sırasıyla `AGENTS.md` → `MIMARI.md` → `docs/TASKS.md` → `docs/UYGULANABILIRLIK.md`.

## Gereksinimler

Node.js LTS, npm, Git. (Veritabanı SQLite; ayrı kurulum yok.)

## Çalıştırma

İlk kurulum (Windows, kök klasörde):

```powershell
powershell -File scripts/setup.ps1   # .env (rastgele AUTH_SECRET), npm install, migration, seed
```

Geliştirme (iki terminal):

```powershell
npm run dev:backend    # http://127.0.0.1:3000/api/v1/health
npm run dev:frontend   # (http://127.0.0.1:5173, /api istekleri buraya proxy)
```

Kalite kapısı (birleştirmeden önce zorunlu):

```powershell
powershell -File scripts/check.ps1   # typecheck + test + build
```

Demo duman testi (sunucu açıkken, ikinci terminalde):
`npm run smoke -w backend` (isteğe bağlı: `BASE_URL`, `DEMO_PASSWORD`, `SCALE_DEVICE_KEY`).

Diğer: `npm run db:seed` (tekrar çalıştırılabilir), `npm run db:reset` (veritabanını sıfırlar).

Kurulum `npm ci` ile `package-lock.json`'daki sürümleri kurar. Temiz klonda `setup.ps1` yaklaşık 25 saniye sürer (2026-12-19 denemesi, N-6). Migration sonrası seed bir kez otomatik çalışır, ardından `db:seed` bir kez daha çalışır; bu zararsızdır.

**Tartı (P1, isteğe bağlı):** `backend/.env` içindeki `SCALE_DEVICE_KEY` boşsa `POST /scale/readings` her isteği 401 ile reddeder. Tartıyı açmak için en az 32 karakterlik rastgele bir değer yaz. Aynı değer cihazın `device/scale/secrets.h` dosyasına girer. İki dosya da git'e girmez.

## Demo hesapları

`vatandas@demo.waste`, `gorevli@demo.waste`, `yonetici@demo.waste` · parola `Demo1234!` (sadece yerel demo; `backend/prisma/seed.ts`).

## Klasörler

| Klasör | İçerik | Sahip |
|---|---|---|
| `backend/` | Express + Prisma (SQLite) | A |
| `backend/src/engine/`, `config/` | Puan, CO₂e, enerji motoru ve katsayılar | C |
| `contracts/` | API sözleşmesi | A |
| `frontend/` | React + Vite + Tailwind | B |
| `device/` | ESP32 + HX711 tartı (P1) | C |
| `docs/` | Görevler, kararlar, sprintler, araştırma, raporlar, yarışma belgeleri | Ortak / C |
| `management/` | Ekip planı ve yönetim notları | Ortak |
| `sunum/` | Son sunum (`son/`), eski sürümler, görseller | C |
| `assets/branding/` | Logolar, fotoğraf kaynakçası | Ortak |
| `arsiv/` | İlk taslak, çalışma günlükleri, eski PR kayıtları | Ortak |

Bu repo, eski `waste-backend`, `waste-frontend` ve `waste-management` depolarının birleşimidir (ADR-0011). Neyin nereden geldiği: `docs/BIRLESTIRME.md`.

## İklim hesabı

0,60 kg CO₂e / kg organik atık: düzenli depolama yerine biyogaz (EPA WARM v16). Tahmini potansiyeldir; ayrıntı ve sınırlamalar `MIMARI.md` §9.
