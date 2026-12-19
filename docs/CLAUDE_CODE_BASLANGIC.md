# Claude Code ile başlangıç

## 0. Sıra (bir kez, yarışmadan önce)

1. A repoyu GitHub'a gönderir ve B ile C'yi ortak çalışan olarak davet eder.
2. B ve C daveti kabul eder ve repoyu klonlar.
3. A, `main` üzerinde `surum-baslat` ile V0'ı başlatır ve push eder. B ve C bu adımı **yapmaz**, `main`'i çeker.

## 1. Kurulum (her kişi, bir kez)

```powershell
mkdir C:\Users\<kullanici>\Desktop\WASTE; cd C:\Users\<kullanici>\Desktop\WASTE
git clone https://github.com/ncromer63/waste-backend.git      # A ve C
git clone https://github.com/ncromer63/waste-frontend.git     # B
git clone https://github.com/ncromer63/waste-management.git   # herkes
cd waste-backend                # B: cd waste-frontend
git switch a/backend          # A: a/backend · C: c/engine (waste-backend) · B: b/frontend (waste-frontend)
git merge main                # kişi dalını main ile güncelle
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
claude                        # Claude Code'u repo kökünde başlat
```

Claude Code `CLAUDE.md` → `AGENTS.md` dosyalarını, `.claude/agents/` ajanlarını, `.claude/skills/` skill'lerini ve `.claude/settings.json` izinlerini kendiliğinden yükler. `/agents` ile ajanları görebilirsin. Kişisel izinler `.claude/settings.local.json` dosyasına yazılır; bu dosya git'e girmez.

Her görev kartı kendi kısa dalında yapılır: `git switch -c a/T-11-verify` (kişi dalından), bitince PR ile kişi dalına.

## 2. İlk mesaj (kopyala-yapıştır)

**Kişi A:**
```
Ben Kişi A'yım (backend), dalım a/backend. Önce .claude/devir/ altındaki en yeni notu,
sonra CLAUDE.md, AGENTS.md ve docs/sprints/V0.md dosyalarını oku.
1. tutarlilik-denetci ile belgeler arası çelişkileri listele; düzeltme yapma.
2. main üzerinde surum-baslat skill'i ile V0'ı başlat.
3. Sıradaki V0 görevimi (T-02 sonrası) yap. Hata çıkarsa önce bana göster, onayımı bekle,
   sonra düzelt. Kanıt olarak komut çıktısını ver.
```

**Kişi B:**
```
Ben Kişi B'yim (frontend), dalım b/frontend. Önce .claude/devir/ altındaki en yeni notu,
sonra CLAUDE.md, AGENTS.md ve docs/sprints/V0.md dosyalarını oku. V0'ı başlatma, A başlattı.
V0'daki T-03 görevimi yap: frontend açılıyor, marka teması ve /api proxy çalışıyor.
Ardından V1 için T-20'nin görev kartını hazırla. Kanıt olarak komut çıktısını ver.
```

**Kişi C:**
```
Ben Kişi C'yim (engine + entegrasyon + sunum), dalım c/engine. Önce .claude/devir/ altındaki
en yeni notu, sonra CLAUDE.md, AGENTS.md ve docs/sprints/V0.md dosyalarını oku. V0'ı başlatma.
V0'daki T-04 ve T-05'i yap: engine testleri yeşil, seed iki kez çalışıyor ve çift kayıt yok.
Sonra katsayi-inceleme skill'i ile coefficients.json'ı gözden geçir.
```

## 3. Sürüm akışı

```
surum-baslat V1 → (görevler) → kalite-kapisi → guvenlik-denetci → surum-kapisi V1 → surum-baslat V2 ...
```

## 4. Mevcut durum

- Belgeler, ajanlar, skill'ler, sprint ve sürüm dosyaları hazır.
- T-01 ve T-02 tamam: `npm install`, `package-lock.json`, ilk migration; `npm run check` yeşil (backend 13, frontend 3 test, build).
- `npm audit` 8 bulgu gösteriyor (5 high, 2 critical). Düzeltme kırıcı yükseltme istiyor (zod 4 vb.); A karar verir.
- Yarışma kuralı ön hazırlığa izin vermiyorsa (ADR-0006) kod klasörleri S0'da yeniden yazılır; belgeler ve `.claude/` yapısı kalır.
- Üç repo (ADR-0008): waste-backend, waste-frontend, waste-management. Sprint ve görev dosyaları waste-backend içindedir; B buradan okur.
