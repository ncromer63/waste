---
name: surum-kapisi
description: WASTE'te bir sürümün (V0–V4) sonunda kapıyı kapatmak, main'e birleştirmek, etiketlemek, VERSION ve CHANGELOG'u güncellemek için kullan.
---

# Sürüm kapısı

Girdi: sürüm adı.

1. `docs/sprints/<sürüm>.md` içindeki **Kapı ölçütlerini** tek tek kontrol et. Her biri için kanıt (komut çıktısı, test kodu, ekran notu) olmalı.
2. `kalite-kapisi` skill'ini her kişi dalı için çalıştır.
3. `guvenlik-denetci` raporunda açık kritik/yüksek bulgu varsa **dur**.
4. Kapı geçtiyse kullanıcıdan onay al, sonra:
   - Dalları `main`'e birleştir (çakışma varsa sahibine sor; kendin çözme).
   - `main` üzerinde `npm run check` tekrar.
   - `VERSION` dosyasını güncelle (eşleşme: V0→0.0.0, V1→0.1.0, V2→0.2.0, V3→0.3.0, V4→0.4.0-rc, teslim→0.4.0).
   - `CHANGELOG.md` en üstüne sürüm bölümü: eklenenler, düzeltilenler, bilinen eksikler.
   - Etiket: `git tag -a v<VERSION> -m "<sürüm> kapısı"`.
   - `docs/releases/<sürüm>.md` dosyasına manifest yaz (şablon `docs/releases/_SABLON.md`).
5. Kapı geçmediyse: hangi ölçüt eksik, kesinti kuralına göre ne çıkarılmalı (`MIMARI.md` §5) öner; karar ekibin.
6. Kişi dallarını yeni `main`'den güncelle.

Push ve etiket gönderme (`git push --tags`) kullanıcı onayı olmadan yapılmaz.
