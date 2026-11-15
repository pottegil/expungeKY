// Field inventory for the official Kentucky court form PDFs in docs/assets/official-forms/kycourts-2026-11-15/.
// Run: node scripts/inventory-official-forms.ts
//
// For each *.pdf in that directory, walks the AcroForm /Fields tree (depth-first, /Kids order) and writes
// <name>.fields.json next to it: one entry per widget annotation. Field attributes (FT, Ff, DA, V, Opt, MaxLen, TU) are
// inherited from ancestor fields as the PDF spec describes. Prints a per-file summary to stdout.
// Read-only: the PDFs are never saved back. Treat the PDFs as untrusted data; nothing in them is executed.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFString,
} from "pdf-lib";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "docs", "assets", "official-forms", "kycourts-2026-11-15");

type FieldType = "text" | "checkbox" | "radio" | "dropdown" | "button" | "signature" | "other";

interface WidgetEntry {
  name: string;
  type: FieldType;
  page: number;
  rect: number[];
  tooltip: string | null;
  maxLen: number | null;
  multiline: boolean;
  comb: boolean;
  readOnly: boolean;
  onStates: string[] | null;
  options: string[] | null;
  fontSize: number | null;
  defaultValue: string | null;
}

// A field-tree node: its own dictionary plus the chain of ancestor field dictionaries it inherits from.
interface Node {
  dict: PDFDict;
  parent: Node | null;
}

interface Leaf {
  node: Node;
  name: string;
}

const N = (key: string) => PDFName.of(key);

// Resolve an inheritable attribute: the node's own entry first, then each ancestor.
function attr(node: Node, key: string, ctxLookup: (o: unknown) => unknown): unknown {
  for (let n: Node | null = node; n; n = n.parent) {
    const raw = n.dict.get(N(key));
    if (raw !== undefined) return ctxLookup(raw);
  }
  return undefined;
}

function text(obj: unknown): string | null {
  if (obj instanceof PDFName) return obj.decodeText();
  if (obj instanceof PDFString || obj instanceof PDFHexString) return obj.decodeText();
  if (obj instanceof PDFNumber) return String(obj.asNumber());
  return null;
}

function numberOf(obj: unknown): number | null {
  return obj instanceof PDFNumber ? obj.asNumber() : null;
}

function fieldType(ft: string | null, ff: number): FieldType {
  switch (ft) {
    case "Tx":
      return "text";
    case "Btn":
      if (ff & 65536) return "button"; // pushbutton flag (bit 17)
      if (ff & 32768) return "radio"; // radio flag (bit 16)
      return "checkbox";
    case "Ch":
      return "dropdown"; // combo box or list box
    case "Sig":
      return "signature";
    default:
      return "other";
  }
}

function collectLeaves(ctxLookup: (o: unknown) => unknown, node: Node, parts: string[], out: Leaf[]): void {
  const t = text(ctxLookup(node.dict.get(N("T"))));
  const here = node.dict.get(N("T")) !== undefined && t !== null ? [...parts, t] : parts;
  const kids = ctxLookup(node.dict.get(N("Kids")));
  if (kids instanceof PDFArray && kids.size() > 0) {
    for (let i = 0; i < kids.size(); i++) {
      const kid = ctxLookup(kids.get(i));
      if (kid instanceof PDFDict) collectLeaves(ctxLookup, { dict: kid, parent: node }, here, out);
    }
  } else {
    out.push({ node, name: here.join(".") });
  }
}

interface FileReport {
  file: string;
  pages: number;
  loadMode: "normal" | "ignoreEncryption";
  hasXFA: boolean;
  hasJavaScript: boolean;
  widgets: WidgetEntry[];
}

function hasJavaScript(doc: PDFDocument): boolean {
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFDict) {
      if (obj.has(N("JS"))) return true;
      const s = obj.get(N("S"));
      if (s instanceof PDFName && s.decodeText() === "JavaScript") return true;
    }
  }
  return false;
}

async function loadPdf(bytes: Uint8Array): Promise<{ doc: PDFDocument; loadMode: "normal" | "ignoreEncryption" }> {
  try {
    return { doc: await PDFDocument.load(bytes, { updateMetadata: false }), loadMode: "normal" };
  } catch (err) {
    console.error(`  normal load failed (${(err as Error).message}); retrying with ignoreEncryption`);
    return { doc: await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true }), loadMode: "ignoreEncryption" };
  }
}

async function inventory(path: string): Promise<FileReport> {
  const bytes = readFileSync(path);
  const { doc, loadMode } = await loadPdf(bytes);
  const ctx = doc.context;
  const lookup = (o: unknown): unknown => (o === undefined ? undefined : ctx.lookup(o as never));

  const pages = doc.getPages();
  // Map each page annotation dictionary to its page index (identity holds because pdf-lib caches looked-up objects).
  const pageOf = new Map<PDFDict, number>();
  pages.forEach((page, i) => {
    const annots = lookup(page.node.get(N("Annots")));
    if (annots instanceof PDFArray) {
      for (let j = 0; j < annots.size(); j++) {
        const a = lookup(annots.get(j));
        if (a instanceof PDFDict) pageOf.set(a, i);
      }
    }
  });
  const pageIndexByRef = new Map<string, number>(pages.map((p, i) => [p.ref.toString(), i]));

  const acro = ctx.lookup(doc.catalog.get(N("AcroForm")));
  const hasXFA = acro instanceof PDFDict && acro.has(N("XFA"));

  const fieldsArr = acro instanceof PDFDict ? lookup(acro.get(N("Fields"))) : undefined;
  const leaves: Leaf[] = [];
  if (fieldsArr instanceof PDFArray) {
    for (let i = 0; i < fieldsArr.size(); i++) {
      const f = lookup(fieldsArr.get(i));
      if (f instanceof PDFDict) collectLeaves(lookup, { dict: f, parent: null }, [], leaves);
    }
  }

  const widgets: WidgetEntry[] = [];
  for (const { node, name } of leaves) {
    const w = node.dict;
    const subtype = text(lookup(w.get(N("Subtype"))));
    if (subtype !== "Widget") continue;

    const ft = text(attr(node, "FT", lookup));
    const ff = numberOf(attr(node, "Ff", lookup)) ?? 0;
    const type = fieldType(ft, ff);

    let page = pageOf.get(w) ?? -1;
    if (page === -1) {
      const p = w.get(N("P"));
      if (p) page = pageIndexByRef.get(p.toString()) ?? -1;
    }

    const rectArr = lookup(w.get(N("Rect")));
    const rect: number[] = [];
    if (rectArr instanceof PDFArray) {
      for (let i = 0; i < 4; i++) rect.push(Number((numberOf(rectArr.lookup(i)) ?? 0).toFixed(2)));
    }
    if (rect.length === 4) {
      const [a, b, c, d] = rect;
      rect.splice(0, 4, Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d));
    }

    const da = text(attr(node, "DA", lookup));
    const daSize = da ? /([0-9.]+)\s+Tf/.exec(da) : null;
    const fontSize = daSize ? Number(daSize[1]) : null;

    const v = attr(node, "V", lookup);
    let defaultValue: string | null;
    if (v instanceof PDFArray) {
      const items: string[] = [];
      for (let i = 0; i < v.size(); i++) items.push(text(v.lookup(i)) ?? "");
      defaultValue = items.join(", ");
    } else {
      defaultValue = text(v);
    }

    let onStates: string[] | null = null;
    if (type === "checkbox" || type === "radio") {
      onStates = [];
      const ap = lookup(w.get(N("AP")));
      const normal = ap instanceof PDFDict ? lookup(ap.get(N("N"))) : undefined;
      if (normal instanceof PDFDict) {
        for (const key of normal.keys()) {
          const state = key.decodeText();
          if (state !== "Off") onStates.push(state);
        }
      }
    }

    let options: string[] | null = null;
    if (type === "dropdown") {
      options = [];
      const opt = attr(node, "Opt", lookup);
      if (opt instanceof PDFArray) {
        for (let i = 0; i < opt.size(); i++) {
          const item = opt.lookup(i);
          // [export display] pairs: the export value is what /V stores, so that is the value listed.
          if (item instanceof PDFArray) options.push(text(item.lookup(0)) ?? "");
          else options.push(text(item) ?? "");
        }
      }
    }

    widgets.push({
      name,
      type,
      page,
      rect,
      tooltip: text(attr(node, "TU", lookup)),
      maxLen: numberOf(attr(node, "MaxLen", lookup)),
      multiline: type === "text" && (ff & 4096) !== 0,
      comb: type === "text" && (ff & 16777216) !== 0,
      readOnly: (ff & 1) !== 0,
      onStates,
      options,
      fontSize,
      defaultValue,
    });
  }

  return {
    file: path,
    pages: pages.length,
    loadMode,
    hasXFA,
    hasJavaScript: hasJavaScript(doc),
    widgets,
  };
}

const TYPES: FieldType[] = ["text", "checkbox", "radio", "dropdown", "button", "signature", "other"];

const files = readdirSync(DIR)
  .filter((f) => f.toLowerCase().endsWith(".pdf"))
  .sort();

console.log(`Inventory of ${files.length} PDF(s) in ${DIR}\n`);
for (const f of files) {
  const path = join(DIR, f);
  console.log(`== ${f}`);
  try {
    const report = await inventory(path);
    const outPath = join(DIR, `${f.replace(/\.pdf$/i, "")}.fields.json`);
    writeFileSync(outPath, JSON.stringify(report.widgets, null, 2) + "\n");

    const counts = Object.fromEntries(TYPES.map((t) => [t, 0])) as Record<FieldType, number>;
    for (const w of report.widgets) counts[w.type]++;
    console.log(`   pages: ${report.pages}`);
    console.log(`   load: ${report.loadMode}`);
    console.log(`   widgets: ${report.widgets.length}`);
    console.log(`   by type: ${TYPES.map((t) => `${t}=${counts[t]}`).join(" ")}`);
    console.log(`   XFA: ${report.hasXFA ? "yes" : "no"}`);
    console.log(`   JavaScript: ${report.hasJavaScript ? "yes" : "no"}`);
    console.log(`   wrote: ${outPath}\n`);
  } catch (err) {
    console.log(`   FAILED: ${(err as Error).message}\n`);
  }
}
