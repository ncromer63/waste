Kriptanaliz istenmiyor; yalniz sozlesme/tasarim tutarliligi ve gizlilik tasarimi denetimi.
Depo waste-backend, dal a/V5-temel son commit (taban a/V2-entegrasyon f64dde0). Dosyalar: docs/decisions/0010-v5-seffaf-defter-kurum-sadakat.md, docs/sprints/V5.md, contracts/openapi.yaml (0.2.0 eklemeleri, '# --- 0.2.0' isaretli bloklar).
Denetim standardi:
1) contracts/openapi.yaml gecerli YAML ve OpenAPI 3.1 mi (js-yaml ile ayristir; $ref hedefleri var mi; enum'da null kullanimi dogru mu).
2) Tasarim hatasi (error): Merkle/hash zinciri tanimi tutarli mi (yaprak/ic dugum on-ekleri, tek yaprak, tek sayida yaprak), makbuz kisisel veri sizdiriyor mu (canonical alanlari), kripto-parcalama sonrasi yeniden baglanma yolu kaliyor mu (deposit/point_transaction tablolarinda eventId bagi), cift harcama/idempotency, devre disi odul turleri, girissiz seffaflik uclarinda bilgi sizintisi (gunluk toplamdan tek kisinin cikarimi: o gun tek olay varsa).
3) KVKK/6493 acisindan ADR'de yanlis ya da eksik iddia.
Cikti: bulgu listesi; error|warning, dosya:satir, tek cumle gerekce + tek cumle oneri. Kod degistirme.
