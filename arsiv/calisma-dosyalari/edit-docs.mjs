// Applies the V0 structure fixes to WASTE docs. Usage: node edit-docs.mjs <repoRoot>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];

function replaceOnce(file, oldText, newText) {
  const path = join(root, file);
  const text = readFileSync(path, "utf8");
  const count = text.split(oldText).length - 1;
  if (count !== 1) throw new Error(`${file}: expected 1 match, found ${count}`);
  writeFileSync(path, text.replace(oldText, newText), "utf8");
  console.log(`ok ${file}`);
}

const oldBranch =
  "- Dallar: `a/backend`, `b/frontend`, `c/engine`. Uzun süren iş için kısa dal: `a/V1-verify` gibi.\n";
const newBranch =
  "- Dallar: `a/backend`, `b/frontend`, `c/engine` kişinin ana dalıdır. Her görev kartı kendi kısa dalında yapılır: kişi dalından `a/T-11-verify` gibi açılır, PR ile kişi dalına döner ve silinir. PR hedefi en fazla 400 satır (test ve lockfile hariç), tavan 1000.\n" +
  "- Sürüm dosyalarını (`VERSION`, `CHANGELOG.md`, `docs/sprints/*.md` durum satırı) yalnızca `main` üzerinde ve sürüm başında/sonunda tek kişi günceller: `surum-baslat` ve `surum-kapisi` skill'lerini A çalıştırır. B ve C bu dosyaları kendi dallarında değiştirmez; `main`'i çeker.\n" +
  "- Kişi dalı her sürüm birleştirmesinden sonra `main` ile güncellenir (`git merge main`); force-push yapılmaz.\n";

replaceOnce("AGENTS.md", oldBranch, newBranch);
replaceOnce("WASTE.md", oldBranch, newBranch);

replaceOnce(
  "WASTE.md",
  "çelişkide `MIMARI.md` ve `docs/decisions/` esastır.",
  "çelişkide `MIMARI.md` ve `docs/decisions/` esastır; §1 ve §2 `AGENTS.md` ve `CLAUDE.md`'nin kopyasıdır, çelişirse onlar geçerlidir ve önce onlar değiştirilir.",
);

replaceOnce(".gitignore", "_to_delete/\n", "_to_delete/\n.claude/settings.local.json\n");
