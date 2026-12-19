# Birleştirme kontrol listesi (V0 + V1 + V2 ve ayrı V3)

> Dayanak: `.claude/skills/surum-kapisi/SKILL.md`, `AGENTS.md` "Dal ve birleştirme". Taslak: `docs/surum/CHANGELOG-taslak.md`. Sürüm dosyalarını (`VERSION`, `CHANGELOG.md`, `docs/sprints/*.md`) yalnız `main` üzerinde A günceller. Push ve `git push --tags` kullanıcı onayı olmadan yapılmaz; force-push yok.

## 1. Ön koşullar (kapı maddeleri, `docs/sprints/V0..V3.md`)

İşaret: `[x]` sprint dosyasında kanıtlı, `[ ]` açık. Toplantıda her madde yeniden doğrulanıp işaretlenir.

### G0 (V0)
- [ ] (A) `npm run check` yeşil (kanıt: çıktı)
- [ ] (A) `GET /api/v1/health` -> 200
- [ ] (B) Frontend açılış sayfası "Backend: Çalışıyor" gösteriyor
- [ ] (C) `npm run db:seed` iki kez çalıştı, çift kayıt yok
- [ ] (A/B/C) Sözleşme donduruldu; `docs/decisions/` güncel
- [ ] (A/B/C) Yarışma kuralı ön hazırlığa izin veriyor (ADR-0006)

### G1 (V1)
- [ ] (A) Demo adım 1-2 çalışıyor (teslim -> doğrulama)
- [ ] (C) A-01…A-06 testleri yeşil
- [ ] (A) Yanlış rol 403, başkasının kaydı erişilemez
- [ ] (A) Sunucu yeniden başlatılınca veri duruyor
- [ ] (A) `guvenlik-denetci`: açık kritik/yüksek bulgu yok

### G2 (V2)
- [ ] (A/B/C) Demo adım 1-4 ve 6 çalışıyor
- [ ] (A) A-07: eşzamanlı çift doğrulamada tek puan
- [ ] (C) E-03: 100 kg -> 59,5 kg CO₂e · E-04: 84,75 kWh
- [ ] (B) Arayüzde yasak ifade yok (`kalite-kapisi` grep)
- [ ] (C) `katsayi-inceleme` yapıldı

### G3 (V3) — ayrı bölüm, V0-V2 birleştirmesini beklemez
- [ ] (A/B/C) Demo adım 1-6 eksiksiz
- [ ] (A) A-09: dashboard toplamı = VERIFIED kayıt toplamı
- [ ] (C) `uat-ajani` raporu: kritik bulgu yok
- [ ] (A) Yeni özellik dondu (S17)

### Genel
- [ ] Her kişi dalı için `kalite-kapisi` çalıştı
- [ ] `guvenlik-denetci` raporunda açık kritik/yüksek yok
- [ ] Yazandan farklı biri gözden geçirdi (AGENTS.md)
- [ ] Gitleaks temiz; `npm audit` kalan bulgular (zod 3) rapora yazıldı
- [ ] Kapı geçmediyse: eksik ölçüt + `MIMARI.md` §5 kesinti önerisi, karar ekibin

## 2. Birleştirme sırası

1. PR #1: `a/V1-entegrasyon` -> `a/backend` (V0 + V1)
2. PR #2: `a/V2-entegrasyon` -> `a/V1-entegrasyon` (PR #1'den sonra hedef `a/backend`'e döner; V2 + T-70/T-72 bu PR'dadır)
3. `c/engine` -> `a/backend` (C)
4. `b/frontend`: ayrı repo (`waste-frontend`), kendi `main`'ine (B, sözleşme `contracts/openapi.yaml` ile)
5. `a/backend` -> `main` (`waste-backend`), sonra etiketler

Her adımdan önce: `git fetch --all` ve hedef dalda `git merge origin/<hedef>` (rebase yok).

```bash
# 1-2) PR'lar birleşince yerelde doğrula
git switch a/backend && git pull
npm ci && npm run check
# Katkı geçmişini koruyan birleştirme (PR arayüzü yerine elle gerekirse)
git merge --no-ff a/V1-entegrasyon -m "merge: V1 -> a/backend"
npm run check
git merge --no-ff a/V2-entegrasyon -m "merge: V2 -> a/backend"
npm run check
# 3) engine
git merge --no-ff c/engine -m "merge: engine -> a/backend"
npm run check
# 5) main
git switch main && git pull
git merge --no-ff a/backend -m "merge: V0-V2 -> main"
npm run check
```

## 3. Çakışma riski olan dosyalar

Çakışmayı kendin çözme; sahibine sor (surum-kapisi).

| Dosya | Risk | Not |
|---|---|---|
| `backend/prisma/schema.prisma` + `backend/prisma/migrations/` | A (scale_reading) ve C (seed/engine) aynı şemaya dokunabilir; migration sırası ve zaman damgası | Çakışmada migration yeniden üretilmez; sahibi karar verir. Sonra `npx prisma migrate status` temiz olmalı |
| `config/coefficients.json` | C katsayı incelemesi | E-03/E-04 testleri sonrası yeşil kalmalı |
| `contracts/openapi.yaml` | Her dal uç ekledi (/me/summary, /admin/dashboard, /scale/*) | Birleşince bir kez gözden geçir |
| `package-lock.json` | overrides + vitest 5 (A), diğer dallar | Elle birleştirme; çakışırsa `git checkout --theirs package-lock.json && npm install` yerine sahibine sor, sonra `npm ci` ile doğrula |

```bash
git diff --name-only a/backend...c/engine | grep -E "schema.prisma|migrations|coefficients.json|openapi.yaml|package-lock.json"
```

## 4. Etiket, VERSION, CHANGELOG (yalnız `main`, yalnız A)

V0+V1+V2 birleşince ara sürümler için de bölüm/etiket gerekir; V3 kapısı kapanınca v0.3.0.

```bash
# VERSION eşleşmesi: V0=0.0.0, V1=0.1.0, V2=0.2.0, V3=0.3.0
echo 0.2.0 > VERSION
# CHANGELOG.md en üstüne docs/surum/CHANGELOG-taslak.md bölümlerini taşı; <B/C doldurur> yerleri kapanmış olmalı
# docs/releases/<sürüm>.md manifest (şablon docs/releases/_SABLON.md); docs/sprints/*.md durum + kanıt
git add VERSION CHANGELOG.md docs/releases docs/sprints
git commit -m "chore(release): v0.2.0 (V0-V2 kapısı)"
git tag -a v0.0.0 <V0-commit> -m "V0 kapısı"
git tag -a v0.1.0 <V1-merge-commit> -m "V1 kapısı"
git tag -a v0.2.0 -m "V2 kapısı"
# V3 kapısı ayrıca: VERSION 0.3.0, git tag -a v0.3.0 -m "V3 kapısı"
```

`<V0-commit>` ve `<V1-merge-commit>` toplantıda `git log --oneline` ile belirlenir.

Onay sonrası (kullanıcı):

```bash
git push origin main
git push origin v0.0.0 v0.1.0 v0.2.0
```

Sonra kişi dallarını yenile: `git switch <dal> && git merge main` (force-push yok).

## 5. Geri alma planı

- Birleştirme push edilmeden: `git merge --abort` (devam ediyorsa) veya `git reset --hard ORIG_HEAD` (yalnız yerel, push edilmemiş dalda).
- Push edildiyse geçmiş yeniden yazılmaz: `git revert -m 1 <merge-commit>` ile ters commit, yeni PR.
- Yanlış etiket push edilmediyse: `git tag -d v0.2.0`. Push edildiyse etiket silme/taşıma ayrıca kullanıcı onayıyla.
- Şema geri alma: migration geri dönüşü yok; revert sonrası ters migration yeni commit olarak yazılır, veri yedeği önce alınır.
- Her adımdan önce yedek dal: `git branch yedek/<tarih>-<dal>`.

## 6. Onay

| Adım | Onaylayan |
|---|---|
| Kapı maddelerinin her biri | Sahibi (A/B/C), toplantıda sözlü + kanıt |
| PR incelemesi | Yazandan farklı kişi (A <-> C, B'yi A) |
| `main` birleştirmesi, etiket, VERSION/CHANGELOG | A uygular, kullanıcı (ekip) onaylar |
| `git push` / `git push --tags` | Yalnız kullanıcı onayıyla |
| Çakışma çözümü | İlgili dosyanın sahibi |
