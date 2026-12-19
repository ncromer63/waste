# UAT senaryoları

Sahip: `uat-ajani`. Raporlar: `uat/reports/<surum>-<tarih>.md`. Sadece demo hesapları.

| ID | Rol | Amaç | Adımlar | Başarı ölçütü | Sürüm |
|---|---|---|---|---|---|
| U-01 | Vatandaş | Kayıt ve giriş | Kayıt ol → çıkış → giriş | Ana sayfa açılır; KVKK bağlantısı kayıtta görünür | V1 |
| U-02 | Vatandaş | Teslim kaydı | 3 kg sebze-meyve, Kampus Yemekhane | Durum BEKLİYOR; yenilebilir gıda uyarısı görünür | V1 |
| U-03 | Görevli | Doğrulama | Bekleyen listede kaydı aç → 2,8 kg, iyi → doğrula | Durum DOĞRULANDI | V1 |
| U-04 | Görevli | Ret | Bir kaydı gerekçesiz reddetmeyi dene → gerekçe yaz → reddet | Gerekçesiz engellenir; gerekçeli reddedilir | V1 |
| U-05 | Vatandaş | Etkiyi görmek | Ana sayfayı yenile | Puan 33, CO₂e ≈ 1,67 kg, "tahmini potansiyel" etiketi | V2 |
| U-06 | Görevli | Çift doğrulama | Aynı kaydı tekrar doğrula | "Daha önce doğrulanmıştır"; puan artmaz | V2 |
| U-07 | Vatandaş | Yetki | Görevli sayfasına adresle git | Erişim yok | V1 |
| U-08 | Yönetici | Panel | Yönetim sayfası | Toplamlar ve tür dağılımı; DEMO verisi etiketli | V3 |
| U-09 | Herkes | Mobil | Telefon boyutunda tüm ekranlar | Okunur, butonlar dokunulabilir | V3 |
| U-10 | Jüri gözü | Demo süresi | MIMARI.md §3 akışı | ≤ 2 dakika | V4 |
