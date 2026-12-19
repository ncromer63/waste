---
name: sozlesme-degisikligi
description: WASTE API sözleşmesinde (contracts/openapi.yaml) değişiklik gerektiğinde kullan. V0'dan sonra sözleşme donmuştur; değişiklik ADR ve üç kişinin onayını ister.
---

# Sözleşme değişikliği

1. Değişikliğin nedenini ve etkisini yaz: hangi uç/alan, geriye uyumlu mu, backend ve frontend'de hangi dosyalar etkilenir.
2. Geriye uyumsuzsa veya yeni uç ekliyorsa `docs/decisions/` altına ADR aç (`mimari` ajanı).
3. Kullanıcıdan üç kişinin onayını iste. Onay yoksa **dur**.
4. Onaydan sonra sırayla:
   - `contracts/openapi.yaml` güncelle; `info.version` küçük sürümünü artır.
   - YAML ve `$ref` geçerliliğini kontrol et.
   - Backend Zod şemaları (A) güncellenir, sözleşme `contract-vX.Y` etiketiyle yayınlanır; B `waste-frontend/contracts/openapi.yaml` kopyasını aynı sürümde günceller.
   - `test-gelistirici` ilgili testleri günceller.
5. `tutarlilik-denetci` ile yol/metot uyumunu doğrula.
6. `MIMARI.md` §10 tablosunu güncelle.
