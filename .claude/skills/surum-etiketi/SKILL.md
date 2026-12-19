---
name: surum-etiketi
description: waste-frontend'de bir sürüm (V0–V4) kapanırken kullan. npm run check kanıtı, VERSION ve CHANGELOG güncellemesi, b/frontend → main birleştirmesi ve backend ile aynı adlı etiket.
---

# Sürüm etiketi (frontend)

Girdi: sürüm adı ve etiket (ör. `V1`, `v0.1.0`).

1. `../waste-backend/docs/sprints/<sürüm>.md` kapısında frontend maddelerini oku. Eksik varsa dur ve B'ye söyle.
2. `npm run check` çalıştır; çıktı özetini kanıt olarak yaz. Kırmızıysa dur.
3. `contracts/openapi.yaml` backend'deki son `contract-vX.Y` etiketiyle aynı mı, kontrol et (`sozlesme-guncelle`).
4. `VERSION` ve `CHANGELOG.md` en üst bölümünü güncelle (yalnız `main` üzerinde).
5. B'den onay al, sonra `b/frontend` → `main` birleştir ve etiketi at. Push ayrıca onaylanır.
6. Kısa rapor: ne çalıştı, ne denenmedi.
