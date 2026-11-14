// Shared PDF test helpers: poppler text extraction, AcroForm widget dumps, word multisets, stream scans.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFRawStream, PDFString, decodePDFRawStream } from "pdf-lib";

/** Throws a clear error when poppler's pdftotext is missing; returns its version line. */
export function requirePdftotext(testFile: string): string {
  const r = spawnSync("pdftotext", ["-v"], { encoding: "utf8" });
  if (r.error) {
    throw new Error(`pdftotext (poppler) is required for ${testFile} but was not found on PATH. Install poppler (brew install poppler / apt install poppler-utils).`);
  }
  return (r.stderr || r.stdout).split("\n")[0]!;
}

/** `pdftotext -layout` (or other args) of in-memory PDF bytes. */
export function pdftotext(bytes: Uint8Array, args: string[] = ["-layout"]): string {
  const dir = mkdtempSync(join(tmpdir(), "pdftext-"));
  try {
    const file = join(dir, "doc.pdf");
    writeFileSync(file, bytes);
    // stderr is captured (poppler reports missing glyphs there), not shown.
    return execFileSync("pdftotext", [...args, file, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export interface WidgetDump {
  index: number;
  name: string;
  type: string;
  page: number;
  /** Decoded /V: text for text fields, the state name for buttons; null when absent. */
  v: string | null;
  /** /AS state name, null when absent. */
  as: string | null;
  /** Decoded normal appearance stream of a text field; null when it has none. */
  ap: string | null;
}

const N = (s: string) => PDFName.of(s);

export function decodeStream(s: PDFRawStream): string {
  return Buffer.from(decodePDFRawStream(s).decode()).toString("latin1");
}

/** Every widget of the AcroForm /Fields array, in order. */
export async function widgets(bytes: Uint8Array): Promise<WidgetDump[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const acro = doc.catalog.lookupMaybe(N("AcroForm"), PDFDict);
  const fields = acro?.lookupMaybe(N("Fields"), PDFArray);
  if (!fields) return [];
  const pageRefs = doc.getPages().map((p) => p.ref.toString());
  return fields.asArray().map((ref, index) => {
    const d = doc.context.lookup(ref, PDFDict);
    const t = d.get(N("T"));
    const v = d.get(N("V"));
    const ft = d.get(N("FT"))?.toString() ?? "";
    let ap: string | null = null;
    if (ft === "/Tx") {
      const n = d.lookupMaybe(N("AP"), PDFDict)?.lookup(N("N"));
      if (n instanceof PDFRawStream) ap = decodeStream(n);
    }
    return {
      index,
      name: t instanceof PDFString || t instanceof PDFHexString ? t.decodeText() : "",
      type: ft,
      page: pageRefs.indexOf(d.get(N("P"))?.toString() ?? ""),
      v: v === undefined ? null : v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : v.toString().replace(/^\//, ""),
      as: d.get(N("AS"))?.toString().replace(/^\//, "") ?? null,
      ap,
    };
  });
}

export async function pageGeometry(bytes: Uint8Array): Promise<{ width: number; height: number }[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  return doc.getPages().map((p) => p.getSize());
}

/** Whitespace-separated words of a text. */
export function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

/** Multiset difference: words only in `expected` (missing) and only in `actual` (extra), each sorted. */
export function wordDiff(expected: string, actual: string): { missing: string[]; extra: string[] } {
  const count = new Map<string, number>();
  for (const w of wordsOf(expected)) count.set(w, (count.get(w) ?? 0) + 1);
  for (const w of wordsOf(actual)) count.set(w, (count.get(w) ?? 0) - 1);
  const missing: string[] = [];
  const extra: string[] = [];
  for (const [w, n] of [...count].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    for (let i = 0; i < n; i++) missing.push(w);
    for (let i = 0; i < -n; i++) extra.push(w);
  }
  return { missing, extra };
}

/** Text of every indirect object; streams decoded where possible (dictionary + decoded data). */
export async function objectTexts(bytes: Uint8Array): Promise<{ ref: string; text: string; isForm: boolean }[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const out: { ref: string; text: string; isForm: boolean }[] = [];
  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      let data = "";
      try {
        data = decodeStream(obj);
      } catch {
        data = "";
      }
      const sub = obj.dict.get(N("Subtype"))?.toString();
      out.push({ ref: ref.toString(), text: obj.dict.toString() + "\n" + data, isForm: sub === "/Form" || sub === undefined });
    } else {
      out.push({ ref: ref.toString(), text: obj.toString(), isForm: false });
    }
  }
  return out;
}
