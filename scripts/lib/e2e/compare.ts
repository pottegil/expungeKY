// Compare the PDF the browser downloaded with the one built in Node. Differences are reported by field name, page number and
// word position only, never with the text or the value.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFDocument, PDFName } from "pdf-lib";
import { collectFields, inherited, textOf } from "../../../src/pdf/petition/official-fields.ts";

function withFile<T>(bytes: Uint8Array, fn: (file: string, dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "e2e-pdf-"));
  try {
    const file = join(dir, "doc.pdf");
    writeFileSync(file, bytes);
    return fn(file, dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const poppler = (cmd: string, args: string[]): string =>
  execFileSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });

export const extractedText = (bytes: Uint8Array, args: string[]): string => withFile(bytes, (f) => poppler("pdftotext", [...args, f, "-"]));

interface Word {
  box: number[];
  text: string;
}

function bboxPages(bytes: Uint8Array): Word[][] {
  const xml = withFile(bytes, (f) => poppler("pdftotext", ["-bbox-layout", f, "-"]));
  return xml
    .split("<page ")
    .slice(1)
    .map((page) =>
      [...page.matchAll(/<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">([^<]*)<\/word>/g)].map((m) => ({
        box: [1, 2, 3, 4].map((i) => Number(m[i])),
        text: m[5]!,
      })),
    );
}

/** A hash of each page as drawn (poppler at 50 dpi): ticks and marks that are not text. */
function rasters(bytes: Uint8Array): string[] {
  return withFile(bytes, (f, dir) => {
    poppler("pdftoppm", ["-r", "50", "-png", f, join(dir, "p")]);
    return readdirSync(dir)
      .filter((n) => n.endsWith(".png"))
      .sort()
      .map((n) => createHash("sha256").update(readFileSync(join(dir, n))).digest("hex"));
  });
}

/** Field name -> /V, plus "name#i" -> /AS for every widget. */
async function fieldStates(bytes: Uint8Array): Promise<{ pages: number; states: Map<string, string> }> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const states = new Map<string, string>();
  collectFields(doc).fields.forEach((f, n) => {
    const key = f.name === "" ? `(unnamed field ${n})` : f.name;
    const v = inherited(f.dict, "V");
    states.set(key, v === undefined ? "" : (textOf(v) ?? String(v)));
    f.widgets.forEach((w, i) => states.set(`${key}#${i}`, String(w.dict.get(PDFName.of("AS")) ?? "")));
  });
  return { pages: doc.getPageCount(), states };
}

/** Differences between the downloaded document and the Node-built one; empty when they agree. */
export async function comparePdfs(downloaded: Uint8Array, expected: Uint8Array): Promise<string[]> {
  const out: string[] = [];
  const [a, b] = await Promise.all([fieldStates(downloaded), fieldStates(expected)]);
  if (a.pages !== b.pages) out.push(`page count ${a.pages}, expected ${b.pages}`);
  for (const name of new Set([...a.states.keys(), ...b.states.keys()])) {
    if (!a.states.has(name)) out.push(`field missing: ${name}`);
    else if (!b.states.has(name)) out.push(`extra field: ${name}`);
    else if (a.states.get(name) !== b.states.get(name)) out.push(`field differs: ${name}`);
  }
  const wa = bboxPages(downloaded);
  const wb = bboxPages(expected);
  for (let p = 0; p < Math.max(wa.length, wb.length); p++) {
    const x = wa[p] ?? [];
    const y = wb[p] ?? [];
    if (x.length !== y.length) out.push(`page ${p + 1}: ${x.length} words, expected ${y.length}`);
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      const moved = x[i]!.box.some((v, k) => Math.abs(v - y[i]!.box[k]!) > 0.5);
      if (moved || x[i]!.text !== y[i]!.text) {
        out.push(`page ${p + 1}: word ${moved ? "moved" : "differs"} at (${y[i]!.box[0]!.toFixed(1)}, ${y[i]!.box[1]!.toFixed(1)})`);
        break;
      }
    }
  }
  const ra = rasters(downloaded);
  const rb = rasters(expected);
  for (let p = 0; p < Math.max(ra.length, rb.length); p++) if (ra[p] !== rb[p]) out.push(`page ${p + 1}: rendered image differs`);
  return out;
}
