// Renders the filled official templates for review: for every registered official mapping (OFFICIAL_MAPPINGS) and every
// recorded answer path whose flow offers that template, the filled final PDF and one PNG per page (pdftoppm, 80 dpi).
// Usage: node scripts/render-petition-review.ts <outDir>
// Output names: <template>__<sample>.pdf and <template>__<sample>-<page>.png. The paths are synthetic test data
// (docs/04-petition-app/generated-samples, docs/08-live-checks/pdf), never real answers. Prints only the file names written.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fillOfficialDocument } from "../src/pdf/petition/fill-official.ts";
import { OFFICIAL_MAPPINGS } from "../src/pdf/petition/mappings/index.ts";
import type { OfficialTemplateIndex } from "../src/pdf/petition/official-templates.ts";
import { resolveOfficialValues } from "../src/pdf/petition/resolve-official.ts";
import { loadPathSamples, loadPetitionApp, offeredTemplateKeys, replayPath } from "./lib/petition-samples.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outArg = process.argv[2];
if (!outArg) {
  console.error("usage: node scripts/render-petition-review.ts <outDir>");
  process.exit(1);
}
const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });

const templates = join(root, "templates/petition/official");
const index = JSON.parse(readFileSync(join(templates, "index.json"), "utf8")) as OfficialTemplateIndex;
const font = new Uint8Array(readFileSync(join(root, "templates/fonts/NotoSans-Regular.ttf")));
const app = loadPetitionApp();

for (const sample of loadPathSamples()) {
  const state = replayPath(app, sample.path);
  for (const key of offeredTemplateKeys(app, state)) {
    if (!(key in OFFICIAL_MAPPINGS)) continue;
    const entry = index[key]!;
    const { values } = resolveOfficialValues(app, state, key, entry);
    const { bytes } = await fillOfficialDocument(new Uint8Array(readFileSync(join(templates, entry.file))), entry, values, { unicodeFont: font });
    const base = `${key}__${sample.name}`;
    writeFileSync(join(outDir, `${base}.pdf`), bytes);
    execFileSync("pdftoppm", ["-r", "80", "-png", join(outDir, `${base}.pdf`), join(outDir, base)]);
  }
}
for (const f of readdirSync(outDir).sort()) console.log(f);
