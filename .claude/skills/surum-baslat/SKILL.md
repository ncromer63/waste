---
name: surum-baslat
description: WASTE'te bir sürümü (V0, V1, V2, V3, V4) başlatırken kullan. Sprint dosyasını okur, görev kartlarını oluşturur, kişilere ve ajanlara dağıtır, dalları kontrol eder.
---

# Sürüm başlat

Girdi: sürüm adı (`V0`…`V4`).

1. `docs/sprints/<sürüm>.md` dosyasını oku. Önceki sürümün kapısı (`Kapı` bölümü) kapalı değilse **dur** ve kullanıcıya söyle; kapı açıkken yeni sürüm başlamaz.
2. Sprint dosyasındaki her görev için `tasks/` altında kart yoksa `gorev-karti` skill'i ile oluştur.
3. Görevleri sahibine göre grupla (A / B / C) ve her biri için hangi ajanın çalışacağını yaz:
   - A → `backend-gelistirici` (yazar), `test-gelistirici` (test), `guvenlik-denetci` (inceleme)
   - B → `waste-frontend` reposunda `frontend-gelistirici` (yazar), `test-gelistirici` (test); sprint dosyası bu repodadır, B buradan okur
   - C → `engine-gelistirici` (yazar), `test-gelistirici` (test), `uat-ajani` (deneme)
4. `git branch --list` ile kişi dallarını kontrol et (`a/backend`, `c/engine`; `b/frontend` `waste-frontend` reposunda); her kişinin `main`'in son etiketinden güncel olduğunu doğrula.
5. Sprint dosyasında `Durum: Başladı` ve başlangıç saatini (S-saat) yaz.
6. Kullanıcıya kısa özet: sürüm hedefi, kişi başı görevler, kapı ölçütü, kapanış saati.

Yapma: Sprint dosyasında olmayan görev ekleme; `MIMARI.md` §4 "yetişmeyecek" listesindeki işi başlatma.
