---
name: gorev-karti
description: WASTE'te yeni bir görev kartı (tasks/T-XX-ad.md) oluşturmak veya bir görevi kapatmak için kullan. Şablon tasks/_SABLON.md.
---

# Görev kartı

## Oluşturma

1. Görev kimliğini `docs/TASKS.md` içinden al (ör. `T-14`). Yoksa kullanıcıya sor; kimlik uydurma.
2. `tasks/_SABLON.md` dosyasını `tasks/T-XX-kisa-ad.md` olarak kopyala.
3. Doldur: sürüm, sahip (A/B/C), yazan ajan, test ajanı, inceleyen (yazandan farklı), dal, bağımlılıklar, kapsam, kapsam dışı, sözleşme uçları, kabul ölçütleri (test kodlarıyla: A-07 gibi).
4. `docs/TASKS.md` içinde görevi `[~]` yap.

## Kapatma

1. Kabul ölçütlerinin her biri için kanıt iste: komut + çıktı veya ekran notu. Kanıtsız madde kapanmaz.
2. Kartın `Kanıt` bölümüne yapıştır; `Durum: Bitti`.
3. `docs/TASKS.md` içinde `[x]` yap; sprint dosyasındaki ilgili satırı işaretle.
4. Bilinen eksik varsa kartın `Bilinen eksikler` bölümüne yaz; saklama.
