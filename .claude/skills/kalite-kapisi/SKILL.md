---
name: kalite-kapisi
description: WASTE'te bir değişikliği main'e birleştirmeden veya bir görevi kapatmadan önce kalite kontrolünü (typecheck, test, build) çalıştırıp kanıt üretmek için kullan.
---

# Kalite kapısı

1. Kökte çalıştır: `npm run check` (Windows'ta `powershell -File scripts/check.ps1`).
2. Çıktıdan şunları çıkar: tip hatası sayısı, geçen / başarısız / atlanan test sayısı, build sonucu, çıkış kodu.
3. Başarısız test varsa düzeltme önerme; hangi dosya ve test olduğunu listele, ilgili geliştirici ajana yönlendir.
4. Ek kontroller (hızlı, elle):
   - `git status` temiz mi; `.env`, `*.db`, `node_modules` commit'e girmiyor mu?
   - Değişiklik sözleşmede olmayan bir uç veya alan ekledi mi? (`contracts/openapi.yaml` ile karşılaştır)
   - Arayüz metninde yasak ifade var mı: `karbon kredisi`, `sertifikalı`, `kesin azaltım` (`grep -ri`).
5. Rapor formatı:

```
KALITE KAPISI: GECTI / KALDI
Komut: npm run check  (cikis kodu: N)
Tip: N hata · Test: N gecti, N kaldi, N atlandi · Build: OK/HATA
Ek kontroller: ...
Calistirilamayanlar: ...
```

Çalıştırılamayan kontrolü "geçti" sayma.
