# ADR-0011: Üç depodan tek `waste` deposuna dönüş

- **Tarih:** 2026-12-22
- **Durum:** Kabul edildi (proje sahibi kararı)
- **Yerine geçtiği:** ADR-0008 (üç repo)

## Karar

`waste-backend`, `waste-frontend` ve `waste-management` tek `waste` deposunda birleşir. Backend kökteki yerini korur, arayüz `frontend/`, yönetim notları `management/` altına girer. Sunum, araştırma ve çalışma kayıtları da bu depodadır.

## Neden

Teslimden sonra dosyalar üç depoya, açık PR'lara ve kişisel klasörlere dağılmıştı. En güncel hâli görmek için hepsine bakmak gerekiyordu.

## Sonuçlar

- Eski commit'ler aynı kimlikle (SHA) geçmişte durur.
- Eski dal ve PR uçları `arsiv/<depo>/...` etiketleriyle erişilebilir.
- PR'ların kendileri taşınamaz; metinleri `arsiv/github/` altındaki JSON dosyalarındadır.
- `contracts/openapi.yaml` ile `frontend/contracts/openapi.yaml` hâlâ iki kopyadır; değişiklikte ikisi birlikte güncellenir.
