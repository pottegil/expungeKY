// Placement helpers: build a document exactly as the browser does, then look at what is PRINTED (words and boxes from
// poppler, ruled lines from a raster, tick boxes from the PDF) with no knowledge of the mapping code or of field names.
// All coordinates are points with the origin at the TOP left of the page, y downwards.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFString, StandardFontEmbedder, StandardFonts } from "pdf-lib";
import type { App, State } from "../../src/engine/index.ts";
import type { DocumentRequest } from "../../src/apps/documents.ts";
import { petitionDocumentBuilder } from "../../src/apps/petition-documents.ts";
import { templateKeyFor } from "../../src/pdf/petition/templates.ts";

const root = resolve(import.meta.dirname, "../..");
const N = (s: string) => PDFName.of(s);

// ---- building ----------------------------------------------------------------------------------------------------------

const files = new Map<string, Uint8Array>();
const file = (rel: string): Uint8Array => {
  let b = files.get(rel);
  if (!b) files.set(rel, (b = new Uint8Array(readFileSync(join(root, "templates", rel)))));
  return b;
};

export interface Offered {
  globalTemplateId: string;
  writable?: boolean;
}

export interface Built {
  key: string;
  writable: boolean;
  bytes: Uint8Array;
  /** The unfilled template the document was made from. */
  blank: Uint8Array;
}

// The browser's own builder runs here; only its same-origin GETs are answered from templates/ on disk. Each build has its
// own URL prefix, so the template it asked for is known (that file is the document's blank form).
const HOST = "/placement-";
const fetched = new Map<string, string[]>();
let builds = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const m = typeof input === "string" ? new RegExp(`^${HOST}(\\d+)/(.+)$`).exec(input) : null;
  if (!m) return realFetch(input, init);
  fetched.get(m[1]!)?.push(m[2]!);
  return new Response(file(m[2]!).slice() as BodyInit);
}) as typeof fetch;

/** A document as the browser builds it. `writable` overrides the offer's own (true: fillable final, false: flattened preview). */
export async function buildDocument(app: App, state: State, offered: Offered, writable = offered.writable ?? offered.globalTemplateId.endsWith("*writable")): Promise<Built> {
  const id = String(builds++);
  fetched.set(id, []);
  const build = petitionDocumentBuilder(`${HOST}${id}/petition/`);
  const done = await build({ app, state, offered: { ...offered, writable } as DocumentRequest["offered"], label: "" });
  const pdfs = fetched.get(id)!.filter((f) => f.endsWith(".pdf"));
  fetched.delete(id);
  if (pdfs.length !== 1) throw new Error(`expected one template, the builder read ${pdfs.length}`);
  return { key: templateKeyFor(offered.globalTemplateId), writable, bytes: done.bytes, blank: file(pdfs[0]!) };
}

/**
 * The same document without the AcroForm's /NeedAppearances flag. With the flag, a viewer may draw the field text itself
 * (poppler, Acrobat do); without it every viewer shows the appearance streams stored in the file. Null when the flag is
 * not set, so that both views are the same.
 */
export async function withStoredAppearances(built: Built): Promise<Built | null> {
  const doc = await PDFDocument.load(built.bytes, { updateMetadata: false });
  const form = doc.catalog.lookupMaybe(N("AcroForm"), PDFDict);
  if (form?.get(N("NeedAppearances"))?.toString() !== "true") return null;
  form.delete(N("NeedAppearances"));
  return { ...built, bytes: await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false }) };
}

// ---- words -------------------------------------------------------------------------------------------------------------

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Word extends Box {
  text: string;
  /** 0-based page. */
  page: number;
  /** Measured baseline and ink box (words of the blank form only, see measureInk). */
  base?: number;
  inkBox?: Box;
}

const inTemp = <T>(bytes: Uint8Array, fn: (file: string, dir: string) => T): T => {
  const dir = mkdtempSync(join(tmpdir(), "placement-"));
  try {
    const f = join(dir, "doc.pdf");
    writeFileSync(f, bytes);
    return fn(f, dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const unescape = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#x?[0-9a-fA-F]+;/g, " ").replace(/&amp;/g, "&");

/** Every word of every page with its box (`pdftotext -bbox-layout`), as poppler groups them. */
export function extractWords(bytes: Uint8Array): Word[][] {
  const html = inTemp(bytes, (f) => execFileSync("pdftotext", ["-bbox-layout", f, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] }));
  return html.split("<page ").slice(1).map((chunk, page) =>
    [...chunk.matchAll(/<word xMin="([-\d.]+)" yMin="([-\d.]+)" xMax="([-\d.]+)" yMax="([-\d.]+)">([\s\S]*?)<\/word>/g)].map((m) => ({
      page, x0: Number(m[1]), y0: Number(m[2]), x1: Number(m[3]), y1: Number(m[4]), text: unescape(m[5]!),
    })),
  );
}

const helvetica = StandardFontEmbedder.for(StandardFonts.Helvetica as unknown as Parameters<typeof StandardFontEmbedder.for>[0]);
const widthOf = (s: string): number => {
  try {
    return helvetica.widthOfTextAtSize(s, 1000);
  } catch {
    return s.length * 550;
  }
};

/** Printed words without fill-in underscores and tabs: "____PHONE" -> "PHONE" with the box narrowed (Helvetica proportions). */
export function trimUnderscores(words: Word[]): Word[] {
  return words.flatMap((w) => {
    if (!/[_\t]/.test(w.text)) return [w];
    // A tab has no known width: what stands before the first one is placed from the left, what follows the last from the right.
    const parts = w.text.split(/\t+/);
    const total = widthOf(w.text.replace(/\t+/g, "")) || 1;
    const size = parts.length > 1 ? (w.y1 - w.y0) / 1.331 / 1000 : (w.x1 - w.x0) / total;
    return parts.flatMap((part, k) => {
      const start = k === 0 ? w.x0 : w.x1 - widthOf(part) * size;
      return [...part.matchAll(/[^_]+/g)].map((m) => {
        const x0 = start + widthOf(part.slice(0, m.index)) * size;
        return { ...w, text: m[0], x0, x1: x0 + widthOf(m[0]) * size };
      });
    });
  });
}

const contentsOf = (doc: PDFDocument, i: number): { streams: PDFRawStream[]; refs: PDFRef[] } => {
  const raw = doc.getPage(i).node.get(N("Contents"));
  const r = raw instanceof PDFRef ? doc.context.lookup(raw) : raw;
  const refs = (r instanceof PDFArray ? r.asArray() : [raw]) as PDFRef[];
  return { refs, streams: refs.map((x) => doc.context.lookup(x) as PDFRawStream) };
};
const b64 = (s: PDFRawStream) => Buffer.from(s.contents).toString("base64");

/**
 * The document without the blank form's own page content: only what was added (field appearances, or the streams a preview
 * appends) stays, so an answer is read cleanly even where it lies over a printed "______". Throws when the document does not
 * carry the blank's page content unchanged.
 */
export async function answerLayer(built: Pick<Built, "bytes" | "blank">): Promise<Uint8Array> {
  const doc = await PDFDocument.load(built.bytes, { updateMetadata: false });
  const blank = await PDFDocument.load(built.blank, { updateMetadata: false });
  if (doc.getPageCount() !== blank.getPageCount()) throw new Error("page count differs from the blank form");
  for (let i = 0; i < doc.getPageCount(); i++) {
    const own = new Map<string, number>();
    for (const s of contentsOf(blank, i).streams) own.set(b64(s), (own.get(b64(s)) ?? 0) + 1);
    const { refs, streams } = contentsOf(doc, i);
    const keep = refs.filter((_, k) => {
      const key = b64(streams[k]!);
      const n = own.get(key) ?? 0;
      if (n === 0) return true;
      own.set(key, n - 1);
      return false;
    });
    if ([...own.values()].some((n) => n > 0)) throw new Error(`page ${i + 1}: the blank form's own printing was changed`);
    doc.getPage(i).node.set(N("Contents"), doc.context.obj(keep));
  }
  return doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });
}

// ---- ruled lines and boxes (from a raster of the blank: works for underscores and for drawn lines alike) ----------------

export interface Rule {
  page: number;
  x0: number;
  x1: number;
  y: number;
}


const DPI = 144;
const PX = DPI / 72;

/** One page rendered in grey. */
export interface Raster {
  width: number;
  height: number;
  px: Uint8Array;
}

export function rasterize(bytes: Uint8Array): Raster[] {
  return inTemp(bytes, (f, dir) => {
    execFileSync("pdftoppm", ["-r", String(DPI), "-gray", f, join(dir, "p")], { stdio: ["ignore", "ignore", "pipe"] });
    return readdirSync(dir)
      .filter((n) => n.endsWith(".pgm"))
      .sort()
      .map((n) => {
        const buf = readFileSync(join(dir, n));
        const head = /^P5\s+(\d+)\s+(\d+)\s+\d+\s/.exec(buf.subarray(0, 40).toString("latin1"))!;
        return { width: Number(head[1]), height: Number(head[2]), px: buf.subarray(head[0].length) };
      });
  });
}

const DARK = 140;

/** Straight printed lines at least `minLength` pt long. `vertical`: x0..x1 is the y range and y the x. */
export function straightLines({ width, height, px }: Raster, page: number, vertical: boolean, minLength = 30): Rule[] {
  const [outer, inner] = vertical ? [width, height] : [height, width];
  const runs: Rule[] = [];
  for (let o = 0; o < outer; o++) {
    let from = -1;
    for (let i = 0; i <= inner; i++) {
      const dark = i < inner && px[vertical ? i * width + o : o * width + i]! < 160;
      if (dark && from < 0) from = i;
      if (!dark && from >= 0) {
        if ((i - from) / PX >= minLength) {
          const r = { page, x0: from / PX, x1: i / PX, y: o / PX };
          const prev = runs.find((p) => Math.abs(p.y - r.y) <= 1.6 && Math.abs(p.x0 - r.x0) < 4 && Math.abs(p.x1 - r.x1) < 4);
          if (prev) prev.y = r.y;
          else runs.push(r);
        }
        from = -1;
      }
    }
  }
  return runs;
}

/** Dark pixels of a region: how many, and the box around them. */
export function inkIn({ width, height, px }: Raster, b: Box): { count: number; box: Box } {
  let count = 0;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let y = Math.max(0, Math.floor(b.y0 * PX)); y < Math.min(height, Math.ceil(b.y1 * PX)); y++)
    for (let x = Math.max(0, Math.floor(b.x0 * PX)); x < Math.min(width, Math.ceil(b.x1 * PX)); x++)
      if (px[y * width + x]! < DARK) {
        count++;
        x0 = Math.min(x0, x / PX);
        x1 = Math.max(x1, (x + 1) / PX);
        y0 = Math.min(y0, y / PX);
        y1 = Math.max(y1, (y + 1) / PX);
      }
  return { count, box: { x0, y0, x1, y1 } };
}

/**
 * The words that are really visible on the page (some forms carry text hidden under a white field), with their measured ink
 * and baseline: poppler's boxes depend on each font's declared ascent, so the baseline is read off the rendering, per box
 * height, from words without descenders.
 */
export function measureInk(words: Word[], raster: Raster): Word[] {
  const seen = words.map((w) => ({ w, ink: inkIn(raster, w) })).filter((x) => x.ink.count > 2);
  const cls = (w: Word) => (w.y1 - w.y0).toFixed(1);
  const ratios = new Map<string, number[]>();
  for (const { w, ink } of seen) {
    if (!/^[A-Za-z0-9]*$/.test(w.text) || /[gjpqyQJ]/.test(w.text) || w.text.length < 2) continue;
    const list = ratios.get(cls(w)) ?? [];
    list.push((ink.box.y1 - w.y0) / (w.y1 - w.y0));
    ratios.set(cls(w), list);
  }
  return seen.map(({ w, ink }) => {
    const list = ratios.get(cls(w))?.sort((a, b) => a - b);
    const ratio = list?.[Math.floor(list.length / 2)] ?? 0.776;
    return { ...w, base: w.y0 + ratio * (w.y1 - w.y0), inkBox: ink.box };
  });
}

// ---- tick boxes --------------------------------------------------------------------------------------------------------

export interface TickBox extends Box {
  page: number;
  on: boolean;
}

/** Every checkbox / radio widget of a fillable document, by position only. */
export async function tickBoxes(bytes: Uint8Array): Promise<TickBox[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const out: TickBox[] = [];
  doc.getPages().forEach((page, i) => {
    const { height } = page.getSize();
    for (const ref of page.node.lookupMaybe(N("Annots"), PDFArray)?.asArray() ?? []) {
      const d = doc.context.lookup(ref, PDFDict);
      let ft: unknown;
      for (let p: PDFDict | undefined = d; p && !ft; p = p.lookupMaybe(N("Parent"), PDFDict)) ft = p.get(N("FT"));
      if (ft !== N("Btn")) continue;
      const [a, b, c, e] = d.lookup(N("Rect"), PDFArray).asArray().map((n) => (n as PDFNumber).asNumber()) as [number, number, number, number];
      const as = d.get(N("AS"))?.toString() ?? "/Off";
      out.push({ page: i, x0: Math.min(a, c), x1: Math.max(a, c), y0: height - Math.max(b, e), y1: height - Math.min(b, e), on: as !== "/Off" });
    }
  });
  return out;
}

/** Text field widgets with their stored value, by position only (for "stored value equals what is drawn"). */
export async function storedTexts(bytes: Uint8Array): Promise<(Box & { page: number; value: string })[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const out: (Box & { page: number; value: string })[] = [];
  doc.getPages().forEach((page, i) => {
    const { height } = page.getSize();
    for (const ref of page.node.lookupMaybe(N("Annots"), PDFArray)?.asArray() ?? []) {
      const d = doc.context.lookup(ref, PDFDict);
      const get = (k: string) => {
        for (let p: PDFDict | undefined = d; p; p = p.lookupMaybe(N("Parent"), PDFDict)) {
          const v = p.lookup(N(k));
          if (v !== undefined) return v;
        }
        return undefined;
      };
      const ft = get("FT");
      if (ft !== N("Tx") && ft !== N("Ch")) continue;
      const v = get("V");
      let value = v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : "";
      const opt = get("Opt");
      if (opt instanceof PDFArray)
        for (const o of opt.asArray()) {
          const pair = doc.context.lookup(o);
          const str = (x: unknown) => (x instanceof PDFString || x instanceof PDFHexString ? x.decodeText() : "");
          if (pair instanceof PDFArray && str(pair.lookup(0)) === value) value = str(pair.lookup(1));
        }
      const [a, b, c, e] = d.lookup(N("Rect"), PDFArray).asArray().map((n) => (n as PDFNumber).asNumber()) as [number, number, number, number];
      out.push({ page: i, x0: Math.min(a, c), x1: Math.max(a, c), y0: height - Math.max(b, e), y1: height - Math.min(b, e), value });
    }
  });
  return out;
}
