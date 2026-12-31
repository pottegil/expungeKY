// Generates content/site.json and content/pages/*.json from the captured WordPress HTML in
// docs/02-wordpress-site/raw-html/. Usage: node scripts/generate-pages.ts [--out <dir>]
// (<dir> receives site.json and pages/; default is the repo's content/ directory).
// Applies approved `page:`, `menu:` and `remove:page:` rows of docs/owner-approvals.md. See scripts/lib/pages/*.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadApprovals } from "./lib/approvals.ts";
import { buildHeader, buildPage, HEADER_ONLY_FILES, PAGES, validateApprovalRows } from "./lib/pages/build.ts";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv: string[]): { out: string } {
  let out = join(repoRoot, "content");
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") {
      const v = argv[++i];
      if (!v) throw new Error("--out needs a directory");
      out = resolve(process.cwd(), v);
    } else {
      throw new Error(`Unknown argument: ${argv[i]}`);
    }
  }
  return { out };
}

function countKinds(sections: Array<{ kind: string }>): string {
  const c: Record<string, number> = {};
  for (const s of sections) c[s.kind] = (c[s.kind] ?? 0) + 1;
  return Object.entries(c)
    .map(([k, n]) => `${k}:${n}`)
    .join(" ");
}

function main(): void {
  const { out } = parseArgs(process.argv.slice(2));
  const rawDir = join(repoRoot, "docs", "02-wordpress-site", "raw-html");
  const rows = loadApprovals(join(repoRoot, "docs", "owner-approvals.md"));
  validateApprovalRows(rows);
  mkdirSync(join(out, "pages"), { recursive: true });

  const files = [...PAGES.map((p) => p.file), ...HEADER_ONLY_FILES];
  const { header, applied } = buildHeader(rawDir, files, rows);
  writeFileSync(join(out, "site.json"), JSON.stringify(header, null, 2) + "\n");
  console.log(`site.json: header identical on ${files.length} pages (desktop and mobile copies agree), ${applied.length} approved menu corrections`);

  for (const cfg of PAGES) {
    const { json, stats, applied: ap } = buildPage(cfg, rawDir, rows);
    writeFileSync(join(out, "pages", `${cfg.slug}.json`), JSON.stringify(json, null, 2) + "\n");
    const sections = json["sections"] as Array<{ kind: string }>;
    console.log(`pages/${cfg.slug}.json: ${sections.length} sections (${countKinds(sections)}), ${ap.length} approved corrections`);
    if (process.env["PAGES_VERBOSE"]) console.log(JSON.stringify(stats));
  }
}

main();
