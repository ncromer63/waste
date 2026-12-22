---
name: devir
description: WASTE'te oturum bağlamı dolmak üzereyken (yaklaşık 100k token) veya kişi değişirken çalışmayı yeni oturuma devretmek için kullan. .claude/devir/ altına devir notu yazar.
---

# Devir

`.claude/devir/<tarih-saat>-<kişi>.md` dosyası yaz:

1. **Neredeyiz:** sürüm, S-saat, dal, son commit (`git log -1 --oneline`).
2. **Biten:** kapanan görevler (kimlikleriyle) ve kanıtların yeri.
3. **Yarım kalan:** görev, değişen dosyalar, kalan adımlar, son çalıştırılan komut ve sonucu.
4. **Açık riskler / bulgular:** denetçi bulguları, başarısız testler.
5. **Sıradaki ilk adım:** yeni oturumun ilk yapacağı tek iş.
6. **Okunacaklar:** `AGENTS.md`, ilgili sprint dosyası, ilgili görev kartı.

Kişisel veri, sır veya `.env` içeriği devir notuna yazılmaz. Devir notu kısa tutulur (en fazla ~60 satır).
