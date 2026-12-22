# CHANGELOG

Biçim: her sürüm kapısında `surum-kapisi` skill'i en üste bir bölüm ekler. Sürüm eşleşmesi `docs/sprints/README.md`.

## [0.4.0-rc] — 2026-12-20 (V4 kapısı G4, kod dondurma)

### Eklendi
- Kimlik: kayıt/giriş/çıkış, HttpOnly cookie oturum, bcrypt, rol ve sahiplik kontrolü, IP + hesap bazlı giriş sınırı, kullanıcı başına en fazla 10 oturum.
- Teslim akışı: teslim oluşturma, görevli doğrulama (tek transaction: durum + puan defteri + CO₂e + metan + enerji), gerekçeli ret, çift doğrulamada 409.
- Vatandaş özeti, puan defteri, yönetici paneli (yalnız VERIFIED toplamlar, tür dağılımı).
- Tartı uçları (`POST /scale/readings`, `GET /scale/latest`, cihaz anahtarı).
- Toplama önceliği (T-71, ADR-0009): engine + `GET /operator/collection-priority`, sözleşme 0.1.0.
- Seed: 7 günlük demo geçmişi (10 VERIFIED + EARN), öncelik demosu, üretimde çalışmaz.
- Çıkış şeması denetimi (`parseOutput`), demo duman testi (`npm run smoke -w backend`).

### Düzeltildi
- Seed parola değişince eski oturumlar iptal edilir (V4 güvenlik turu, YÜKSEK).
- Yeniden seed defteri tutarlı bırakır; seed parolayı yazdırmaz.
- Bozuk veri öncelik listesini 500'e düşürmez.
- Yöntem notları Türkçe; belge tutarlılığı (WASTE.md, MIMARI uç tablosu, K-09).

### Kanıt
- `npm run check` 218/218; test listesi E-01…E-05, A-01…A-09 yeşil (A-05 canlı).
- Temiz klon kurulum 21 sn; demo duman 19/19; teknik demo provası 5 adım ~54 sn (`uat/reports/V4-demo-prova.md`).
- Güvenlik son turu (Codex adversarial): 1 YÜKSEK bulundu, kapandı; açık kritik/yüksek yok.

### Bilinen eksikler
- Backend hata mesajları Türkçe karaktersiz (`shared/errors.ts`).
- Tek cihaz anahtarı her noktaya okuma yazabilir (uyarı, kayıtlı).
- Demo ekran kaydı (T-98 video), insanlarla prova (T-102), v0.4.0 etiketi (T-103) bekliyor.
- Frontend main birleştirmesi ayrı karar (waste-frontend PR #6 taslak).

## [Yayımlanmadı]

### Eklendi
- Repo yapısı: AGENTS.md, CLAUDE.md, mimari, sprint (V0–V4), görev kartı şablonu, ADR'ler, ajanlar (`.claude/agents`), skill'ler (`.claude/skills`).
- Backend/frontend iskeleti, WASTE Engine (puan, CO₂e, enerji) ve testleri, API sözleşmesi, katsayı dosyası.
- Hukuk, ekonomi ve sürdürülebilirlik çerçevesi (`docs/UYGULANABILIRLIK.md`).

### Bilinen eksikler
- T-01/T-02 tamam (lockfile, ilk migration, check yeşil). `npm audit`: 8 bulgu (5 high, 2 critical); kırıcı yükseltme kararı A'da.
- Frontend `waste-frontend` reposuna ayrıldı (ADR-0008).
