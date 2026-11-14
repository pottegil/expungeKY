// Builds review/: a side-by-side visual comparison of the PDFs our rebuild generates against the originals captured from the
// old system. Run: node scripts/make-review.ts   (needs poppler: pdftoppm, pdftotext). Output: review/index.html, summary.json,
// ours/<name>.pdf, img/<name>/*.png. The originals are referenced in place, never copied.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative, resolve } from "node:path";
import { deflateSync, inflateSync } from "node:zlib";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { attachments, loopAdd, loopContinue, makeApp, petitionDef, start, submit } from "../src/engine/index.ts";
import type { Answers, App, AppContent, State } from "../src/engine/index.ts";
import { fillPetitionDocument, flattenPreview, resolveDocumentValues } from "../src/pdf/petition/fill.ts";
import type { PetitionTemplateEntry, PetitionTemplateIndex } from "../src/pdf/petition/templates.ts";
import { fillPrintout } from "../src/pdf/eligibility-printout.ts";
import type { PrintoutSlots } from "../src/pdf/eligibility-printout.ts";

const root = resolve(import.meta.dirname, "..");
const out = join(root, "review");
const DPI = 60;
const PIXEL_THRESHOLD = 40; // max channel difference (0-255) for a pixel to count as different
const MODE_B_THRESHOLD = 0.05; // percentage points: mode (b) is shown only when it differs from (a) by more than this

const petitionSamples = join(root, "docs/04-petition-app/generated-samples");
const eligSamples = join(root, "docs/03-eligibility-app/generated-samples");
const liveDir = join(root, "docs/08-live-checks/pdf");
const petitionTemplates = join(root, "templates/petition");
const eligTemplates = join(root, "templates/eligibility");
const petitionIndex = JSON.parse(readFileSync(join(petitionTemplates, "index.json"), "utf8")) as PetitionTemplateIndex;
const app: App = makeApp(JSON.parse(readFileSync(join(root, "content/apps/petition.json"), "utf8")) as AppContent, petitionDef);

type Path = [string, Answers | null][];
interface Item {
  name: string; // unique id and file stem
  group: string;
  title: string;
  variant: string;
  origPath: string;
  build: () => Promise<Uint8Array>;
}

// ---- inventory (mirrors tests/documents-petition.test.ts and tests/documents-eligibility.test.ts) -------------------------

function replay(path: Path): State {
  let state = start(app);
  for (const [recorded, answer] of path) {
    const block = recorded.split(" ")[0]!;
    if (block.startsWith("REPEAT_LOOP")) state = loopAdd(app, state);
    else if (block.startsWith("TERMINATE_LOOP")) state = loopContinue(app, state);
    else if (answer === null) state = loopContinue(app, state);
    else {
      const r = submit(app, state, answer);
      if (!r.ok) throw new Error(`submit rejected: ${JSON.stringify(r.errors)}`);
      state = r.state;
    }
  }
  return state;
}

interface PSample { file: string; dir: string; gid: string; writable: boolean; path: Path; live: boolean }
const psamples = new Map<string, PSample>();
const manifest = JSON.parse(readFileSync(join(petitionSamples, "manifest.json"), "utf8")) as Record<
  string,
  { pdf: string; path: Path; attachment: { globalTemplateId: string; writable: boolean } }
>;
for (const m of Object.values(manifest)) {
  const file = basename(m.pdf);
  psamples.set(file, { file, dir: petitionSamples, gid: m.attachment.globalTemplateId, writable: m.attachment.writable, path: m.path, live: false });
}
for (const f of readdirSync(petitionSamples).filter((f) => f.startsWith("variant_") && f.endsWith(".path.json")).sort()) {
  const v = JSON.parse(readFileSync(join(petitionSamples, f), "utf8")) as {
    path: Path;
    templates: Record<string, { globalTemplateId: string; writable: boolean; templateName: string }>;
    files: string[];
  };
  for (const abs of v.files) {
    const file = basename(abs);
    const t = Object.values(v.templates).find((t) => file.includes(t.templateName.trim().replace(/ /g, "_")));
    if (!t) throw new Error(`no template for ${file}`);
    psamples.set(file, { file, dir: petitionSamples, gid: t.globalTemplateId, writable: t.writable, path: v.path, live: false });
  }
}
{
  // The one preview with no recorded path: any recorded acquittal edge into S58 for a District court case stands in.
  const edges = JSON.parse(readFileSync(join(root, "docs/04-petition-app/raw/edges.json"), "utf8")) as { to: string | null; path: Path }[];
  const answered = (e: { path: Path }, v: string, value: string) => e.path.some(([, a]) => a?.[v] === value);
  const e = edges.find((e) => e.to === "1571124" && answered(e, "___ivn_261", "Acquittal") && answered(e, "___ivn_485", "DISTRICT"))!;
  const file = "block1571124__Non_Conviction_Petition.pdf";
  psamples.set(file, { file, dir: petitionSamples, gid: "8", writable: false, path: e.path, live: false });
}
for (const file of readdirSync(liveDir).filter((f) => f.endsWith(".pdf")).sort()) {
  const m = /^(.*)__(\d+)(writable)?\.pdf$/.exec(file)!;
  const p = JSON.parse(readFileSync(join(liveDir, file.replace(/\.pdf$/, ".path.json")), "utf8")) as { path: Path };
  psamples.set(file, { file, dir: liveDir, gid: m[3] ? `${m[2]}*writable` : m[2]!, writable: !!m[3], path: p.path, live: true });
}

function groupOf(key: string): string {
  if (key === "felony") return "Felony";
  if (key === "misdemeanor") return "Misdemeanor";
  if (key === "non-conviction") return "Non-conviction";
  if (key.endsWith("addendum")) return "Addenda";
  if (key === "in-forma-pauperis") return "In Forma Pauperis";
  if (key === "redocket") return "Re-docket form";
  if (key === "sample-petition") return "Sample petition";
  return "Other";
}

const items: Item[] = [];
for (const s of [...psamples.values()].sort((a, b) => (a.file < b.file ? -1 : 1))) {
  const stem = s.file.replace(/\.pdf$/, "");
  // Group needs the template key, which comes from the engine; resolved lazily in build but grouping needs it now.
  const state = replay(s.path);
  const offered = attachments(app, state).find((a) => a.globalTemplateId === s.gid);
  if (!offered) throw new Error(`engine offers no ${s.gid} for ${s.file}`);
  const resolved = resolveDocumentValues(app, state, offered);
  const entry: PetitionTemplateEntry = petitionIndex[resolved.templateKey]!;
  items.push({
    name: stem,
    group: s.live ? "Extra cases captured from the live site" : groupOf(entry.key),
    title: entry.key + (s.writable ? " (final, fillable)" : " (preview, flattened)"),
    variant: stem.replace(/___.*$/, "").replace(/__.*$/, ""),
    origPath: join(s.dir, s.file),
    build: async () => {
      const t = new Uint8Array(readFileSync(join(petitionTemplates, entry.file)));
      return s.writable ? fillPetitionDocument(t, entry, resolved.values) : flattenPreview(t, entry, resolved.values);
    },
  });
}
{
  interface IndexEntry { key: string; globalTemplateId: string; templateName: string; file: string; slots: PrintoutSlots }
  const idx = JSON.parse(readFileSync(join(eligTemplates, "index.json"), "utf8")) as Record<string, IndexEntry>;
  const man = JSON.parse(readFileSync(join(eligSamples, "manifest.json"), "utf8")) as Record<string, { pdf: string; txt: string; path: [string, Record<string, unknown>][] }>;
  const DATE_RE = /(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}/;
  for (const e of Object.values(idx)) {
    const m = man[e.globalTemplateId]!;
    const rel = (p: string) => join(eligSamples, p.replace(/^generated-samples\//, ""));
    const txt = readFileSync(rel(m.txt), "utf8");
    const last = m.path[m.path.length - 1]![1];
    const label = Object.values(last).filter((v): v is string => typeof v === "string" && v !== "No").at(-1)!;
    const date = txt.match(DATE_RE)![0];
    items.push({
      name: `eligibility_${e.key}`,
      group: "Eligibility printouts",
      title: `eligibility printout: ${e.key}`,
      variant: e.templateName.trim(),
      origPath: rel(m.pdf),
      build: async () => fillPrintout(new Uint8Array(readFileSync(join(eligTemplates, e.file))), e.slots, { label, date }),
    });
  }
}
const GROUP_ORDER = ["Felony", "Misdemeanor", "Non-conviction", "Addenda", "In Forma Pauperis", "Re-docket form", "Sample petition", "Eligibility printouts", "Extra cases captured from the live site", "Other"];

// ---- PNG helpers ----------------------------------------------------------------------------------------------------------

interface Img { w: number; h: number; rgb: Uint8Array }
function decodePng(buf: Buffer): Img {
  let p = 8, w = 0, h = 0, ct = 0, depth = 8;
  const idat: Buffer[] = [];
  let plte: Buffer | null = null;
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("latin1", p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]!; ct = data[9]!; if (data[12] !== 0) throw new Error("interlaced PNG"); }
    else if (type === "PLTE") plte = Buffer.from(data);
    else if (type === "IDAT") idat.push(data);
    p += 12 + len;
  }
  if (depth !== 8) throw new Error(`unsupported PNG depth ${depth}`);
  const ch = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[ct]!;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * ch;
  const px = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]!, row = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[y * stride + x - ch]! : 0;
      const b = y > 0 ? px[(y - 1) * stride + x]! : 0;
      const c = x >= ch && y > 0 ? px[(y - 1) * stride + x - ch]! : 0;
      let v = raw[row + x]!;
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * stride + x] = v & 255;
    }
  }
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    if (ct === 2 || ct === 6) { rgb[i * 3] = px[i * ch]!; rgb[i * 3 + 1] = px[i * ch + 1]!; rgb[i * 3 + 2] = px[i * ch + 2]!; }
    else if (ct === 0 || ct === 4) { const g = px[i * ch]!; rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = g; }
    else { const k = px[i]! * 3; rgb[i * 3] = plte![k]!; rgb[i * 3 + 1] = plte![k + 1]!; rgb[i * 3 + 2] = plte![k + 2]!; }
  }
  return { w, h, rgb };
}
const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b: Buffer): number { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(type, 4, "latin1");
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}
/** 8-bit palette PNG. */
function encodePalettePng(w: number, h: number, idx: Uint8Array, palette: number[][]): Buffer {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 3;
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w + 1)] = 0; Buffer.from(idx.buffer, idx.byteOffset + y * w, w).copy(raw, y * (w + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("PLTE", Buffer.from(palette.flat())), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

interface PageCmp { pct: number; bbox: [number, number, number, number] | null; png: Buffer; sameSize: boolean }
function compare(a: Img, b: Img): PageCmp {
  const w = Math.max(a.w, b.w), h = Math.max(a.h, b.h);
  const idx = new Uint8Array(w * h);
  const at = (im: Img, x: number, y: number, c: number) => (x < im.w && y < im.h ? im.rgb[(y * im.w + x) * 3 + c]! : 255);
  let count = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let d = 0;
    for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(at(a, x, y, c) - at(b, x, y, c)));
    if (d > PIXEL_THRESHOLD) {
      idx[y * w + x] = 8; count++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    } else {
      const lum = (at(b, x, y, 0) + at(b, x, y, 1) + at(b, x, y, 2)) / 3; // faded copy of OUR page
      idx[y * w + x] = Math.min(7, Math.floor((255 - lum) / 256 * 8 * 0.45));
    }
  }
  const palette = [...Array(8).keys()].map((i) => { const v = 255 - Math.round((i / 7) * 130); return [v, v, v]; });
  palette.push([220, 20, 20]);
  return { pct: (count / (w * h)) * 100, bbox: count ? [x0, y0, x1, y1] : null, png: encodePalettePng(w, h, idx, palette), sameSize: a.w === b.w && a.h === b.h };
}

/** Page picture as a 16-level grey palette PNG (the pages are black text on white). */
function greyPng(im: Img): Buffer {
  const idx = new Uint8Array(im.w * im.h);
  for (let i = 0; i < idx.length; i++) idx[i] = Math.round(((im.rgb[i * 3]! + im.rgb[i * 3 + 1]! + im.rgb[i * 3 + 2]!) / 3) / 17);
  return encodePalettePng(im.w, im.h, idx, [...Array(16).keys()].map((i) => [i * 17, i * 17, i * 17]));
}
const saveGrey = (src: string | undefined, dest: string) => { if (src) writeFileSync(dest, greyPng(decodePng(readFileSync(src)))); };

// ---- rendering ------------------------------------------------------------------------------------------------------------

async function isFillable(bytes: Uint8Array): Promise<boolean> {
  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    const acro = doc.catalog.lookup(PDFName.of("AcroForm"));
    return acro instanceof PDFDict && acro.has(PDFName.of("Fields"));
  } catch { return false; }
}
async function withoutNeedAppearances(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const acro = doc.catalog.lookup(PDFName.of("AcroForm"));
  if (acro instanceof PDFDict) acro.delete(PDFName.of("NeedAppearances"));
  return doc.save({ useObjectStreams: false });
}
function render(pdf: string, dir: string, prefix: string): string[] {
  mkdirSync(dir, { recursive: true });
  execFileSync("pdftoppm", ["-png", "-r", String(DPI), pdf, join(dir, prefix)], { stdio: "pipe" });
  return readdirSync(dir).filter((f) => f.startsWith(prefix + "-") && f.endsWith(".png")).sort().map((f) => join(dir, f));
}
const text = (pdf: string) => execFileSync("pdftotext", ["-layout", pdf, "-"], { encoding: "utf8", maxBuffer: 1 << 26 });
const sameBytes = (a: string, b: string) => Buffer.compare(readFileSync(a), readFileSync(b)) === 0;

interface PageResult { page: number; a: { pct: number; bbox: PageCmp["bbox"]; sameSize: boolean }; b: { pct: number; bbox: PageCmp["bbox"]; sameSize: boolean }; showB: boolean }
interface DocResult {
  name: string; group: string; title: string; variant: string; original: string; ours: string; fillable: boolean;
  pagesOrig: number; pagesOurs: number; textIdentical: boolean; maxA: number; maxB: number; showB: boolean; pages: PageResult[]; error?: string;
}

// ---- main -----------------------------------------------------------------------------------------------------------------

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "ours"), { recursive: true });
mkdirSync(join(out, "img"), { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), "make-review-"));
const results: DocResult[] = [];
const sizeOf = (p: string) => statSync(p).size;

for (const it of items) {
  const res: DocResult = {
    name: it.name, group: it.group, title: it.title, variant: it.variant, original: relative(out, it.origPath), ours: `ours/${it.name}.pdf`,
    fillable: false, pagesOrig: 0, pagesOurs: 0, textIdentical: false, maxA: 0, maxB: 0, showB: false, pages: [],
  };
  try {
    const oursBytes = await it.build();
    const oursPath = join(out, "ours", `${it.name}.pdf`);
    writeFileSync(oursPath, oursBytes);
    const work = join(scratch, it.name);
    mkdirSync(work, { recursive: true });
    const origBytes = new Uint8Array(readFileSync(it.origPath));
    res.fillable = (await isFillable(origBytes)) || (await isFillable(oursBytes));
    res.textIdentical = text(it.origPath) === text(oursPath);
    const oa = render(it.origPath, work, "oa"), ua = render(oursPath, work, "ua");
    let ob = oa, ub = ua;
    if (res.fillable) {
      const po = join(work, "orig-nna.pdf"), pu = join(work, "ours-nna.pdf");
      writeFileSync(po, await withoutNeedAppearances(origBytes));
      writeFileSync(pu, await withoutNeedAppearances(oursBytes));
      ob = render(po, work, "ob"); ub = render(pu, work, "pb");
    }
    res.pagesOrig = oa.length; res.pagesOurs = ua.length;
    const n = Math.max(oa.length, ua.length);
    const imgDir = join(out, "img", it.name);
    mkdirSync(imgDir, { recursive: true });
    const blank = (im: Img | undefined, other: Img): Img => im ?? { w: other.w, h: other.h, rgb: new Uint8Array(other.w * other.h * 3).fill(255) };
    const pageRows: { a: PageCmp; b: PageCmp; files: [string | undefined, string | undefined, string | undefined, string | undefined] }[] = [];
    for (let i = 0; i < n; i++) {
      const A = oa[i] ? decodePng(readFileSync(oa[i]!)) : undefined, B = ua[i] ? decodePng(readFileSync(ua[i]!)) : undefined;
      const a = compare(blank(A, B!), blank(B, A!));
      let b = a;
      if (res.fillable) {
        const A2 = ob[i] ? decodePng(readFileSync(ob[i]!)) : undefined, B2 = ub[i] ? decodePng(readFileSync(ub[i]!)) : undefined;
        b = compare(blank(A2, B2!), blank(B2, A2!));
      }
      const showB = res.fillable && Math.abs(b.pct - a.pct) > MODE_B_THRESHOLD;
      const p = i + 1;
      writeFileSync(join(imgDir, `diff-a-${p}.png`), a.png);
      saveGrey(oa[i], join(imgDir, `orig-a-${p}.png`));
      saveGrey(ua[i], join(imgDir, `ours-a-${p}.png`));
      if (showB) {
        writeFileSync(join(imgDir, `diff-b-${p}.png`), b.png);
        saveGrey(ob[i], join(imgDir, `orig-b-${p}.png`));
        saveGrey(ub[i], join(imgDir, `ours-b-${p}.png`));
      }
      res.pages.push({ page: p, a: { pct: a.pct, bbox: a.bbox, sameSize: a.sameSize }, b: { pct: b.pct, bbox: b.bbox, sameSize: b.sameSize }, showB });
      pageRows.push({ a, b, files: [oa[i], ua[i], ob[i], ub[i]] });
    }
    res.maxA = Math.max(0, ...res.pages.map((p) => p.a.pct));
    res.maxB = Math.max(0, ...res.pages.map((p) => p.b.pct));
    res.showB = res.pages.some((p) => p.showB);
  } catch (e) {
    res.error = e instanceof Error ? e.message : String(e);
  }
  results.push(res);
}
rmSync(scratch, { recursive: true, force: true });

// ---- output ---------------------------------------------------------------------------------------------------------------

writeFileSync(join(out, "summary.json"), JSON.stringify({ dpi: DPI, pixelThreshold: PIXEL_THRESHOLD, documents: results }, null, 1));

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const fmt = (n: number) => (n === 0 ? "0" : n < 0.01 ? "<0.01" : n.toFixed(2));
const cls = (n: number) => (n === 0 ? "ok" : n < 0.5 ? "minor" : "diff");
const hasDiff = (r: DocResult) => !!r.error || !r.textIdentical || r.maxA > 0 || r.maxB > 0 || r.pagesOrig !== r.pagesOurs;
const groups = GROUP_ORDER.map((g) => [g, results.filter((r) => r.group === g)] as const).filter(([, rs]) => rs.length);

const summaryRows = groups.map(([g, rs]) => `<tr class="grp"><th colspan="6">${esc(g)}</th></tr>` + rs.map((r) =>
  `<tr class="doc ${hasDiff(r) ? "hasdiff" : "nodiff"}"><td><a href="#${esc(r.name)}">${esc(r.name)}</a><div class="sub">${esc(r.title)}</div></td>` +
  (r.error ? `<td colspan="5" class="diff">FAILED: ${esc(r.error)}</td>` :
  `<td>${r.pagesOrig === r.pagesOurs ? r.pagesOrig : `${r.pagesOrig} vs ${r.pagesOurs}`}</td><td class="${r.textIdentical ? "ok" : "diff"}">${r.textIdentical ? "yes" : "NO"}</td>` +
  `<td class="${cls(r.maxA)}">${fmt(r.maxA)}%</td><td class="${r.fillable ? cls(r.maxB) : ""}">${r.fillable ? fmt(r.maxB) + "%" : "same (flattened)"}</td><td>${r.fillable ? "fillable" : "flattened"}</td>`) + `</tr>`).join("")).join("");

const fig = (label: string, src: string | undefined) => `<figure><figcaption>${label}</figcaption>${src ? `<img loading="lazy" src="${src}" alt="${esc(label)}">` : `<div class="missing">no such page</div>`}</figure>`;
const sections = groups.map(([g, rs]) => `<h2 class="grouphead">${esc(g)}</h2>` + rs.map((r) => {
  if (r.error) return `<section class="docsec hasdiff" id="${esc(r.name)}"><h3>${esc(r.name)}</h3><p class="diff">Could not be generated: ${esc(r.error)}</p></section>`;
  const pages = r.pages.map((p) => {
    const d = `img/${r.name}`;
    const info = (m: PageResult["a"]) => `${fmt(m.pct)}% of the page differs${m.bbox ? ` (changes lie within the box x ${m.bbox[0]}-${m.bbox[2]}, y ${m.bbox[1]}-${m.bbox[3]} px)` : ""}${m.sameSize ? "" : ", page sizes differ"}`;
    const o = p.page <= r.pagesOrig, u = p.page <= r.pagesOurs;
    let h = `<div class="page"><h4>Page ${p.page}</h4><p class="mode">As poppler shows it normally: <span class="${cls(p.a.pct)}">${info(p.a)}</span></p><div class="row">` +
      fig("Original", o ? `${d}/orig-a-${p.page}.png` : undefined) + fig("Ours", u ? `${d}/ours-a-${p.page}.png` : undefined) + fig("Difference (red)", `${d}/diff-a-${p.page}.png`) + `</div>`;
    if (p.showB) h += `<p class="mode">As a viewer that does not rebuild form fields would show it: <span class="${cls(p.b.pct)}">${info(p.b)}</span></p><div class="row">` +
      fig("Original", o ? `${d}/orig-b-${p.page}.png` : undefined) + fig("Ours", u ? `${d}/ours-b-${p.page}.png` : undefined) + fig("Difference (red)", `${d}/diff-b-${p.page}.png`) + `</div>`;
    return h + `</div>`;
  }).join("");
  return `<section class="docsec ${hasDiff(r) ? "hasdiff" : "nodiff"}" id="${esc(r.name)}"><h3>${esc(r.name)}</h3><p class="sub">${esc(r.title)} &middot; ` +
    `<a href="${esc(r.original)}">open original PDF</a> &middot; <a href="${esc(r.ours)}">open our PDF</a> &middot; text identical: <b class="${r.textIdentical ? "ok" : "diff"}">${r.textIdentical ? "yes" : "no"}</b></p>${pages}</section>`;
}).join("")).join("");

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>ExpungeKY: original forms compared with the rebuild</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{font:16px/1.5 system-ui,-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#1d2330;background:#f4f5f8;margin:0}
header,main{max-width:1280px;margin:0 auto;padding:0 20px}
header{padding-top:24px}h1{margin:0 0 6px;font-size:28px}h2{margin-top:40px;font-size:22px}h3{margin:0 0 4px}h4{margin:14px 0 4px}
.intro{background:#fff;border-radius:10px;padding:14px 22px;box-shadow:0 1px 3px #0002}
.intro li{margin:4px 0}
table{border-collapse:collapse;width:100%;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px #0002}
th,td{padding:6px 10px;border-bottom:1px solid #e4e6ec;text-align:left;vertical-align:top;font-size:14px}
thead th{background:#26334d;color:#fff;position:sticky;top:0}
tr.grp th{background:#dfe4ef;font-size:15px}
.sub{color:#6a7284;font-size:13px}
.ok{color:#1c7c3a;font-weight:600}.minor{color:#a66a00;font-weight:600}.diff{color:#c01818;font-weight:700}
.bar{position:sticky;top:0;background:#26334d;color:#fff;padding:8px 20px;z-index:5}
.bar label{cursor:pointer}
.docsec{background:#fff;border-radius:10px;padding:16px 20px;margin:16px 0;box-shadow:0 1px 3px #0002}
.row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
figure{margin:0;text-align:center}figcaption{font-size:13px;color:#6a7284;margin-bottom:2px}
img{width:100%;height:auto;border:1px solid #cfd3dc;background:#fff}
.missing{padding:40px;border:1px dashed #c01818;color:#c01818}
.mode{margin:6px 0 4px;font-size:14px}
body.only .nodiff{display:none}
a{color:#1f56c4}
</style></head><body>
<div class="bar"><label><input type="checkbox" id="only"> Show only documents with differences</label></div>
<header><h1>Original forms compared with the rebuild</h1>
<div class="intro"><p>Every court form that the old ExpungeKY system produced was saved. The new site was given the same answers and produced its own copy of each form. This page puts the two side by side so you can see whether anything is different.</p>
<ul>
<li><b>Original</b> is what the old system produced. <b>Ours</b> is what the new site produces. <b>Difference</b> shows the page faded, with anything that is not the same drawn in <span class="diff">red</span>. A page with no red is identical to the eye.</li>
<li><b>Text identical</b> says whether the words on the whole document, read out by a PDF tool, are exactly the same.</li>
<li>Percentages are the share of the page that changed. Tiny values usually mean slight shifts of a letter. Bigger values deserve a look.</li>
<li>Some forms can be typed into. Different programs draw the typed-in answers differently. So those forms are checked two ways: as poppler (a common PDF program) draws them, and as a viewer that only shows the stored pictures of the fields would draw them. The second view appears only where it looks different.</li>
<li>The forms were drawn at low resolution (${DPI} dpi) to keep this page small. Open the PDFs with the links to see them at full size.</li>
<li>Use the switch at the top to hide documents that are identical.</li>
</ul></div></header>
<main><h2>Summary</h2>
<table><thead><tr><th>Document / case</th><th>Pages</th><th>Text identical</th><th>Largest page difference (normal view)</th><th>Largest page difference (stored field pictures only)</th><th>Kind</th></tr></thead><tbody>${summaryRows}</tbody></table>
${sections}
</main>
<script>document.getElementById("only").addEventListener("change",function(e){document.body.classList.toggle("only",e.target.checked)})</script>
</body></html>`;
writeFileSync(join(out, "index.html"), html);

// ---- console --------------------------------------------------------------------------------------------------------------

const allPages = results.flatMap((r) => r.pages.map((p) => ({ r, p })));
const idA = allPages.filter(({ p }) => p.a.pct === 0).length, idB = allPages.filter(({ p }) => p.b.pct === 0).length;
const worst = [...allPages].sort((x, y) => Math.max(y.p.a.pct, y.p.b.pct) - Math.max(x.p.a.pct, x.p.b.pct)).slice(0, 5);
const dirSize = (d: string): number => readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? dirSize(join(d, e.name)) : sizeOf(join(d, e.name))), 0);
console.log(`documents: ${results.length} (${results.filter((r) => r.error).length} failed), pages: ${allPages.length}`);
console.log(`pixel-identical pages: mode a ${idA}, mode b ${idB} (of ${allPages.length})`);
console.log(`documents with identical text: ${results.filter((r) => r.textIdentical).length}/${results.length}`);
console.log(`documents with any difference: ${results.filter(hasDiff).length}`);
console.log(`documents shown in mode b: ${results.filter((r) => r.showB).length}`);
console.log("worst pages:");
for (const { r, p } of worst) console.log(`  ${r.name} p${p.page}: a ${fmt(p.a.pct)}%, b ${fmt(p.b.pct)}%`);
console.log(`output: ${(dirSize(out) / 1e6).toFixed(1)} MB in ${out}`);
for (const r of results.filter((r) => r.error)) console.log(`FAILED ${r.name}: ${r.error}`);
void existsSync;
