Kriptanaliz istenmiyor. Depo waste-backend worktree, dal a/V5-kod; incelenecek fark: git diff 3d64061..6a59908 (backend/ ve config/). Kod degistirme.
Denetim standardi (yalniz bunlar; error = olgusal hata/guvenlik/kirik davranis, warning = digeri):
1) Sozlesme uyumu: contracts/openapi.yaml '# --- 0.2.0' yollari ve semalari ile controller/servis yanitlari (alan adlari, null, durum kodlari 200/201/204/403/404/409/422).
2) Yetki: /me/receipts/{eventId} baskasinin olayi 404; /orgs/{orgId}/invites yalniz ORG_ADMIN; dashboard uye olmayana 403; girissiz /transparency/* kisisel veri dondurmuyor (ad, e-posta, userId, depositId).
3) Transaction butunlugu: verify'de EARN + appendEvent ayni transaction; redeem'de bakiye kontrolu + kosullu stok + SPEND + REDEEM olayi + Redemption tek transaction; ayni idempotencyKey tekrarinda yeni harcama yok, farkli teklifte 409; seq/prevHash yarisinda zincir catallanmasi mumkun mu.
4) Erase: tek transaction; UserKey silinir, ledgerSeq null, uyelik silinir, kullanici anonimlesir, oturumlar kapanir, cookie temizlenir; AuditLog'da kisisel veri yok; sir/anahtar loglanmiyor.
5) Gizlilik esigi: participantCount < 5 ise sayilar null; summary'de toplam katilimci < 5 ise suppressed.
6) Merkle/hash tanimi ADR ve sozlesmedeki kesin tanimla birebir (tek yaprak, tek sayida dugum, sira, hex kucuk harf).
7) Davet kodu: duz metin DB'de yok, sure/kullanim siniri uygulanmis, kaba kuvvete karsi rate limit.
Cikti: bulgu listesi; error|warning, dosya:satir, tek cumle gerekce + tek cumle oneri. En fazla 15 bulgu.
