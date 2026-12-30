// Generates content/apps/*.json from the captured raw JSON in docs/*/raw/.
// Usage: node scripts/generate-content.ts [--out <dir>]
// Applies approved rows of docs/owner-approvals.md (see scripts/lib/approvals.ts) and appends the screens the
// rebuild adds (scripts/lib/added-screens.ts).

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { addScreens } from "./lib/added-screens.ts";
import { applyApprovals, loadApprovals } from "./lib/approvals.ts";
import { APP_CONFIGS, buildApp, readUiStringKeys } from "./lib/build-app.ts";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv: string[]): { out: string } {
  let out = join(repoRoot, "content", "apps");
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

function main(): void {
  const { out } = parseArgs(process.argv.slice(2));
  const uiKeys = readUiStringKeys(join(repoRoot, "docs", "06-app-platform-behavior.md"));
  const approvals = loadApprovals(join(repoRoot, "docs", "owner-approvals.md"));
  mkdirSync(out, { recursive: true });
  for (const cfg of APP_CONFIGS) {
    const { content, edgeOnlyAttachments, unresolvedTokens } = buildApp(cfg, repoRoot, uiKeys);
    const applied = applyApprovals(cfg.key, content, approvals);
    addScreens(cfg.key, content, approvals);
    writeFileSync(join(out, cfg.file), JSON.stringify(content, null, 2) + "\n");
    const nFields = content.screens.reduce((n: number, s: any) => n + s.fields.length, 0);
    const nAtt = content.screens.reduce((n: number, s: any) => n + s.attachments.length, 0);
    console.log(
      `${cfg.file}: ${content.screens.length} screens, ${nFields} fields, ${nAtt} attachments, ` +
        `${applied.length} approved corrections, ${edgeOnlyAttachments.length} edge-only attachments, ` +
        `${unresolvedTokens.length} unresolved filename tokens`,
    );
  }
}

main();
