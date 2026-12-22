// Rewrites waste-backend docs for the three-repo layout (ADR-0008). Usage: node split-docs.mjs <repoRoot>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];
const read = (f) => readFileSync(join(root, f), "utf8");
const write = (f, t) => writeFileSync(join(root, f), t, "utf8");

function rep(files, oldText, newText) {
  for (const f of files) {
    const raw = read(f); const crlf = raw.includes("\r\n"); const t = raw.replace(/\r\n/g, "\n");
    const n = t.split(oldText).length - 1;
    if (n < 1) throw new Error(`${f}: expected 1 match of ${JSON.stringify(oldText.slice(0, 50))}, found ${n}`);
    const out = t.replaceAll(oldText, newText); write(f, crlf ? out.replace(/\n/g, "\r\n") : out);
  }
  console.log(`ok ${files.join(",")}: ${oldText.slice(0, 40)}`);
}

const FE = "`waste-frontend` reposu";

rep(["AGENTS.md", "WASTE.md"], "| `frontend/` | B |\n", `| ${FE} (ayrı repo) | B |\n`);
rep(
  ["AGENTS.md", "WASTE.md"],
  "- Dallar: `a/backend`, `b/frontend`, `c/engine` kişinin ana dalıdır.",
  "- Repolar (ADR-0008): `waste-backend` (A, C), `waste-frontend` (B), `waste-management` (ortak). Dallar: `waste-backend` içinde `a/backend` ve `c/engine`, `waste-frontend` içinde `b/frontend`; bunlar kişinin ana dalıdır.",
);
rep(
  ["MIMARI.md", "WASTE.md"],
  "| Repo | Tek repo (monorepo): `frontend/`, `backend/`, `docs/` | Ekip raporu da monorepo diyor; 3 kişiye 3 repo gereksiz yük |",
  "| Repo | Üç repo (ADR-0008): `waste-backend` (backend, engine, sözleşme, belgeler), `waste-frontend`, `waste-management` | Her kişi kendi reposunda; sözleşme backend'de tek kaynak, frontend etiketli kopyayı kullanır |",
);
rep(
  ["MIMARI.md", "WASTE.md"],
  "| K-07 | WASTE yazılım ve kayıt platformudur;",
  "| K-08 | Tek repo yerine üç repo: `waste-backend`, `waste-frontend`, `waste-management` (K-01'in repo kısmının yerine geçer) | ADR-0008 |\n| K-07 | WASTE yazılım ve kayıt platformudur;",
);
rep(
  ["MIMARI.md", "WASTE.md"],
  "```\nWASTE/\n├── AGENTS.md",
  "```\nDesktop\\WASTE\\\n├── waste-backend\\   → bu repo (aşağıda)\n├── waste-frontend\\  → React + Vite + Tailwind; contracts/openapi.yaml etiketli kopya\n└── waste-management\\ → plan, kararlar, dersler, değerlendirmeler\n\nwaste-backend/\n├── AGENTS.md",
);
rep(
  ["MIMARI.md", "WASTE.md"],
  "├── frontend/\n│   └── src/{app,layouts,components/ui,services,features}/   # Router, marka teması, API istemcisi\n",
  "",
);
rep(["MIMARI.md", "WASTE.md"], "# npm workspaces: backend, frontend ·", "# npm workspaces: backend ·");
rep(
  ["docs/AGENT_WORKFLOW.md"],
  "| `frontend-gelistirici` | Sonnet | Ekranlar, API istemcisi | `frontend/` | B |",
  "| `frontend-gelistirici` | Sonnet | Ekranlar, API istemcisi | `waste-frontend` reposu | B |",
);
rep(
  [".claude/skills/surum-baslat/SKILL.md"],
  "   - B → `frontend-gelistirici` (yazar), `test-gelistirici` (test)\n",
  "   - B → `waste-frontend` reposunda `frontend-gelistirici` (yazar), `test-gelistirici` (test); sprint dosyası bu repodadır, B buradan okur\n",
);
rep(
  [".claude/skills/surum-baslat/SKILL.md"],
  "kişi dallarını kontrol et (`a/backend`, `b/frontend`, `c/engine`)",
  "kişi dallarını kontrol et (`a/backend`, `c/engine`; `b/frontend` `waste-frontend` reposunda)",
);
rep(
  [".claude/skills/sozlesme-degisikligi/SKILL.md"],
  "   - Backend Zod şemaları (A) ve frontend tipleri/istemcisi (B) aynı birleştirmede güncellenir.",
  "   - Backend Zod şemaları (A) güncellenir, sözleşme `contract-vX.Y` etiketiyle yayınlanır; B `waste-frontend/contracts/openapi.yaml` kopyasını aynı sürümde günceller.",
);
rep(
  [".claude/agents/test-gelistirici.md"],
  "Sahip olduğun alan: `backend/tests/`, `frontend/src/**/*.test.ts`.",
  "Sahip olduğun alan: `backend/tests/` (frontend testleri `waste-frontend` reposundaki aynı adlı ajanda).",
);
rep(
  ["docs/decisions/README.md"],
  "| 0007 | Ürünün hukuki konumu |\n",
  "| 0007 | Ürünün hukuki konumu |\n| 0008 | Üç repo: waste-backend, waste-frontend, waste-management (0001'in repo kısmının yerine) |\n",
);
rep(
  ["docs/decisions/0001-tek-repo-ve-yigin.md"],
  "- **Durum:** Kabul edildi (ekip V0/T-00 onayı bekliyor)",
  "- **Durum:** Kısmen yerini aldı: repo kararı ADR-0008 ile değişti; yığın kararı geçerli",
);
rep(
  ["README.md"],
  "| `frontend/` | React + Vite + Tailwind | B |\n",
  "| `waste-frontend` (ayrı repo) | React + Vite + Tailwind | B |\n",
);
rep(
  ["README.md"],
  "npm run dev:frontend   # http://127.0.0.1:5173  (/api istekleri backend'e proxy)",
  "# Frontend: ../waste-frontend klasöründe npm run dev  (http://127.0.0.1:5173, /api istekleri buraya proxy)",
);

const pkg = JSON.parse(read("package.json"));
pkg.name = "waste-backend";
pkg.workspaces = ["backend"];
delete pkg.scripts["dev:frontend"];
pkg.scripts.typecheck = "npm run typecheck -w backend";
pkg.scripts.test = "npm test -w backend";
pkg.scripts.build = "npm run build -w backend";
write("package.json", JSON.stringify(pkg, null, 2) + "\n");

write(
  "docs/decisions/0008-uc-repo.md",
  `# ADR-0008: Üç repo (waste-backend, waste-frontend, waste-management)

- **Durum:** Kabul edildi (A, 2026-12-19; B ve C T-00'da onaylar)
- **Tarih:** 2026-12-19
- **Karşılığı:** \`MIMARI.md\` §14 K-08 · ADR-0001'in repo kısmının yerine geçer

## Bağlam
Ekip haci projesindeki düzeni istiyor: her kişi kendi reposunda çalışsın, yönetim belgeleri ürün kodundan ayrı dursun. Frontend yalnız \`/api\` proxy'si ile backend'e bağlı; kod paylaşımı yok.

## Karar
\`Desktop\\WASTE\\\` üst klasörü altında üç repo:
- \`waste-backend\`: backend, engine, \`contracts/openapi.yaml\` (tek kaynak), \`config/\`, \`device/\`, sprint/görev/ADR belgeleri, UAT. Sahip A ve C.
- \`waste-frontend\`: React + Vite + Tailwind; sözleşmenin etiketli kopyası \`contracts/openapi.yaml\`. Sahip B.
- \`waste-management\`: ekip planı, kararlar, dersler, değerlendirmeler.

## Sonuçlar
- Sözleşme değişikliği iki repoya dokunur: backend etiketler (\`contract-vX.Y\`), frontend kopyayı aynı sürümde günceller (\`sozlesme-degisikligi\`).
- İki CI vardır; her repo kendi \`npm run check\`'ini koşar.
- Sürüm etiketi backend'de esastır; frontend aynı adla etiketlenir.
- Sprint ve görev dosyaları \`waste-backend\` içinde kalır; B buradan okur.
`,
);
console.log("done");
