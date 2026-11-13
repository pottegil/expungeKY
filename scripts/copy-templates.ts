// Copies the eligibility printout templates (templates/eligibility/*.pdf and index.json) into dist/app-files/eligibility/
// so the browser can fetch them when the user asks for a document. Run after `astro build`.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const from = join(root, "templates", "eligibility");
const to = join(root, "dist", "app-files", "eligibility");

mkdirSync(to, { recursive: true });
let n = 0;
for (const f of readdirSync(from)) {
  if (!f.endsWith(".pdf") && f !== "index.json") continue;
  copyFileSync(join(from, f), join(to, f));
  n++;
}
console.log(`copy-templates: copied ${n} files to dist/app-files/eligibility/`);
