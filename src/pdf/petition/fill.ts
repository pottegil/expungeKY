// Fills the petition-app court forms (official AOC forms; see docs/04-petition-app/generated-samples) from the engine state.
// Pure: pdf-lib only, no fs, no clock. Works in the browser, in Workers and in Node.
//
//   resolveDocumentValues(app, state, attachment) -> field name -> text | tick   (applies mapping.ts)
//   fillPetitionDocument(template, entry, values)  -> fillable PDF (the "*writable" finals)
//   flattenPreview(template, entry, values)        -> flattened PDF (previews and Sample_Petition)
//
// FINAL documents keep the AcroForm exactly as captured: /NeedAppearances true, every widget of a field name gets the value
// (/V on each widget; many names have one widget per page), checkboxes get /V and /AS = /Yes or /Off, unnamed widgets are
// left alone. Each filled text widget also gets an appearance stream written the way the captured finals' own streams are
// (same operators, padding, line height and wrapping; /Helv = the form's WinAnsi Helvetica), so viewers that ignore
// NeedAppearances still show the value; an empty field has no /V and no appearance, as in the samples. Checkbox on/off
// appearances (ZapfDingbats check) come from the template unchanged.
//
// PREVIEWS are drawn like the captured previews: each value in Helvetica at the field's left edge, wrapped to the field width,
// a ticked box as the glyph the captured previews use ("X", from constants.json), then all form fields removed.
//
// Characters outside WinAnsi (e.g. "Łukasz", "Nguyễn"): /V always holds the exact text (UTF-16), so a viewer that
// regenerates appearances from /V (Acrobat, pdf.js, poppler with NeedAppearances) can show it if it has a suitable font.
// The drawn appearance (and previews) can only use WinAnsi Helvetica, so there such characters are folded to their base
// letter ("Ł" -> "L", "ễ" -> "e") or shown as "?". Nothing throws; every affected field is reported (`fallbacks`) so the
// UI can warn. A full solution needs a Unicode TrueType/OpenType font file embedded with @pdf-lib/fontkit (see UNSAMPLED.md).
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRef,
  StandardFontEmbedder,
  StandardFonts,
} from "pdf-lib";
import type { PDFFont, PDFPage } from "pdf-lib";
import type { Answers, App, State } from "../../engine/index.ts";
import { evalCondition, evalExpr, isInLoop } from "../../engine/index.ts";
import constants from "./constants.json" with { type: "json" };
import { MAPPINGS } from "./mapping.ts";
import type { FieldRule } from "./mapping.ts";
import type { PetitionTemplateEntry, TemplateField } from "./templates.ts";
import { templateKeyFor } from "./templates.ts";
import { displayable, pdfLiteral } from "./winansi.ts";

export type FieldValue = string | boolean;
/** Field (or Sample_Petition slot) name -> text for a text field, true/false for a checkbox. Missing = empty / unticked. */
export type FieldValues = Record<string, FieldValue>;

export interface AppearanceFallback {
  field: string;
  /** Characters that the drawn appearance could not show as typed (the field value itself is exact). */
  characters: string[];
}

export interface FilledDocument {
  bytes: Uint8Array;
  fallbacks: AppearanceFallback[];
}

// ---- resolving values from the engine state ---------------------------------------------------------------------------

export interface ResolvedDocument {
  templateKey: string;
  writable: boolean;
  values: FieldValues;
}

/**
 * The answers a document is built from: `globals` (asked once, before the loop) and `item`, the petition in progress (null
 * outside the loop, e.g. the re-docket form and the In Forma Pauperis motion offered after it). As when the engine commits a
 * loop item, answers left over from loop screens NOT visited in the current pass (the user went Back and took another route)
 * are dropped, so a stale answer can never tick a statutory box.
 */
export function documentScope(app: App, state: State): { globals: Answers; item: Answers | null } {
  const draft = state.draftItem;
  if (!draft) return { globals: state.globals, item: null };
  const loop = app.def.loop!;
  const lastReview = state.history.lastIndexOf(loop.review);
  const visited = new Set([...state.history.slice(lastReview + 1), state.screen]);
  const item: Answers = { ...draft.answers };
  for (const s of app.content.screens) {
    if (!isInLoop(app, s.id) || s.id === loop.review || visited.has(s.id)) continue;
    for (const f of s.fields) delete item[f.var];
  }
  return { globals: state.globals, item };
}

function ruleValue(app: App, rule: FieldRule, globals: Answers, item: Answers | null, writable: boolean): FieldValue | undefined {
  const shortcuts = app.content.shortcuts;
  const opts = { nullDisposition: app.content.app.nullDisposition ?? "strong" };
  const scope: Answers = { ...globals, ...(item ?? {}) };
  const fill = rule.fill;
  switch (fill.kind) {
    case "answer":
    case "length": {
      const v = (fill.scope === "global" ? globals : (item ?? {}))[fill.var];
      if (v === undefined || v === null) return "";
      if (typeof v !== "string") throw new Error(`${rule.field}: answer ${fill.var} is not text`);
      return fill.kind === "answer" ? v : v === "" ? "" : String([...v].length);
    }
    case "selector": {
      const def = shortcuts[fill.selector];
      const branches = def?.conditions ?? [];
      if (!def || def.mode !== "conditional" || branches.length !== 1 || (def.fallback ?? "") !== "" || !branches[0]!.condition) {
        throw new Error(`${rule.field}: ${fill.selector} is not a single-branch conditional text selector`);
      }
      if (!evalCondition(branches[0]!.condition, scope, shortcuts, opts)) return "";
      const text = (!writable ? (constants.preview as Record<string, string>)[rule.field] : undefined) ?? (constants.final as Record<string, string>)[rule.field];
      if (text === undefined) throw new Error(`${rule.field}: no constant text extracted from the samples`);
      return text;
    }
    case "check":
      return evalExpr(fill.when, scope, shortcuts);
    case "never":
      return undefined;
  }
}

/**
 * Values for an offered attachment on the current screen (template id such as "18*writable" or "2"). The petition in
 * progress is the item (see documentScope); pass `item` to build a document for another committed petition.
 */
export function resolveDocumentValues(
  app: App,
  state: State,
  attachment: { globalTemplateId: string; writable?: boolean },
  options: { item?: Answers | null } = {},
): ResolvedDocument {
  const templateKey = templateKeyFor(attachment.globalTemplateId);
  const writable = attachment.writable ?? attachment.globalTemplateId.endsWith("*writable");
  const rules = MAPPINGS[templateKey];
  if (!rules) throw new Error(`No mapping for ${templateKey}`);
  const scope = documentScope(app, state);
  const item = options.item !== undefined ? options.item : scope.item;
  const values: FieldValues = {};
  for (const rule of rules) {
    const v = ruleValue(app, rule, scope.globals, item, writable);
    if (v !== undefined) values[rule.field] = v;
  }
  return { templateKey, writable, values };
}

// ---- text layout ------------------------------------------------------------------------------------------------------

// StandardFonts.Helvetica is the font name StandardFontEmbedder expects; its declared parameter type is the (identical)
// string enum of @pdf-lib/standard-fonts, which pdf-lib does not re-export.
const helvetica = StandardFontEmbedder.for(StandardFonts.Helvetica as unknown as Parameters<typeof StandardFontEmbedder.for>[0]);
const [, BBOX_BOTTOM, , BBOX_TOP] = helvetica.font.FontBBox as [number, number, number, number];
const ASCENDER = helvetica.font.Ascender as number;

/** Width without kerning (the finals' appearance streams show each line with a single Tj and no kerning). */
function plainWidth(text: string, size: number): number {
  let w = 0;
  for (const ch of text) w += helvetica.widthOfTextAtSize(ch, size);
  return w;
}

/**
 * Greedy word wrap of WinAnsi text into lines of at most `width`: paragraphs on line breaks, words on single spaces
 * (runs of spaces inside a line kept, trailing spaces dropped), a word wider than the line broken between characters.
 */
export function wrapLines(text: string, size: number, width: number, measure: (t: string, s: number) => number = plainWidth): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r\n|\r|\n/)) {
    let line: string | null = null;
    // Trailing spaces never start a new line (the captured streams drop them).
    for (const word of para.replace(/ +$/, "").split(" ")) {
      let cur: string;
      const candidate: string = line === null ? word : `${line} ${word}`;
      if (line === null || measure(candidate, size) <= width) {
        cur = candidate;
      } else {
        out.push(line);
        cur = word;
      }
      // Break an over-long piece between characters (keep at least one character per line).
      while (cur.length > 1 && measure(cur, size) > width) {
        const chars: string[] = [...cur];
        let n = chars.length - 1;
        while (n > 1 && measure(chars.slice(0, n).join(""), size) > width) n--;
        out.push(chars.slice(0, n).join(""));
        cur = chars.slice(n).join("");
      }
      line = cur;
    }
    out.push(line ?? "");
  }
  return out;
}

/** Two decimals, trailing zeros dropped, like the captured appearance streams ("83.33", "9.3", "22", "-6.88"). */
function num(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? "0" : String(r);
}

/** WinAnsi lines of a text value, and the characters that had to be substituted. */
function displayLines(value: string): { lines: string[]; substituted: string[] } {
  const substituted: string[] = [];
  const lines = value.split(/\r\n|\r|\n/).map((l) => {
    const d = displayable(l);
    for (const c of d.substituted) if (!substituted.includes(c)) substituted.push(c);
    return d.text;
  });
  return { lines, substituted };
}

/** Content of a text widget's normal appearance, in the captured finals' format. */
export function textAppearance(value: string, field: Pick<TemplateField, "rect" | "fontSize">): { content: string; width: number; height: number; substituted: string[] } {
  const size = field.fontSize ?? 12;
  const exactWidth = field.rect[2] - field.rect[0];
  const exactHeight = field.rect[3] - field.rect[1];
  const width = Math.round(exactWidth * 100) / 100;
  const height = Math.round(exactHeight * 100) / 100;
  const shown = displayLines(value);
  const lines = wrapLines(shown.lines.join("\n"), size, exactWidth - 4);
  const first = exactHeight + 1 - (BBOX_TOP / 1000) * size;
  const step = ((BBOX_TOP - BBOX_BOTTOM) / 1000) * size;
  let body = "";
  // The captured streams drop trailing spaces ("Related Case No.  " is shown as "Related Case No.").
  lines.map((l) => l.replace(/ +$/, "")).forEach((line, i) => {
    body += `1 0 0 1 2 ${num(first - i * step)} Tm ${i === 0 ? `/Helv ${num(size)} Tf ` : ""}0 0 0 rg ${pdfLiteral(line)}Tj 0 g `;
  });
  return { content: `q Q /Tx BMC q 0 0 ${num(width)} ${num(height)} re W n BT ${body}ET Q EMC `, width, height, substituted: shown.substituted };
}

// ---- documents ----------------------------------------------------------------------------------------------------------

const N = (s: string) => PDFName.of(s);

function checkValues(entry: PetitionTemplateEntry, values: FieldValues): void {
  const types = new Map<string, "text" | "checkbox">();
  if (entry.kind === "flat") for (const s of entry.slots ?? []) types.set(s.slot, "text");
  else for (const f of entry.fields) if (f.name) types.set(f.name, f.type);
  for (const [name, v] of Object.entries(values)) {
    const t = types.get(name);
    if (!t) throw new Error(`${entry.key}: no field named ${JSON.stringify(name)}`);
    if ((t === "checkbox") !== (typeof v === "boolean")) throw new Error(`${entry.key}: wrong value type for ${name}`);
  }
}

function fieldWidgets(doc: PDFDocument, entry: PetitionTemplateEntry): { field: TemplateField; ref: PDFRef; dict: PDFDict }[] {
  const acro = doc.catalog.lookup(N("AcroForm"), PDFDict);
  const refs = acro.lookup(N("Fields"), PDFArray).asArray();
  if (refs.length !== entry.fields.length) throw new Error(`${entry.key}: template does not match its index`);
  return entry.fields.map((field, i) => {
    const ref = refs[i] as PDFRef;
    const dict = doc.context.lookup(ref, PDFDict);
    const t = dict.get(N("T"));
    if (((t as PDFHexString | undefined)?.decodeText?.() ?? "") !== field.name) throw new Error(`${entry.key}: widget ${i} is not ${field.name}`);
    return { field, ref, dict };
  });
}

/** Fill a FINAL (fillable) document. */
export async function fillPetitionDocumentWithReport(templateBytes: Uint8Array, entry: PetitionTemplateEntry, values: FieldValues): Promise<FilledDocument> {
  if (entry.kind !== "fillable") throw new Error(`${entry.key} is not a fillable template`);
  checkValues(entry, values);
  const doc = await PDFDocument.load(templateBytes, { updateMetadata: false });
  const acro = doc.catalog.lookup(N("AcroForm"), PDFDict);
  const helv = acro.lookup(N("DR"), PDFDict).lookup(N("Font"), PDFDict).get(N("Helv"));
  if (!(helv instanceof PDFRef)) throw new Error(`${entry.key}: no /Helv font in the AcroForm resources`);
  acro.set(N("NeedAppearances"), doc.context.obj(true));
  const fallbacks: AppearanceFallback[] = [];
  for (const { field, dict } of fieldWidgets(doc, entry)) {
    if (!field.name) continue;
    const v = values[field.name];
    if (field.type === "checkbox") {
      const state = v === true ? N(field.onState!) : N("Off");
      dict.set(N("V"), state);
      dict.set(N("AS"), state);
      continue;
    }
    dict.delete(N("V"));
    dict.delete(N("AP"));
    if (typeof v !== "string" || v === "") continue;
    dict.set(N("V"), PDFHexString.fromText(v));
    const ap = textAppearance(v, field);
    if (ap.substituted.length && !fallbacks.some((f) => f.field === field.name)) fallbacks.push({ field: field.name, characters: ap.substituted });
    const stream = doc.context.flateStream(ap.content, {
      Type: "XObject",
      Subtype: "Form",
      FormType: 1,
      BBox: [0, 0, ap.width, ap.height],
      Matrix: [1, 0, 0, 1, 0, 0],
      Resources: { ProcSet: ["PDF", "Text", "ImageB", "ImageC", "ImageI"], Font: { Helv: helv } },
    });
    dict.set(N("AP"), doc.context.obj({ N: doc.context.register(stream) }));
  }
  const bytes = await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });
  return { bytes, fallbacks };
}

export async function fillPetitionDocument(templateBytes: Uint8Array, entry: PetitionTemplateEntry, values: FieldValues): Promise<Uint8Array> {
  return (await fillPetitionDocumentWithReport(templateBytes, entry, values)).bytes;
}

/** Kerned width, as the captured previews measure (their text is drawn with kerning). */
function kernedWidth(font: PDFFont): (t: string, s: number) => number {
  return (t, s) => font.widthOfTextAtSize(t, s);
}

function drawLines(page: PDFPage, font: PDFFont, lines: string[], x: number, top: number, size: number): void {
  const step = ((BBOX_TOP - BBOX_BOTTOM) / 1000) * size;
  lines.forEach((line, i) => {
    if (line !== "") page.drawText(line, { x, y: top - i * step, size, font });
  });
}

/**
 * A PREVIEW (non-writable) document, or Sample_Petition: the values drawn onto the pages, no form fields left.
 * Geometry as in the captured previews: x = the field's left edge, first baseline = top - 1 - ascender, line height =
 * font bounding-box height, lines wrapped to the field width; a ticked box = the preview check glyph sized 10/9 of the box
 * height, baseline 2pt above (top - ascender).
 */
export async function flattenPreviewWithReport(templateBytes: Uint8Array, entry: PetitionTemplateEntry, values: FieldValues): Promise<FilledDocument> {
  checkValues(entry, values);
  const doc = await PDFDocument.load(templateBytes, { updateMetadata: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const fallbacks: AppearanceFallback[] = [];
  const note = (name: string, chars: string[]) => {
    if (chars.length && !fallbacks.some((f) => f.field === name)) fallbacks.push({ field: name, characters: chars });
  };
  if (entry.kind === "flat") {
    for (const slot of entry.slots ?? []) {
      const v = values[slot.slot];
      if (typeof v !== "string" || v === "") continue;
      const shown = displayLines(v);
      note(slot.slot, shown.substituted);
      // The sample prints each slot on one line at a fixed baseline; the slot width is unknown (no form fields), so a long
      // value is not wrapped (see UNSAMPLED.md).
      drawLines(pages[slot.page]!, font, [shown.lines.join(" ")], slot.x, slot.y, slot.fontSize);
    }
    return { bytes: await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false }), fallbacks };
  }
  const widgets = fieldWidgets(doc, entry);
  for (const { field } of widgets) {
    if (!field.name) continue;
    const v = values[field.name];
    const [x1, y1, x2, y2] = field.rect;
    const page = pages[field.page]!;
    if (field.type === "checkbox") {
      if (v !== true) continue;
      const size = Math.round(((y2 - y1) * 10) / 9);
      page.drawText(constants.previewCheck, { x: x1, y: y2 + 2 - (ASCENDER / 1000) * size, size, font });
      continue;
    }
    if (typeof v !== "string" || v === "") continue;
    const size = field.fontSize ?? 12;
    const shown = displayLines(v);
    note(field.name, shown.substituted);
    const lines = wrapLines(shown.lines.join("\n"), size, x2 - x1, kernedWidth(font));
    drawLines(page, font, lines, x1, y2 - 1 - (ASCENDER / 1000) * size, size);
  }
  // Remove the form: widget annotations from the pages, the widgets themselves, and the AcroForm.
  const widgetRefs = new Set(widgets.map((w) => w.ref.toString()));
  for (const page of pages) {
    const annots = page.node.lookupMaybe(N("Annots"), PDFArray);
    if (!annots) continue;
    const keep = annots.asArray().filter((r) => !widgetRefs.has(r.toString()));
    if (keep.length) page.node.set(N("Annots"), doc.context.obj(keep));
    else page.node.delete(N("Annots"));
  }
  for (const w of widgets) doc.context.delete(w.ref);
  doc.catalog.delete(N("AcroForm"));
  return { bytes: await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false }), fallbacks };
}

export async function flattenPreview(templateBytes: Uint8Array, entry: PetitionTemplateEntry, values: FieldValues): Promise<Uint8Array> {
  return (await flattenPreviewWithReport(templateBytes, entry, values)).bytes;
}

/** Fields whose drawn text would substitute characters (for a UI warning before generating). */
export function appearanceFallbacks(values: FieldValues): AppearanceFallback[] {
  const out: AppearanceFallback[] = [];
  for (const [field, v] of Object.entries(values)) {
    if (typeof v !== "string") continue;
    const s = displayLines(v).substituted;
    if (s.length) out.push({ field, characters: s });
  }
  return out;
}
