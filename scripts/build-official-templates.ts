// Builds templates/petition/official/{felony,misdemeanor,non-conviction,in-forma-pauperis}.pdf + index.json from the official
// Kentucky court blanks in docs/assets/official-forms/kycourts-2026-11-15/ (read-only evidence; never modified).
// Usage: node scripts/build-official-templates.ts [--out <dir>]   (--out writes everything into <dir>; used by the test.)
//
//   felony.pdf          496.3 (felony application) then 496.4 (order)
//   misdemeanor.pdf     496.2 (misdemeanor petition) then 496 (order)
//   non-conviction.pdf  497.2 (non-conviction petition) then 497 (order)
//   in-forma-pauperis.pdf  026 (fee waiver)
//
// What is kept: the pages with their content streams copied as the SAME raw (still encoded) bytes, so the decoded content is
// identical too; resources; every widget with its /AP, /MK, /BS, /DA, /Ff, /MaxLen, /Opt, /Q and the field hierarchy of kids.
// What changes: (1) one valueless parent field per source form ("P" petition, "O" order, "F" fee waiver) now holds that form's
// top-level fields, so names become P.27, O.Case.County, F.<name>; (2) the Print/Reset/Clear push buttons are removed (page
// /Annots and field tree); (3) JavaScript is removed (field and widget /AA, /A JavaScript actions; the catalog /Names,
// /OpenAction, and the AcroForm /CO calculation order are not carried over); (4) default values are cleared (/V, /DV, /I) and
// every checkbox is /Off; an appearance stream that shows a default text is replaced by one with only the widget's
// background and border (read-only text fields are the court's printed captions: they keep their value and appearance); (5) /NeedAppearances false; the AcroForm /DR font and encoding resources of both forms are merged
// (a name used by both forms with different content is an error). Page /Thumb, /PieceInfo, /StructParents, /LastModified and the
// tagged-PDF structure tree, outlines and XMP metadata are not carried over. The output has no dates or ids and is identical
// on every run.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFPage,
  PDFPageLeaf,
  PDFRawStream,
  PDFRef,
  PDFString,
  decodePDFRawStream,
} from "pdf-lib";
import type { OfficialSource, OfficialTemplateEntry, OfficialTemplateIndex, OfficialWidget } from "../src/pdf/petition/official-templates.ts";
import {
  FF,
  N,
  collectFields,
  decorationOps,
  fieldFlags,
  fieldType,
  fmt,
  inherited,
  isPushButton,
  parseDA,
  textOf,
  widgetOnState,
  widgetRect,
} from "../src/pdf/petition/official-fields.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const blanksDir = join(root, "docs/assets/official-forms/kycourts-2026-11-15");
const outIdx = process.argv.indexOf("--out");
const outDir = outIdx >= 0 ? resolve(process.argv[outIdx + 1]!) : join(root, "templates/petition/official");
mkdirSync(outDir, { recursive: true });

/** SHA-256 of each downloaded blank (pinned; a re-download that differs must be reviewed, then re-pinned here). */
const BLANK_SHA256: Record<string, string> = {
  "496.3": "3225f34ea85bb9e4649e41257530d40e9565a4a7b95628148ee115edced47eaa",
  "496.4": "70f9540b2a6ce517024c9b53815e964141e3641dd1a2b62a97af257146508182",
  "496.2": "5d1ca608d94911a3f2fa0ed168ea43da2d72e685b85c48b3c220ed5ea6896bde",
  "496": "4c4658780c576300d55f0262fd2455d6eae2a9b2d3e73972dece8a834ea1fdbd",
  "497.2": "080acd68f99ff84afb9b1d08721b5dbff516b8531f0ce53ca7ffc030e80f19e4",
  "497": "715c00db62e19f07f7dedde68e89309027f4ed9566198a3617cb9bb34a98368b",
  "026": "070d21d9283dd9c8beffd9b6ca241878def6d775011aabf88d1bfa6b718047ea",
};

const TEMPLATES: { key: string; sources: { form: string; prefix: string }[] }[] = [
  { key: "felony", sources: [{ form: "496.3", prefix: "P" }, { form: "496.4", prefix: "O" }] },
  { key: "misdemeanor", sources: [{ form: "496.2", prefix: "P" }, { form: "496", prefix: "O" }] },
  { key: "non-conviction", sources: [{ form: "497.2", prefix: "P" }, { form: "497", prefix: "O" }] },
  { key: "in-forma-pauperis", sources: [{ form: "026", prefix: "F" }] },
];

const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

/** Page keys not carried over (viewer thumbnails, Adobe private data, tag-tree links, edit time). */
const DROP_PAGE_KEYS = new Set(["Type", "Parent", "Thumb", "PieceInfo", "StructParents", "LastModified"]);

/** A string identifying an object's whole content (references followed, stream bytes hashed), to compare resources. */
function canon(doc: PDFDocument, obj: PDFObject, depth = 0): string {
  if (depth > 40) throw new Error("resource too deep to compare");
  const o = obj instanceof PDFRef ? doc.context.lookup(obj) : obj;
  if (o instanceof PDFRawStream) return `stream(${canon(doc, o.dict, depth + 1)},${sha256(o.contents)})`;
  if (o instanceof PDFDict) {
    return `<<${o.entries().map(([k, v]) => `${k.toString()} ${canon(doc, v, depth + 1)}`).sort().join(" ")}>>`;
  }
  if (o instanceof PDFArray) return `[${o.asArray().map((v) => canon(doc, v, depth + 1)).join(" ")}]`;
  return String(o);
}

interface Merged {
  da: string | undefined;
  /** "Font/Helv" -> canonical content, to detect a clash between the two forms of one template. */
  resources: Map<string, string>;
}

function copyForm(src: PDFDocument, dst: PDFDocument, prefix: string, merged: Merged, dr: PDFDict): PDFRef {
  const ctx = dst.context;
  const srcAcro = src.catalog.lookup(N("AcroForm"), PDFDict);
  const map = new Map<string, PDFRef>();

  // Fields and widgets that go: push buttons, and any parent left without kids.
  const dead = new Set<string>();
  const alive = (ref: PDFRef): boolean => {
    const d = src.context.lookup(ref, PDFDict);
    const kids = d.lookupMaybe(N("Kids"), PDFArray);
    const ok = kids ? kids.asArray().filter((k) => alive(k as PDFRef)).length > 0 : !isPushButton(d);
    if (!ok) dead.add(ref.tag);
    return ok;
  };
  const topRefs = srcAcro.lookup(N("Fields"), PDFArray).asArray() as PDFRef[];
  for (const r of topRefs) alive(r);

  const copy = (obj: PDFObject): PDFObject => {
    if (obj instanceof PDFRef) {
      const got = map.get(obj.tag);
      if (got) return got;
      const nr = ctx.nextRef();
      map.set(obj.tag, nr);
      ctx.assign(nr, copy(src.context.lookup(obj)!));
      return nr;
    }
    if (obj instanceof PDFRawStream) return PDFRawStream.of(copy(obj.dict) as PDFDict, obj.contents);
    if (obj instanceof PDFDict) {
      const d = PDFDict.withContext(ctx);
      for (const [k, v] of obj.entries()) d.set(k, copy(v));
      return d;
    }
    if (obj instanceof PDFArray) {
      const a = PDFArray.withContext(ctx);
      for (const v of obj.asArray()) {
        if (v instanceof PDFRef && dead.has(v.tag)) continue;
        a.push(copy(v));
      }
      return a;
    }
    return obj;
  };

  // Pages, byte-for-byte content. A widget's /P points back at its page, so the page's new reference is registered first.
  for (const srcPage of src.getPages()) {
    const node = srcPage.node;
    if (!node.has(N("MediaBox")) || !node.has(N("Resources"))) throw new Error(`${prefix}: a page inherits its MediaBox or Resources`);
    const nr = ctx.nextRef();
    map.set(srcPage.ref.tag, nr);
    const leaf = PDFPageLeaf.fromMapWithContext(new Map(), ctx, false);
    leaf.set(N("Type"), N("Page"));
    for (const [k, v] of node.entries()) {
      if (DROP_PAGE_KEYS.has(k.decodeText())) continue;
      if (k === N("Annots")) {
        // Annotations that are not widgets would need a look; there are none in these forms.
        const annots = (v instanceof PDFRef ? src.context.lookup(v) : v) as PDFArray;
        for (const a of annots.asArray()) {
          const ad = src.context.lookup(a, PDFDict);
          if (ad.get(N("Subtype")) !== N("Widget")) throw new Error(`${prefix}: a page has a non-widget annotation`);
        }
        const kept = PDFArray.withContext(ctx);
        for (const a of annots.asArray()) {
          if (dead.has((a as PDFRef).tag) || isPushButton(src.context.lookup(a, PDFDict))) continue;
          kept.push(copy(a));
        }
        leaf.set(k, kept);
        continue;
      }
      leaf.set(k, copy(v));
    }
    ctx.assign(nr, leaf);
    dst.addPage(PDFPage.of(leaf, nr, dst));
  }

  // The form's top-level fields under one valueless parent field.
  const rootDict = PDFDict.withContext(ctx);
  rootDict.set(N("T"), PDFString.of(prefix));
  const rootRef = ctx.register(rootDict);
  const kids = PDFArray.withContext(ctx);
  for (const r of topRefs) {
    if (dead.has(r.tag)) continue;
    const nr = copy(r) as PDFRef;
    ctx.lookup(nr, PDFDict).set(N("Parent"), rootRef);
    kids.push(nr);
  }
  rootDict.set(N("Kids"), kids);

  // AcroForm default appearance and resources, merged across the template's forms.
  const da = textOf(srcAcro.lookup(N("DA")));
  if (merged.da !== undefined && da !== merged.da) throw new Error(`${prefix}: default /DA differs between the forms`);
  merged.da = da;
  const srcDr = srcAcro.lookup(N("DR"), PDFDict);
  for (const cat of ["Font", "Encoding"]) {
    const res = srcDr.lookupMaybe(N(cat), PDFDict);
    if (!res) continue;
    let target = dr.lookupMaybe(N(cat), PDFDict);
    if (!target) {
      target = PDFDict.withContext(ctx);
      dr.set(N(cat), target);
    }
    for (const [k, v] of res.entries()) {
      const id = `${cat}/${k.decodeText()}`;
      const c = canon(src, v);
      const prev = merged.resources.get(id);
      if (prev === undefined) {
        merged.resources.set(id, c);
        target.set(k, copy(v));
      } else if (prev !== c) {
        throw new Error(`AcroForm resource ${id} differs between the forms of one template (form ${prefix})`);
      }
    }
  }
  return rootRef;
}

/** Field flag ReadOnly (bit 1). */
const readOnly = (d: PDFDict) => (fieldFlags(d) & 1) !== 0;

/** Strip scripts and default values from every field and widget below `rootRef`; blank the appearance of defaults. */
function clean(dst: PDFDocument, rootRefs: PDFRef[]): void {
  const ctx = dst.context;
  const stripCommon = (d: PDFDict) => {
    d.delete(N("AA"));
    const a = d.lookupMaybe(N("A"), PDFDict);
    if (a && a.get(N("S")) === N("JavaScript")) d.delete(N("A"));
    d.delete(N("JS"));
    if (!readOnly(d)) {
      // A read-only field is the court's own printing ("County", "LIST AGENCIES AND ADDRESSES HERE:"): it keeps its value.
      d.delete(N("V"));
      d.delete(N("DV"));
    }
    d.delete(N("I"));
    d.delete(N("StructParent"));
  };
  const walk = (ref: PDFRef): void => {
    const d = ctx.lookup(ref, PDFDict);
    stripCommon(d);
    for (const k of d.lookupMaybe(N("Kids"), PDFArray)?.asArray() ?? []) walk(k as PDFRef);
  };
  for (const r of rootRefs) walk(r);
  const { fields, widgets } = collectFields(dst);
  for (const f of fields) {
    const type = fieldType(f.dict);
    if (type === "checkbox") f.dict.set(N("V"), N("Off"));
  }
  for (const w of widgets) {
    const type = fieldType(w.dict);
    if (type === "checkbox") {
      w.dict.set(N("AS"), N("Off"));
      continue;
    }
    if (readOnly(w.dict)) continue;
    // A text or combo widget whose stored appearance shows a default text: keep only its background and border.
    const ap = w.dict.lookupMaybe(N("AP"), PDFDict);
    const n = ap?.lookup(N("N"));
    if (!(n instanceof PDFRawStream)) continue;
    const content = Buffer.from(decodePDFRawStream(n).decode()).toString("latin1");
    if (!/\bT[jJ]\b/.test(content)) continue;
    const [x1, y1, x2, y2] = widgetRect(w.dict);
    const width = x2 - x1;
    const height = y2 - y1;
    const stream = ctx.flateStream(`${decorationOps(width, height, w.dict)}/Tx BMC EMC `, {
      Type: "XObject",
      Subtype: "Form",
      FormType: 1,
      BBox: [0, 0, Number(fmt(width)), Number(fmt(height))],
      Matrix: [1, 0, 0, 1, 0, 0],
      Resources: {},
    });
    ap!.set(N("N"), ctx.register(stream));
  }
}

/** Drop every object not reachable from the catalog (the scripts and defaults cleaned out above were copied before). */
function dropUnreachable(dst: PDFDocument): void {
  const ctx = dst.context;
  const seen = new Set<string>();
  const visit = (o: PDFObject): void => {
    if (o instanceof PDFRef) {
      if (seen.has(o.tag)) return;
      seen.add(o.tag);
      visit(ctx.lookup(o)!);
    } else if (o instanceof PDFRawStream) visit(o.dict);
    else if (o instanceof PDFDict) for (const [, v] of o.entries()) visit(v);
    else if (o instanceof PDFArray) for (const v of o.asArray()) visit(v);
  };
  visit(ctx.trailerInfo.Root!);
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!seen.has(ref.tag)) ctx.delete(ref);
}

function widgetEntries(dst: PDFDocument, acroDa: string | undefined): OfficialWidget[] {
  // The page of a widget is the page whose /Annots lists it (a widget's own /P is missing in some blanks; set from /Annots).
  const pageIndex = new Map<string, number>();
  dst.getPages().forEach((p, i) => {
    for (const a of p.node.lookupMaybe(N("Annots"), PDFArray)?.asArray() ?? []) {
      pageIndex.set((a as PDFRef).tag, i);
      dst.context.lookup(a, PDFDict).set(N("P"), p.ref);
    }
  });
  const out: OfficialWidget[] = [];
  const { widgets } = collectFields(dst);
  for (const w of widgets) {
    const d = w.dict;
    const type = fieldType(d);
    const page = pageIndex.get(w.ref.tag);
    if (page === undefined) throw new Error(`${w.field.name}: widget without a page`);
    const da = parseDA(textOf(inherited(d, "DA")) ?? acroDa);
    const maxLen = inherited(d, "MaxLen");
    const q = inherited(d, "Q");
    let options: [string, string][] | null = null;
    if (type === "combo") {
      const opt = inherited(d, "Opt");
      if (!(opt instanceof PDFArray)) throw new Error(`${w.field.name}: combo without options`);
      options = opt.asArray().map((o) => {
        const e = o instanceof PDFRef ? dst.context.lookup(o) : o;
        if (e instanceof PDFArray) return [textOf(e.lookup(0))!, textOf(e.lookup(1))!] as [string, string];
        const s = textOf(e);
        if (s === undefined) throw new Error(`${w.field.name}: unreadable option`);
        return [s, s] as [string, string];
      });
    }
    const onState = type === "checkbox" ? widgetOnState(d) : null;
    if (type === "checkbox" && onState === null) throw new Error(`${w.field.name}: checkbox widget without an on-state`);
    out.push({
      name: w.field.name,
      type,
      page,
      rect: widgetRect(d),
      fontSize: da.fontSize,
      fontName: da.fontName,
      multiline: type === "text" && (fieldFlags(d) & FF.multiline) !== 0,
      maxLen: maxLen instanceof PDFNumber ? maxLen.asNumber() : null,
      align: q instanceof PDFNumber ? q.asNumber() : 0,
      onState,
      options,
    });
  }
  return out;
}

/**
 * Multi-line fields sit over printed rules (underscore runs): the y of each rule (PDF user space, top first) lets the filler put
 * one line of text on each rule. Found with poppler's `pdftotext -bbox` (needed at build time only): the underscore-only words
 * that lie across the widget's width inside its height. The drawn line is 0.139 text-box heights above the box's bottom (measured
 * at 288 dpi on the AOC-496.2 blank). Widgets with no such words get no `rules`.
 */
function addRules(bytes: Uint8Array, widgets: OfficialWidget[], pageHeights: number[]): void {
  const dir = mkdtempSync(join(tmpdir(), "official-rules-"));
  try {
    const file = join(dir, "t.pdf");
    writeFileSync(file, bytes);
    const words = new Map<number, { x1: number; x2: number; y: number }[]>();
    const SCALE = 4;
    const pixels = new Map<number, { w: number; h: number; data: Uint8Array }>();
    for (const page of new Set(widgets.filter((w) => w.multiline).map((w) => w.page))) {
      const out = execFileSync("pdftotext", ["-bbox", "-f", String(page + 1), "-l", String(page + 1), file, "-"], { encoding: "utf8", maxBuffer: 1 << 26 });
      const list: { x1: number; x2: number; y: number }[] = [];
      for (const m of out.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)) {
        if (!/^_+$/.test(m[5]!)) continue;
        const [x1, yMin, x2, yMax] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
        list.push({ x1, x2, y: Math.round((pageHeights[page]! - (yMax - 0.139 * (yMax - yMin))) * 100) / 100 });
      }
      words.set(page, list);
      // Keep only rules that are really drawn: some blanks hold underscore text that does not show (AOC-497.2 page 1, agencies).
      const pgm = execFileSync("pdftoppm", ["-gray", "-r", String(72 * SCALE), "-f", String(page + 1), "-l", String(page + 1), file], { maxBuffer: 1 << 28 });
      const head = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(pgm.subarray(0, 40).toString("latin1"))!;
      pixels.set(page, { w: Number(head[1]), h: Number(head[2]), data: pgm.subarray(head[0].length) });
    }
    const drawn = (page: number, y: number, x1: number, x2: number): boolean => {
      const img = pixels.get(page)!;
      const row = Math.round((pageHeights[page]! - y) * SCALE);
      for (let r = row - 1; r <= row + 1; r++) {
        let dark = 0;
        for (let x = Math.max(0, Math.floor(x1 * SCALE)); x < Math.min(img.w, Math.ceil(x2 * SCALE)); x++) if (img.data[r * img.w + x]! < 128) dark++;
        if (dark > 0.4 * (x2 - x1) * SCALE) return true;
      }
      return false;
    };
    for (const w of widgets) {
      if (!w.multiline) continue;
      const [x1, y1, x2, y2] = w.rect;
      const ys = (words.get(w.page) ?? []).filter((u) => u.x1 < x2 - (x2 - x1) / 2 && u.x2 > x1 + (x2 - x1) / 2 && u.y > y1 && u.y < y2 && drawn(w.page, u.y, x1, x2)).map((u) => u.y);
      if (ys.length > 0) w.rules = [...new Set(ys)].sort((a, b) => b - a);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function buildTemplate(key: string, sources: { form: string; prefix: string }[]): Promise<{ bytes: Uint8Array; entry: OfficialTemplateEntry }> {
  const dst = await PDFDocument.create({ updateMetadata: false });
  const ctx = dst.context;
  const merged: Merged = { da: undefined, resources: new Map() };
  const dr = PDFDict.withContext(ctx);
  const rootRefs: PDFRef[] = [];
  const srcInfo: OfficialSource[] = [];
  for (const s of sources) {
    const file = `${s.form}.pdf`;
    const bytes = new Uint8Array(readFileSync(join(blanksDir, file)));
    const digest = sha256(bytes);
    if (digest !== BLANK_SHA256[s.form]) throw new Error(`${file}: SHA-256 ${digest} does not match the pinned ${BLANK_SHA256[s.form]}`);
    const src = await PDFDocument.load(bytes, { updateMetadata: false });
    srcInfo.push({ form: s.form, file, sha256: digest, pages: src.getPageCount() });
    rootRefs.push(copyForm(src, dst, s.prefix, merged, dr));
    if (rootRefs.length === 1) {
      const lang = src.catalog.get(N("Lang"));
      if (lang) dst.catalog.set(N("Lang"), lang);
    }
  }
  const acro = PDFDict.withContext(ctx);
  acro.set(N("Fields"), ctx.obj(rootRefs));
  if (merged.da !== undefined) acro.set(N("DA"), PDFString.of(merged.da));
  acro.set(N("DR"), dr);
  acro.set(N("NeedAppearances"), ctx.obj(false));
  dst.catalog.set(N("AcroForm"), ctx.register(acro));
  clean(dst, rootRefs);

  dropUnreachable(dst);
  const widgets = widgetEntries(dst, merged.da); // also sets every widget's /P
  const bytes = await dst.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });
  addRules(bytes, widgets, dst.getPages().map((p) => p.getHeight()));
  const entry: OfficialTemplateEntry = {
    key,
    kind: "official",
    file: `${key}.pdf`,
    sha256: sha256(bytes),
    pages: dst.getPageCount(),
    pageSizes: dst.getPages().map((p) => ({ width: p.getWidth(), height: p.getHeight() })),
    sources: srcInfo,
    widgets,
  };
  return { bytes, entry };
}

const index: OfficialTemplateIndex = {};
for (const t of TEMPLATES) {
  const { bytes, entry } = await buildTemplate(t.key, t.sources);
  writeFileSync(join(outDir, entry.file), bytes);
  index[t.key] = entry;
  console.log(`${entry.file}: ${entry.pages} pages, ${entry.widgets.length} widgets, ${bytes.length} bytes`);
}

// One widget per line keeps the diff of a rebuilt index readable.
const entries = Object.values(index).map((e) => {
  const head = JSON.stringify({ ...e, widgets: "@@" }, null, 2).split("\n").join("\n  ");
  const widgets = `[\n${e.widgets.map((w) => `      ${JSON.stringify(w)}`).join(",\n")}\n    ]`;
  return `  ${JSON.stringify(e.key)}: ${head.replace('"@@"', widgets)}`;
});
writeFileSync(join(outDir, "index.json"), `{\n${entries.join(",\n")}\n}\n`);
