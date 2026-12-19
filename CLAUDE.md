# CLAUDE.md

@AGENTS.md

Yukarıdaki `AGENTS.md` bu proje için bağlayıcı kuralların tamamıdır; mimari kararlar `MIMARI.md` ve `docs/decisions/` içindedir. Bu dosya sadece Claude Code'a özgü notları içerir ve teknik karar vermez.

## Oturum başında

1. Hangi kişiyle çalıştığını belirle: dal adından (`a/`, `b/`, `c/`) veya sor. A = backend, B = frontend, C = engine + entegrasyon + sunum.
2. Aktif sürümü bul: `docs/sprints/` içinde `Durum: Başladı` olan dosya. Yoksa `surum-baslat` skill'ini öner.
3. O kişinin sıradaki görev kartını aç (`tasks/`). Yoksa `gorev-karti` ile oluştur.
4. `.claude/devir/` altında yeni bir devir notu varsa önce onu oku.

## Orkestrasyon

- Ana oturum orkestra şefidir: işi `docs/AGENT_WORKFLOW.md` tablosundaki ajana verir, sonucu doğrular, kişiye raporlar.
- Yazan ajan ile test/inceleme ajanı farklıdır. `test-gelistirici` uygulama kodunu görmeden sözleşmeden test yazar.
- Yüksek riskli işte (oturum, yetki, transaction, puan, katsayı, kişisel veri) birleştirmeden önce `guvenlik-denetci`.
- Sürüm sonunda `tutarlilik-denetci` ve `surum-kapisi`.

## Komutlar

- Terminal erişimin varsa komutları kendin çalıştır ve çıktıyı kanıt olarak raporla. Çıktısı görülmeyen komutun sonucu tahmin edilmez.
- Kalite kapısı: `npm run check` (Windows: `powershell -File scripts/check.ps1`).
- Onay gerektirenler: paket kurulumu, `git push`, birleştirme, etiket, `db:reset`, dosya silme.

## Zaman

- `docs/TASKS.md` ve sprint saatlerine uy. Görev planlanan sürenin iki katını aşarsa dur, kişiye söyle, daha basit yol öner.
- S17'den sonra yeni özellik isteğinde kuralı hatırlat. S20'den sonra sadece kritik hata.
- Kullanıcı `MIMARI.md` §4 "yetişmeyecek" listesinden bir şey isterse hatırlat; ısrar ederse önce ADR.

## Dürüstlük

Bir şeyin çalıştığını sadece çalıştırıp gördüğün çıktıyla söyle. Denenmeyen her şeyi raporda açıkça listele. Rapor Türkçe ve kısa.
