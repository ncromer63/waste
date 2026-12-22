KOMUT CALISTIRMA (npm, npx, git calistirma; yalniz dosya oku/yaz). WASTE frontend V5, calisma klasoru bu worktree (React 19 + Vite + Tailwind 4 + Vitest). Sozlesme contracts/openapi.yaml 0.2.0 degismez. Paket ekleme. Frontend puan/CO2 hesaplamaz.

Duzelt (bagimsiz inceleme bulgulari):
1 (error) src/features/wallet/WalletPage.tsx ~292: makbuz satiri REDEEM/EXPIRE icin kendisi '-' ekliyor; backend ReceiptSummary.points isaretli gonderiyor (harcama negatif). Isareti item.points'in kendi isaretinden al (pozitifse '+', negatifse '-' tek kez). src/services/mockApi.ts REDEEM/EXPIRE puanlarini backend gibi NEGATIF dondursun (~1028-1032, ~1264).
2 src/features/store/StorePage.tsx ~109-119: idempotencyKey teklif kimligine gore bilesen durumunda (Map/ref) tutulsun; yalniz 200/201 basari ya da kesin 4xx sonrasi temizlensin, ag hatasinda (ApiError status 0 / 5xx) ayni teklif yeniden acilinca ayni anahtar kullanilsin.
3 src/features/account/AccountPage.tsx ~81-85: eraseMe basarili olunca logout() hatasini yut; setUser(null) ve navigate('/') her durumda calissin.
4 src/services/mockApi.ts ~558, ~990: DEMO gizleme kurali sozlesmeye uysun: gun icin farkli ownerId sayisi < 5 ise suppressed:true ve sayisal alanlar null; ozet icin de ayni (toplam farkli katilimci < 5 ise suppressed). Sabit tarih kodlamasini kaldir. Testler bu davranisi bekleyecek sekilde guncellensin.
5 src/features/transparency/TransparencyPage.tsx ~206-217: TransparencySummaryStrip summary.includesDemoData true ise mevcut <DemoBadge /> bilesenini gostersin.
6 src/features/orgs/OrgPage.tsx ~127-131: kart basligi "Toplam Puan / Uye" -> "Toplam Puan".
7 src/features/auth/AuthPage.tsx ~335: "Yalnizca ad, e-posta ve parolanizin sifrelenmis ozeti saklanir" cumlesini kaldir; yerine "Hangi verilerin islendigini KVKK Aydinlatma Metni'nde gorebilirsiniz." ve /kvkk baglantisi (mevcut KvkkPage rotasi neyse).
8 src/features/transparency/TransparencyPage.tsx ~273-309, ~352-356: ?eventId ile otomatik dogrulama ayni eventId icin bir kez calissin (useRef korumasi); veri yenilenince kullanicinin duzenledigi JSON ezilmesin.
9 src/features/store/StorePage.tsx ~242-249 onay penceresi: acilista onay dugmesine odak, Escape ile closeConfirm, Tab odagi pencere icinde kalsin, kapaninca odak tetikleyen dugmeye donsun.
Backend orgs paneli de degisiyor: uye sayisi 5'ten azsa sirlama ve uye bazli kg bos dizi / toplam null gelebilir; OrgPage bu durumda "Gizlilik esigi: 5'ten az aktif uye oldugu icin uye siralamasi gosterilmiyor" mesaji gostersin ve null'lari guvenle islesin (mock'u da buna gore bir senaryo ile guncelle).
Her duzeltmeye test ekle/guncelle (mevcut test duzeni). Bitince degisen dosyalari listele.
