# WASTE arayuz tasarim brifi (V5 tasarim turu)

Repo: C:\Users\omerncr\Desktop\WASTE\_wt\v5fe (waste-frontend, dal b/V5-tasarim). React 19 + Vite 6 + Tailwind 4 + react-router 7 + recharts. YENI PAKET YOK (framer-motion vb. yok): animasyon CSS (keyframes, transition, @starting-style, view transitions API varsa) + kucuk hook'lar (IntersectionObserver, requestAnimationFrame).
Canli demo: http://127.0.0.1:5176 (backend 3008 bagli; demo hesap vatandas@demo.waste / gorevli@demo.waste / yonetici@demo.waste, parola Demo1234! - yerel test hesabi). DEMO moduna gec dugmesi de var.
Marka: public/brand/ logolari (WASTE_Ana_Logo, WASTE_Yazi_Logosu_Beyaz), docs/brand/marka-kilavuzu.png (oku, renkleri oradan al: koyu orman yesili + canli yaprak yesili).

Hedef: Apple sadeligi (bol beyaz alan, net tipografi hiyerarsisi, tek vurgu rengi, yumusak golgeler, 8 px izgara) AMA kullanicinin ilgisini artiran, "canli" hissettiren bir arayuz:
- Kaydirdikca beliren bolumler (fade + 8-16 px kayma, 60-80 ms kademeli), sayilarin sayarak artmasi (count-up), ilerleme cubuklarinin dolarak gelmesi, seviye halkasi (Fidan->Filiz->Agac->Orman) animasyonu, kartlarda yumusak hover kalkmasi, basari anlarinda (teslim olusturuldu, kupon alindi, makbuz dogrulandi) kisa kutlama mikro-animasyonu (onay isareti cizimi, hafif konfeti/yaprak - CSS ile, 1 sn alti).
- Sayfa gecislerinde yumusak gecis (View Transitions API destekliyse, yoksa fade).
- Ana sayfa: buyuk kahraman (hero) basligi, canli etki sayaclari, "nasil calisir" 3 adim (tart -> dogrula -> puan/makbuz), seffaflik zinciri gorsellestirmesi (bloklar zinciri hafif animasyonla), kurumsal/bireysel CTA.
- Iskelet yukleme (skeleton) durumlari, bos durumlar icin dostca metin + ikon.
- Mobil (375 px) birinci sinif: alt gezinme cubugu ya da sade hamburger; dokunma hedefleri >= 44 px.
Zorunlu kurallar:
- `prefers-reduced-motion: reduce` iken tum hareket kapanir (yalniz anlik durum degisimi).
- WCAG 2.1 AA kontrast; odak halkasi gorunur; animasyon bilgi tasimaz (yalniz suslemedir).
- Frontend hesap yapmaz (count-up yalniz sunucudan gelen degere animasyon); "DEMO" etiketi kalir; yasak ifadeler yok ("karbon kredisi", "sertifikali", "kesin azaltim"); kesin KVKK uygunluk iddiasi yok.
- Mevcut davranis, test id'leri, metinlerin anlami, idempotency ve odak tuzagi (magaza onay penceresi) bozulmaz. `npm run check` yesil kalir (kokte; test sayisi azalmaz).
- Commit/push YOK.
