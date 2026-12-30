// Builds templates/petition/<key>.pdf + index.json and src/pdf/petition/constants.json from the captured petition-app samples
// (docs/04-petition-app/generated-samples). Usage: node scripts/build-petition-templates.ts [--out <dir>]
// (--out writes every output, constants.json included, into <dir>; used by the reproducibility test.)
//
// Fillable templates: one captured FINAL sample per form, chosen deliberately (the manifest's own sample for the final
// global template id), after verifying that every other captured final of the same form has the identical field inventory
// (name, type, page, rect, DA, flags; per widget, in /Fields order) and identical page content streams. Every text value
// (/V) and its appearance stream (/AP) is removed, every checkbox is set to /Off (its /Yes and /Off appearance streams, which
// only define how the box looks when ticked, are kept), and objects no longer reachable (the old appearance streams, which
// held the [Vxx] tokens) are dropped. Nothing else changes: same pages, same object numbers, no metadata update.
//
// constants.json: the constant texts printed in form fields, EXTRACTED here from the samples' field values and preview
// overlays (never typed): a value is a constant when it is neither a [Vxx] token nor an answer on the sample's recorded path.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFString,
  decodePDFRawStream,
} from "pdf-lib";
import type { PetitionTemplateEntry, PetitionTemplateIndex, TemplateField } from "../src/pdf/petition/templates.ts";
import { SAMPLE_FORM, TEMPLATE_KEYS } from "../src/pdf/petition/templates.ts";
import { ADDED, FIT, OVERRIDES } from "./petition-template-overrides.ts";
import { decodeWinAnsi } from "../src/pdf/petition/winansi.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const samplesDir = join(root, "docs/04-petition-app/generated-samples");
const outIdx = process.argv.indexOf("--out");
const outDir = outIdx >= 0 ? resolve(process.argv[outIdx + 1]!) : join(root, "templates/petition");
const constantsOut = outIdx >= 0 ? join(outDir, "constants.json") : join(root, "src/pdf/petition/constants.json");
mkdirSync(outDir, { recursive: true });

// ---- the sample set -----------------------------------------------------------------------------------------------

type Path = [string, Record<string, unknown> | null][];
interface Sample { file: string; path: Path | null; globalTemplateId: string }

const manifest = JSON.parse(readFileSync(join(samplesDir, "manifest.json"), "utf8")) as Record<
  string,
  { pdf: string; path: Path; attachment: { globalTemplateId: string } }
>;
const samples = new Map<string, Sample>();
for (const [gid, m] of Object.entries(manifest)) samples.set(basename(m.pdf), { file: basename(m.pdf), path: m.path, globalTemplateId: gid });
for (const f of readdirSync(samplesDir).filter((f) => f.startsWith("variant_") && f.endsWith(".path.json")).sort()) {
  const v = JSON.parse(readFileSync(join(samplesDir, f), "utf8")) as { path: Path; templates: Record<string, unknown>; files: string[] };
  for (const abs of v.files) {
    const file = basename(abs);
    const gid = Object.keys(v.templates).find((g) => file.includes(templateFileStem(g)));
    if (!gid) throw new Error(`cannot tell the template of ${file}`);
    samples.set(file, { file, path: v.path, globalTemplateId: gid });
  }
}
// The one preview without a recorded path (S58, non-conviction preview after the agencies screen). Its content (both
// NC_A_60D_T boxes ticked, agencies filled, no related case, court DISTRICT) is what every recorded acquittal edge into S58
// in a District Court case produces; the first such edge in raw/edges.json stands in for its path here (only its answer
// strings are used, to tell constants from answers). tests/documents-petition.test.ts replays every such edge.
export const PREVIEW_WITHOUT_PATH = "block1571124__Non_Conviction_Petition.pdf";
const edges = JSON.parse(readFileSync(join(root, "docs/04-petition-app/raw/edges.json"), "utf8")) as { to: string | null; path: Path }[];
const answered = (e: { path: Path }, v: string, value: string) => e.path.some(([, a]) => a?.[v] === value);
const acquittalIntoS58 = edges.find((e) => e.to === "1571124" && answered(e, "___ivn_261", "Acquittal") && answered(e, "___ivn_485", "DISTRICT"));
if (!acquittalIntoS58) throw new Error("no recorded acquittal edge into S58");
for (const f of readdirSync(samplesDir).filter((f) => f.endsWith(".pdf"))) {
  if (!samples.has(f)) {
    if (f !== PREVIEW_WITHOUT_PATH) throw new Error(`unexpected sample without a path: ${f}`);
    samples.set(f, { file: f, path: acquittalIntoS58.path, globalTemplateId: "8" });
  }
}
if (samples.size !== 31) throw new Error(`expected 31 sample PDFs, found ${samples.size}`);

// Live captures of cases the samples never covered (docs/08-live-checks/pdf): `<name>__<id>.pdf` with `<name>__<id>.path.json`,
// where <id> is the global template id with "*" dropped ("2writable" = "2*writable"). They join the same checks (identical
// field inventory and page content per form) and the constant extraction; the agencies addenda exist only there.
const liveDir = join(root, "docs/08-live-checks/pdf");
const dirOf = new Map<string, string>();
for (const f of samples.keys()) dirOf.set(f, samplesDir);
for (const f of readdirSync(liveDir).filter((f) => f.endsWith(".pdf")).sort()) {
  const m = /__(\d+)(writable)?\.pdf$/.exec(f);
  if (!m) throw new Error(`live capture without a template id: ${f}`);
  const path = (JSON.parse(readFileSync(join(liveDir, f.replace(/\.pdf$/, ".path.json")), "utf8")) as { path: Path }).path;
  samples.set(f, { file: f, path, globalTemplateId: m[2] ? `${m[1]}*writable` : m[1]! });
  dirOf.set(f, liveDir);
}

function templateFileStem(gid: string): string {
  const stems: Record<string, string> = {
    "18": "Felony_Conviction_petition", "2": "_Misdemeanor__Conviction", "11": "Addendum-Lower_court-Misdemeaor-Conviction",
    "8": "Non_Conviction_Petition", "12": "Addendum_-Lower_CT-Non_Conviction", "9": "In_Forma_Pauperis", "4": "2019_Re-Docket_Form", "10": "Sample_Petition",
    "13": "Addendum-Agencies-Felony", "16": "Addendum-Agencies-Non-Conviction", "17": "Addendum-Agencies-Misdemeaor",
  };
  const stem = stems[gid.replace(/\*writable$/, "")];
  if (!stem) throw new Error(`unknown template ${gid}`);
  return stem;
}

// The deliberate choice of source sample per template: the manifest's own capture of the FINAL (writable) document.
const SOURCES: Record<string, string> = {
  felony: manifestPdf("18*writable"),
  misdemeanor: manifestPdf("2*writable"),
  "misdemeanor-addendum": manifestPdf("11*writable"),
  "non-conviction": manifestPdf("8*writable"),
  "non-conviction-addendum": manifestPdf("12*writable"),
  "in-forma-pauperis": manifestPdf("9*writable"),
  redocket: manifestPdf("4*writable"),
  // The agencies addenda were only captured live (one final each).
  "felony-agencies-addendum": "H2_felony_agencies260__13writable.pdf",
  "misdemeanor-agencies-addendum": "E2_misd_agencies260__17writable.pdf",
  "non-conviction-agencies-addendum": "E1_nc_agencies260__16writable.pdf",
};
function manifestPdf(gid: string): string {
  return basename(manifest[gid]!.pdf);
}

const content = JSON.parse(readFileSync(join(root, "content/apps/petition.json"), "utf8")) as {
  screens: { fields: { var: string }[]; attachments: { globalTemplateId: string; templateName: string }[] }[];
};
const templateNames = new Map<string, string>();
const allVars = new Set<string>();
for (const s of content.screens) {
  for (const a of s.attachments) templateNames.set(a.globalTemplateId.replace(/\*writable$/, ""), a.templateName);
  for (const f of s.fields) allVars.add(f.var);
}

const TOKEN = /^\[V([0-9a-f]+)\]$/;
/** "[V22]" -> "___ivn_22"; "[Vf47995]" -> the one variable whose id starts with f47995. */
function tokenVar(token: string): string | null {
  const m = TOKEN.exec(token);
  if (!m) return null;
  const id = m[1]!;
  if (/^\d+$/.test(id) && allVars.has(`___ivn_${id}`)) return `___ivn_${id}`;
  const hits = [...allVars].filter((v) => v.startsWith(`___ivn_${id}`) && v.length > `___ivn_${id}`.length + 20);
  if (hits.length !== 1) throw new Error(`token ${token} matches ${hits.length} variables`);
  return hits[0]!;
}
function answerStrings(path: Path | null): Set<string> {
  const out = new Set<string>();
  for (const [, a] of path ?? []) for (const v of Object.values(a ?? {})) if (typeof v === "string") out.add(v);
  return out;
}

// ---- PDF helpers ----------------------------------------------------------------------------------------------------

const N = (s: string) => PDFName.of(s);
const text = (o: PDFObject | undefined): string | null =>
  o instanceof PDFString || o instanceof PDFHexString ? o.decodeText() : o === undefined ? null : o.toString();
const num = (o: PDFObject | undefined): number => (o instanceof PDFNumber ? o.asNumber() : NaN);

async function load(file: string): Promise<PDFDocument> {
  return PDFDocument.load(readFileSync(join(dirOf.get(file) ?? samplesDir, file)), { updateMetadata: false });
}

function widgetsOf(doc: PDFDocument): { ref: PDFRef; dict: PDFDict }[] {
  const acro = doc.catalog.lookupMaybe(N("AcroForm"), PDFDict);
  const fields = acro?.lookupMaybe(N("Fields"), PDFArray);
  if (!fields) return [];
  return fields.asArray().map((ref) => {
    if (!(ref instanceof PDFRef)) throw new Error("direct field object");
    const dict = doc.context.lookup(ref, PDFDict);
    if (dict.get(N("Kids"))) throw new Error("field with /Kids: not expected in these templates");
    if (dict.lookup(N("Subtype")) !== N("Widget")) throw new Error("field that is not a merged widget");
    return { ref, dict };
  });
}

function inventory(doc: PDFDocument): TemplateField[] {
  const pageRefs = doc.getPages().map((p) => p.ref.toString());
  return widgetsOf(doc).map(({ dict }, index) => {
    const ft = dict.lookup(N("FT"))?.toString();
    if (ft !== "/Tx" && ft !== "/Btn") throw new Error(`unexpected field type ${ft}`);
    const da = text(dict.get(N("DA")));
    const size = da ? Number(/\/Helv ([\d.]+) Tf/.exec(da)?.[1]) : null;
    if (ft === "/Tx" && (size === null || Number.isNaN(size))) throw new Error(`text field without a /Helv size in DA: ${da}`);
    const rect = dict.lookup(N("Rect"), PDFArray).asArray().map(num) as [number, number, number, number];
    let onState: string | null = null;
    if (ft === "/Btn") {
      const ff = num(dict.get(N("Ff")));
      if (ff & ((1 << 15) | (1 << 16))) throw new Error("radio/push button: not expected");
      const ap = dict.lookupMaybe(N("AP"), PDFDict)?.lookupMaybe(N("N"), PDFDict);
      const states = ap ? ap.keys().map((k) => k.decodeText()).filter((k) => k !== "Off") : [];
      if (states.length !== 1) throw new Error(`checkbox without exactly one on state: ${states}`);
      onState = states[0]!;
    }
    return {
      index,
      name: text(dict.get(N("T"))) ?? "",
      type: ft === "/Tx" ? "text" : "checkbox",
      page: pageRefs.indexOf(dict.get(N("P"))?.toString() ?? ""),
      rect,
      fontSize: ft === "/Tx" ? size : null,
      multiline: ft === "/Tx" && (num(dict.get(N("Ff"))) & 4096) !== 0,
      onState,
    } satisfies TemplateField;
  });
}

function inventorySignature(doc: PDFDocument): string {
  return JSON.stringify(
    widgetsOf(doc).map(({ dict }) => ["T", "FT", "Rect", "DA", "Ff", "F", "Q", "MK", "MaxLen"].map((k) => text(dict.get(N(k))))),
  ) + JSON.stringify(inventory(doc).map((f) => f.page));
}

function rawStream(doc: PDFDocument, ref: PDFObject): PDFRawStream {
  const s = ref instanceof PDFRef ? doc.context.lookup(ref) : ref;
  if (!(s instanceof PDFRawStream)) throw new Error(`not a stream: ${ref}`);
  return s;
}

function decoded(s: PDFRawStream): string {
  return Buffer.from(decodePDFRawStream(s).decode()).toString("latin1");
}

/** Decoded page content (all content streams), with the final samples' empty overlay call normalised. */
function pageContents(doc: PDFDocument): string[] {
  return doc.getPages().map((p) => {
    const c = p.node.get(N("Contents"));
    const refs = c instanceof PDFArray ? c.asArray() : [c!];
    return refs.map((r) => decoded(rawStream(doc, r))).join("\n");
  });
}

/** Drop every indirect object not reachable from the trailer (Root, Info). */
function collectGarbage(doc: PDFDocument): number {
  const seen = new Set<string>();
  const visit = (o: PDFObject | undefined): void => {
    if (o === undefined) return;
    if (o instanceof PDFRef) {
      const tag = o.toString();
      if (seen.has(tag)) return;
      seen.add(tag);
      visit(doc.context.lookup(o));
    } else if (o instanceof PDFDict) {
      for (const [, v] of o.entries()) visit(v);
    } else if (o instanceof PDFArray) {
      for (const v of o.asArray()) visit(v);
    } else if (o instanceof PDFStream) {
      visit(o.dict);
    }
  };
  const t = doc.context.trailerInfo;
  visit(t.Root);
  visit(t.Info);
  let dropped = 0;
  for (const [ref] of doc.context.enumerateIndirectObjects()) {
    if (!seen.has(ref.toString())) {
      doc.context.delete(ref);
      dropped++;
    }
  }
  return dropped;
}

// ---- overlays of flattened documents (previews) -------------------------------------------------------

interface Run { page: number; x: number; y: number; size: number; text: string }

/** The value runs a flattened capture draws in its per-page overlay XObject /Xi<n>: `BT x y Td /F1.0 s Tf [<hex> k <hex>] TJ`. */
function overlayRuns(doc: PDFDocument): Run[] {
  const runs: Run[] = [];
  doc.getPages().forEach((p, page) => {
    const xo = p.node.Resources()?.lookupMaybe(N("XObject"), PDFDict);
    for (const [k, r] of xo?.entries() ?? []) {
      if (!/^\/Xi\d+$/.test(k.toString())) continue;
      const t = decoded(rawStream(doc, r));
      for (const m of t.matchAll(/BT\n([\d.]+) ([\d.]+) Td\n\/F1\.0 ([\d.]+) Tf\n\[(.*?)\] TJ/g)) {
        const hex = [...m[4]!.matchAll(/<([0-9a-f]*)>/g)].map((h) => h[1]).join("");
        runs.push({ page, x: Number(m[1]), y: Number(m[2]), size: Number(m[3]), text: decodeWinAnsi(Uint8Array.from(Buffer.from(hex, "hex"))) });
      }
    }
  });
  return runs;
}

/**
 * Layout corrections for the templates without an official source (scripts/petition-template-overrides.ts): a new /Rect and/or
 * /T for named widgets. Each entry must name the widget it expects at that /Fields index, so a changed source fails the build.
 */
function applyOverrides(doc: PDFDocument, key: string): void {
  const ws = widgetsOf(doc);
  for (const o of OVERRIDES[key] ?? []) {
    const w = ws[o.index];
    const name = w ? text(w.dict.get(N("T"))) : null;
    if (!w || name !== o.was) throw new Error(`${key}: override expects widget ${o.index} to be ${JSON.stringify(o.was)}, found ${JSON.stringify(name)}`);
    if (o.rect) w.dict.set(N("Rect"), doc.context.obj(o.rect));
    if (o.rename) w.dict.set(N("T"), w.dict.get(N("T")) instanceof PDFHexString ? PDFHexString.fromText(o.rename) : PDFString.of(o.rename));
  }
  const fields = doc.catalog.lookup(N("AcroForm"), PDFDict).lookup(N("Fields"), PDFArray);
  for (const a of ADDED[key] ?? []) {
    const src = ws[a.copyOf]!.dict;
    const dict = src.clone(doc.context);
    dict.set(N("Rect"), doc.context.obj(a.rect));
    dict.set(N("T"), PDFString.of(a.name));
    const ref = doc.context.register(dict);
    fields.push(ref);
    const page = doc.getPages().find((p) => p.ref.toString() === src.get(N("P"))?.toString())!;
    page.node.lookup(N("Annots"), PDFArray).push(ref);
  }
  for (const k of Object.keys(OVERRIDES)) if (!(k in Object.fromEntries(Object.values(TEMPLATE_KEYS).map((v) => [v, 1])))) throw new Error(`overrides for unknown template ${k}`);
}

/** How a named text field of a template with layout overrides takes a long answer (TemplateField.fit); else undefined. */
function fitOf(key: string, dict: PDFDict): TemplateField["fit"] {
  const name = text(dict.get(N("T")));
  if (!OVERRIDES[key] || !name || dict.lookup(N("FT")) !== N("Tx")) return undefined;
  return FIT[key]?.[name] ?? "line";
}

/** The field whose baseline a caption field shares (the override's `alignWith`). */
function alignOf(key: string, index: number): string | undefined {
  return (OVERRIDES[key] ?? []).find((o) => o.index === index)?.alignWith;
}

// ---- checks on the finished templates -----------------------------------------------------------------------------

const CAPTURE_DATE = [/2026-11-(09|1\d)/, /D:202611/, /November (9|1\d), 2026/, /11\/(09|1\d)\/2026/];

function assertClean(doc: PDFDocument, label: string, constants: string[]): void {
  const fail = (why: string) => {
    throw new Error(`${label}: ${why}`);
  };
  for (const { dict } of widgetsOf(doc)) {
    const ft = dict.lookup(N("FT"))?.toString();
    const name = text(dict.get(N("T")));
    if (ft === "/Tx" && (dict.get(N("V")) || dict.get(N("AP")))) fail(`text field ${name} still has /V or /AP`);
    if (ft === "/Btn" && (dict.get(N("V"))?.toString() !== "/Off" || dict.get(N("AS"))?.toString() !== "/Off")) fail(`checkbox ${name} not /Off`);
  }
  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    const where = `${ref}`;
    let body = obj.toString();
    if (obj instanceof PDFRawStream) {
      let dec = "";
      try {
        dec = decoded(obj);
      } catch {
        dec = "";
      }
      body = obj.dict.toString() + "\n" + dec;
      const sub = obj.dict.get(N("Subtype"))?.toString();
      const isText = sub === "/Form" || sub === undefined || sub === "/XML";
      if (isText && /<5b56[0-9a-f]{2,12}5d>/i.test(body.replace(/>\s*-?[\d.]+\s*</g, ""))) fail(`hex-encoded [V token in ${where}`);
    }
    if (/\[V[0-9a-f]{1,6}\]/.test(body)) fail(`[V token in ${where}`);
    for (const c of constants) if (c && body.includes(c)) fail(`constant field text ${JSON.stringify(c)} in ${where}`);
    for (const re of CAPTURE_DATE) if (re.test(body)) fail(`capture date ${re} in ${where}`);
    if (/\/(V|AS)\s*\/Yes\b/.test(body)) fail(`/Yes state in ${where}`);
  }
}

// ---- build ------------------------------------------------------------------------------------------------------------

interface Constants {
  note: string;
  /** Field name -> constant text the final (fillable) documents put in that field (when its condition holds). */
  final: Record<string, string>;
  /** Field name -> how the flattened previews print the same constant, where it differs from `final`. */
  preview: Record<string, string>;
  /** The glyph the flattened previews draw for a ticked checkbox. */
  previewCheck: string;
  /** Values that are not constants but derived from an answer (kept for the record; the mapping implements the rule). */
  derived: Record<string, { rule: string; values: Record<string, string> }>;
  sources: Record<string, string[]>;
}
const constants: Constants = {
  note: "Generated by scripts/build-petition-templates.ts from docs/04-petition-app/generated-samples. Do not edit.",
  final: {},
  preview: {},
  previewCheck: "",
  derived: {},
  sources: {},
};
function addConstant(kind: "final" | "preview", key: string, value: string, from: string): void {
  const table = constants[kind];
  if (table[key] !== undefined && table[key] !== value) throw new Error(`constant for ${key} differs between samples: ${JSON.stringify(table[key])} vs ${JSON.stringify(value)} (${from})`);
  table[key] = value;
  const list = (constants.sources[`${kind}:${key}`] ??= []);
  if (!list.includes(from)) list.push(from);
}

const byTemplate = new Map<string, Sample[]>();
for (const s of samples.values()) {
  const key = TEMPLATE_KEYS[s.globalTemplateId.replace(/\*writable$/, "")]!;
  (byTemplate.get(key) ?? byTemplate.set(key, []).get(key)!).push(s);
}

const index: PetitionTemplateIndex = {};
const docs = new Map<string, PDFDocument>();
for (const s of samples.values()) docs.set(s.file, await load(s.file));

// 1. constants from the finals' field values
for (const s of [...samples.values()].sort((a, b) => a.file.localeCompare(b.file))) {
  const doc = docs.get(s.file)!;
  const answers = answerStrings(s.path);
  for (const { dict } of widgetsOf(doc)) {
    const v = dict.get(N("V"));
    if (!(v instanceof PDFString || v instanceof PDFHexString)) continue;
    const value = v.decodeText();
    const name = text(dict.get(N("T"))) ?? "";
    if (value === "" || answers.has(value)) continue;
    if (TOKEN.test(value)) {
      tokenVar(value);
      continue;
    }
    const sameLength = [...answers].filter((a) => TOKEN.test(a) && String([...a].length) === value).sort();
    if (/^\d+$/.test(value) && sameLength.length) {
      const rule = "a number equal to the character length of an answer token on the capture's path (not a constant)";
      const d = (constants.derived[name] ??= { rule, values: {} });
      d.values[s.file] = value;
      continue;
    }
    addConstant("final", name, value, s.file);
  }
}

// 2. per template
for (const key of Object.values(TEMPLATE_KEYS)) {
  if (key in SAMPLE_FORM) continue; // printed on an official form, no template of its own
  const source = SOURCES[key]!;
  const group = (byTemplate.get(key) ?? []).sort((a, b) => a.file.localeCompare(b.file));
  const finals = group.filter((s) => widgetsOf(docs.get(s.file)!).length > 0);
  const previews = group.filter((s) => widgetsOf(docs.get(s.file)!).length === 0);
  const srcDoc = docs.get(source)!;
  const gids = [...new Set(group.map((s) => s.globalTemplateId))].sort();
  if (!finals.some((s) => s.file === source)) throw new Error(`${key}: source ${source} is not a final`);

  // Verify every other final of this form has the same fields and page content; every preview the same page geometry.
  const sizes = (d: PDFDocument) => JSON.stringify(d.getPages().map((p) => p.getSize()));
  for (const s of group) {
    const d = docs.get(s.file)!;
    if (sizes(d) !== sizes(srcDoc)) throw new Error(`${key}: ${s.file} has different pages`);
  }
  for (const s of finals) {
    const d = docs.get(s.file)!;
    if (inventorySignature(d) !== inventorySignature(srcDoc)) throw new Error(`${key}: ${s.file} has a different field inventory`);
    const a = pageContents(d);
    const b = pageContents(srcDoc);
    if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${key}: ${s.file} has different page content`);
  }

  // 3. preview constants (and the check glyph) from the flattened previews' overlays
  {
    const fields = inventory(srcDoc);
    for (const p of previews) {
      const answers = answerStrings(p.path);
      const runs = overlayRuns(docs.get(p.file)!);
      const byWidget = new Map<TemplateField, Run[]>();
      for (const r of runs) {
        const cands = fields.filter((f) => f.page === r.page && Math.abs(f.rect[0] - r.x) < 0.01);
        if (cands.length === 0) throw new Error(`${p.file}: overlay run ${JSON.stringify(r)} matches no field`);
        const dist = (f: TemplateField) => (r.y >= f.rect[1] && r.y <= f.rect[3] ? 0 : Math.min(Math.abs(r.y - f.rect[1]), Math.abs(r.y - f.rect[3])));
        const f = cands.sort((a, b) => dist(a) - dist(b))[0]!;
        (byWidget.get(f) ?? byWidget.set(f, []).get(f)!).push(r);
      }
      for (const [f, rs] of byWidget) {
        const shown = rs.sort((a, b) => b.y - a.y).map((r) => r.text).join(" ");
        if (f.type === "checkbox") {
          if (constants.previewCheck && constants.previewCheck !== shown) throw new Error(`check glyph differs: ${shown}`);
          constants.previewCheck = shown;
          continue;
        }
        // A long answer wrapped between characters comes back joined with spaces: compare it without them too.
        const joined = rs.map((r) => r.text).join("");
        if (TOKEN.test(shown) || answers.has(shown) || answers.has(joined) || Object.values(constants.derived[f.name]?.values ?? {}).includes(shown)) continue;
        const fin = constants.final[f.name];
        if (fin === undefined) throw new Error(`${p.file}: preview prints ${JSON.stringify(shown)} in ${f.name}, which has no constant in the finals`);
        // The previews drop lines that fall below the field (e.g. "INTENTIONALLY LEFT" without "BLANK" in a short box):
        // a word-wise prefix of the final text is the same constant, cut by the box.
        const cut = fin.trim().startsWith(shown) && (fin.trim().length === shown.length || fin.trim()[shown.length] === " ");
        if (!cut) addConstant("preview", f.name, shown, p.file);
      }
    }
  }

  // 4. clear and save
  const doc = await load(source);
  for (const { dict } of widgetsOf(doc)) {
    if (dict.lookup(N("FT")) === N("Tx")) {
      dict.delete(N("V"));
      dict.delete(N("AP"));
    } else {
      dict.set(N("V"), N("Off"));
      dict.set(N("AS"), N("Off"));
    }
  }
  applyOverrides(doc, key);
  // A one-line field is not multiline, so a viewer that redraws it (after an edit) keeps the text on its line.
  for (const { dict } of widgetsOf(doc)) {
    const fit = fitOf(key, dict);
    if (fit === undefined || fit === "area") continue;
    const ff = dict.lookup(N("Ff"));
    if (ff instanceof PDFNumber) dict.set(N("Ff"), PDFNumber.of(ff.asNumber() & ~4096));
  }
  const dropped = collectGarbage(doc);
  assertClean(doc, key, [...Object.values(constants.final), ...Object.values(constants.preview)].map((c) => c.trim()).filter((c) => c.length > 3));
  const bytes = await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });
  const file = `${key}.pdf`;
  writeFileSync(join(outDir, file), bytes);
  const entry: PetitionTemplateEntry = {
    key,
    templateName: templateNames.get(gids[0]!.replace(/\*writable$/, "")) ?? "",
    globalTemplateIds: gids,
    kind: "fillable",
    file,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    pages: doc.getPageCount(),
    pageSizes: doc.getPages().map((p) => p.getSize()),
    source,
    sameAs: finals.map((s) => s.file).filter((f) => f !== source),
    previews: previews.map((s) => s.file),
    fields: inventory(doc).map((f) => {
      const dict = widgetsOf(doc)[f.index]!.dict;
      const fit = fitOf(key, dict);
      const align = alignOf(key, f.index);
      const top = (OVERRIDES[key] ?? []).find((o) => o.index === f.index)?.top;
      return fit ? { ...f, fit, ...(top ? { top } : {}), ...(align ? { alignWith: align } : {}) } : f;
    }),
  };
  index[key] = entry;
  console.log(`${file}  ${bytes.length} bytes, ${entry.fields.length} widgets, ${new Set(entry.fields.map((f) => f.name)).size} names, ${dropped} unreachable objects dropped`);
}

writeFileSync(join(outDir, "index.json"), JSON.stringify(index, null, 2) + "\n");
writeFileSync(constantsOut, JSON.stringify(constants, null, 2) + "\n");
console.log(`constants: ${Object.keys(constants.final).length} final, ${Object.keys(constants.preview).length} preview, check glyph ${JSON.stringify(constants.previewCheck)}`);
