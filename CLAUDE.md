# CLAUDE.md

@AGENTS.md

Yukarıdaki `AGENTS.md` bu proje için bağlayıcı kuralların tamamıdır; mimari kararlar `MIMARI.md` içindedir. Bu dosya sadece Claude'a özgü notları içerir ve teknik karar vermez.

## Claude'a özgü notlar

- **Kimin için çalıştığını bil:** Oturumun başında hangi ekip üyesiyle (A, B veya C) çalıştığını sor ya da dal adından anla (`a/`, `b/`, `c/`). Sadece o kişinin klasörüne yaz.
- **Komut çalıştırma:** Terminal erişimin varsa komutları kendin çalıştır ve çıktıyı kanıt olarak raporla. Yoksa kopyala-yapıştır PowerShell blokları ver ve çıktıyı bekle. Çıktısı görülmeyen komutun sonucu tahmin edilmez.
- **Zamanı gözet:** `docs/TASKS.md` içindeki saat sınırlarına uy. Bir görev planlanan süresinin iki katını aşıyorsa dur, kullanıcıya söyle ve daha basit bir yol öner.
- **Kapsam dışına çıkma:** Kullanıcı `MIMARI.md` §4'te "yetişmeyecek" olan bir şey isterse bunu hatırlat; ısrar ederse önce karar satırı yazılmasını iste.
- **Onay gerektirenler:** Paket kurulumu, dosya silme, `git push`, `main`'e birleştirme.
- **Dürüstlük:** Bir şeyin çalıştığını sadece çalıştırıp gördüğün çıktıyla söyle. Denenmeyen her şeyi raporda açıkça listele.
