// Renders every document of every placement scenario (tests/helpers/placement-scenarios.ts; synthetic answers only) for a
// human visual pass. Usage: node scripts/render-all-documents.ts <outDir>
// Writes <scenario>__<document>.pdf, one PNG per page beside it (pdftoppm, 80 dpi), the flattened preview of each fillable
// document as <scenario>__<document>__preview.pdf with its PNGs, and index.html, a contact sheet. Prints only file names.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { SCENARIOS, buildAll } from "../tests/helpers/placement-scenarios.ts";

const outArg = process.argv[2];
if (!outArg) {
  console.error("usage: node scripts/render-all-documents.ts <outDir>");
  process.exit(1);
}
const outDir = resolve(outArg);
mkdirSync(outDir, { recursive: true });

const sections: string[] = [];
for (const s of SCENARIOS) {
  sections.push(`<h2 id="${s.name}">${s.name}</h2><p>${s.note}</p>`);
  const asOffered = await buildAll(s);
  const previews = (await buildAll(s, false)).filter((_, i) => asOffered[i]!.writable);
  for (const [built, suffix] of [...asOffered.map((b) => [b, ""] as const), ...previews.map((b) => [b, "__preview"] as const)]) {
    const base = `${s.name}__${built.key}${suffix}`;
    writeFileSync(join(outDir, `${base}.pdf`), built.bytes);
    execFileSync("pdftoppm", ["-r", "80", "-png", join(outDir, `${base}.pdf`), join(outDir, base)], { stdio: ["ignore", "ignore", "pipe"] });
    const pages = readdirSync(outDir).filter((f) => f.startsWith(`${base}-`) && f.endsWith(".png")).sort();
    const images = pages.map((f) => `<a href="${f}"><img src="${f}" alt="${f}" loading="lazy"></a>`).join("");
    const body = `<h3><a href="${base}.pdf">${built.key}${suffix ? " (preview)" : ""}</a></h3><div>${images}</div>`;
    sections.push(suffix ? `<details><summary>${built.key}, flattened preview</summary>${body}</details>` : body);
    for (const f of [`${base}.pdf`, ...pages]) console.log(f);
  }
}
const nav = SCENARIOS.map((s) => `<li><a href="#${s.name}">${s.name}</a> (${s.note})</li>`).join("");
writeFileSync(
  join(outDir, "index.html"),
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>All documents</title>
<style>body{font:14px sans-serif;margin:1rem}img{width:340px;border:1px solid #999;margin:4px}h2{border-top:2px solid #333;padding-top:.5rem}</style>
<h1>All documents, synthetic answers</h1><ul>${nav}</ul>${sections.join("\n")}</html>\n`,
);
console.log("index.html");
