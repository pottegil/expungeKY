// Copies the eligibility printout templates and the petition court forms (templates/<app>/*.pdf and index.json) into
// dist/app-files/<app>/, and the Unicode font with its licence (templates/fonts) into dist/app-files/fonts/,
// so the browser can fetch them when the user asks for a document. Run after `astro build`.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

function copyDir(name: string, accept: (f: string) => boolean): void {
  const from = join(root, "templates", name);
  const to = join(root, "dist", "app-files", name);
  mkdirSync(to, { recursive: true });
  let n = 0;
  for (const f of readdirSync(from)) {
    if (!accept(f)) continue;
    copyFileSync(join(from, f), join(to, f));
    n++;
  }
  console.log(`copy-templates: copied ${n} files to dist/app-files/${name}/`);
}

const forms = (f: string): boolean => f.endsWith(".pdf") || f === "index.json";
copyDir("eligibility", forms);
copyDir("petition", forms);
copyDir("petition/official", forms);
copyDir("fonts", (f) => f === "NotoSans-Regular.ttf" || f === "OFL.txt");
