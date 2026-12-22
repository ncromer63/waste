---
name: sozlesme-guncelle
description: waste-backend'de sözleşme (contracts/openapi.yaml) yeni bir contract-vX.Y etiketiyle yayımlandığında frontend kopyasını güncellemek ve istemci tiplerini uyumlu hale getirmek için kullan.
---

# Sözleşme güncelle (frontend)

1. `../waste-backend` içinde `git fetch --tags` ve hedef etiketi bul.
2. `git -C ../waste-backend show <etiket>:contracts/openapi.yaml > contracts/openapi.yaml`.
3. `git diff contracts/openapi.yaml` ile değişen uçları listele; `src/services/api.ts` ve tipleri buna göre güncelle.
4. `npm run check` yeşil olmalı. Commit: `chore(contract): <etiket> kopyası`.
5. Kopyayı elle düzenleme; uyuşmazlık varsa A'ya söyle.
