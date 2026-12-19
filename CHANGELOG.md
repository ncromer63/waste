# CHANGELOG

Biçim: her sürüm kapısında `surum-kapisi` skill'i en üste bir bölüm ekler. Sürüm eşleşmesi `docs/sprints/README.md`.

## [Yayımlanmadı]

### Eklendi
- Repo yapısı: AGENTS.md, CLAUDE.md, mimari, sprint (V0–V4), görev kartı şablonu, ADR'ler, ajanlar (`.claude/agents`), skill'ler (`.claude/skills`).
- Backend/frontend iskeleti, WASTE Engine (puan, CO₂e, enerji) ve testleri, API sözleşmesi, katsayı dosyası.
- Hukuk, ekonomi ve sürdürülebilirlik çerçevesi (`docs/UYGULANABILIRLIK.md`).

### Bilinen eksikler
- T-01/T-02 tamam (lockfile, ilk migration, check yeşil). `npm audit`: 8 bulgu (5 high, 2 critical); kırıcı yükseltme kararı A'da.
- Frontend `waste-frontend` reposuna ayrıldı (ADR-0008).
