# Claude Code ile başlangıç

## 1. Kurulum (her kişi, bir kez)

```powershell
cd C:\Users\<kullanici>\Desktop\WASTE
git checkout a/backend        # A: a/backend · B: b/frontend · C: c/engine
claude                        # Claude Code'u repo kökünde başlat
```

Claude Code `CLAUDE.md` → `AGENTS.md` dosyalarını, `.claude/agents/` ajanlarını, `.claude/skills/` skill'lerini ve `.claude/settings.json` izinlerini kendiliğinden yükler. `/agents` ile ajanları görebilirsin.

## 2. İlk mesaj (kopyala-yapıştır)

**Kişi A:**
```
Ben Kişi A'yım (backend), dalım a/backend. WASTE.md ve CLAUDE.md'yi oku.
surum-baslat skill'i ile V0'ı başlat. Önce T-01'i yap: npm install, lockfile,
npm run check, health 200. Kanıtı göster. Hata çıkarsa düzelt ama önce bana söyle.
```

**Kişi B:**
```
Ben Kişi B'yim (frontend), dalım b/frontend. WASTE.md ve CLAUDE.md'yi oku.
V0'daki T-03 görevimi yap: frontend açılıyor, marka teması ve /api proxy çalışıyor.
Ardından V1 için T-20'nin görev kartını hazırla.
```

**Kişi C:**
```
Ben Kişi C'yim (engine + entegrasyon + sunum), dalım c/engine. WASTE.md ve CLAUDE.md'yi oku.
V0'daki T-04 ve T-05'i yap: engine testleri yeşil, seed iki kez çalışıyor ve çift kayıt yok.
Sonra katsayi-inceleme skill'i ile coefficients.json'ı gözden geçir.
```

## 3. Sürüm akışı

```
surum-baslat V1 → (görevler) → kalite-kapisi → guvenlik-denetci → surum-kapisi V1 → surum-baslat V2 ...
```

## 4. Mevcut durum

- Belgeler, ajanlar, skill'ler, sprint ve sürüm dosyaları hazır.
- Backend/frontend iskeleti ve WASTE Engine yazıldı. Engine çalıştırılıp doğrulandı; geri kalanı `npm install` sonrası T-01'de doğrulanacak.
- Yarışma kuralı ön hazırlığa izin vermiyorsa (ADR-0006) kod klasörleri S0'da yeniden yazılır; belgeler ve `.claude/` yapısı kalır.
