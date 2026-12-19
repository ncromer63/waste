# Devir: claude.ai sohbetinden Claude Code'a (2026-12-19)

## Neredeyiz
- Yarışma: KodRota 2026, tema İklim Eylemi, ekip Growtogether (3 kişi), 24 saat. Henüz başlamadı (S0 öncesi).
- Dal: `main` (kişi dalları `a/backend`, `b/frontend`, `c/engine` hazır). Etiket: `v0.0-altyapi`.
- Aktif sürüm yok. İlk iş: `surum-baslat` ile V0.

## Biten (yarışma öncesi)
- Belgeler: `WASTE.md` (tek belge), `MIMARI.md`, `AGENTS.md`, `CLAUDE.md`, `docs/` (TASKS, SUNUM, UYGULANABILIRLIK, AGENT_WORKFLOW, sprintler, ADR 0001–0007).
- Claude Code yapısı: `.claude/agents` (8 ajan), `.claude/skills` (8 skill), `.claude/settings.json`.
- Kod iskeleti: backend (Express/TS/Prisma şeması, seed, oturum ve hata middleware'i), frontend (React/Vite/Tailwind, marka teması, API istemcisi), CI, `scripts/setup.ps1`, `scripts/check.ps1`.
- WASTE Engine çalıştırılıp doğrulandı: 5 kg × 10 × 1,2 = 60 WP; 2,8 kg → 33 WP ve 1,67 kg CO₂e; 100 kg → 59,52 kg CO₂e; 100 kg → 8,5 m³ / 84,745 kWh. Engine tip kontrolü geçti.

## Yarım kalan / doğrulanmayan
- `npm install` hiç çalışmadı (önceki ortamda npm kayıt sunucusu kapalıydı). Lockfile yok.
- Prisma generate/migrate, vitest/supertest paketi, backend ve frontend tam tip kontrolü, frontend build çalıştırılmadı.
- Paket sürümleri `^` aralık olarak yazıldı (express ^5, prisma ^6, zod ^3, react ^19, vite ^6, tailwind ^4, vitest ^3); uyumsuzluk çıkabilir.

## Açık riskler
- Yarışma kuralı önceden yazılmış koda izin vermeyebilir (ADR-0006). S0'dan önce kontrol edilmeli.
- TS/VS/BMP enerji katsayıları kaynakla doğrulanmadı ("örnek katsayı").
- Gıda bağışı ve puan/vergi hukuku doğrulanmadı; kapsam dışı.

## Sıradaki ilk adım
Kişi A: `powershell -File scripts/setup.ps1` → `npm run check` → çıkan hataları düzelt → `package-lock.json` commit (T-01).

## Okunacaklar
`CLAUDE.md` → `AGENTS.md` → `docs/sprints/V0.md` → `docs/CLAUDE_CODE_BASLANGIC.md`.

## Güncelleme (2026-12-19, Claude Code)
- T-01 ve T-02 tamam: `npm install`, `package-lock.json`, ilk migration (`20261219150442_init`), seed iki kez. `npm run check` yeşil: backend 13/13, frontend 3/3 test, frontend build.
- `npm audit`: 8 bulgu (5 high, 2 critical; zod, effect, deepmerge-ts, tinypool, @vitest/mocker). Düzeltme kırıcı yükseltme ister; A karar verecek.
- Prisma uyarısı: `package.json#prisma` Prisma 7'de kalkacak (şimdilik zararsız).
- Dal kuralı güncellendi (AGENTS.md): görev başına kısa dal, sürüm dosyalarını yalnız A `main`'de günceller.
- Sıradaki: A `main`'de `surum-baslat V0`; B T-03; C T-04/T-05.
