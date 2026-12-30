// Fills the petition-app court forms (official AOC forms; see docs/04-petition-app/generated-samples) from the engine state.
// Pure: pdf-lib only, no fs, no clock. Works in the browser, in Workers and in Node.
//
//   resolveDocumentValues(app, state, attachment) -> field name -> text | tick   (applies mapping.ts)
//   fillPetitionDocument(template, entry, values)  -> fillable PDF (the "*writable" finals)
//   flattenPreview(template, entry, values)        -> flattened PDF (previews)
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
// Characters outside WinAnsi (e.g. "Łukasz", "Nguyễn"): /V always holds the exact text (UTF-16). The forms' own font is
// WinAnsi Helvetica, so the caller should check needsUnicodeFont(values) and, when true, pass the bytes of
// templates/fonts/NotoSans-Regular.ttf (Noto Sans Regular, SIL OFL 1.1, OFL.txt beside it; from Google Fonts via
// @expo-google-fonts/noto-sans 0.4.2) as `unicodeFont`. Then only the affected text fields change: the font is embedded
// as a subset (@pdf-lib/fontkit, loaded lazily), registered in the AcroForm /DR as /NotoSansU, named in those fields' /DA
// and used for their appearance streams (finals) or drawn text (previews). Noto Sans covers Latin (incl. Vietnamese),
// Greek and Cyrillic; characters it lacks (CJK, Arabic, Hebrew, emoji, ...) and every non-WinAnsi character when no font
// is passed are folded to a base letter or shown as "?" in the drawn text, and reported per field (`fallbacks`) so the
// UI can warn. Nothing throws and /V is never changed.
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRef,
  PDFString,
  popGraphicsState,
  pushGraphicsState,
  setCharacterSqueeze,
  StandardFontEmbedder,
  StandardFonts,
} from "pdf-lib";
import type { PDFFont, PDFPage } from "pdf-lib";
import type { Answers, App, State } from "../../engine/index.ts";
import { evalCondition, evalExpr, isInLoop } from "../../engine/index.ts";
import constants from "./constants.json" with { type: "json" };
import { MAPPINGS } from "./mapping.ts";
import { parseCityStateZip, parsePhone } from "./mappings/parse.ts";
import { SEL_ATTORNEY_LABEL, SEL_REDOCKET_SEE_BELOW } from "./mappings/vars.ts";
import type { FieldRule } from "./mapping.ts";
import type { PetitionTemplateEntry, TemplateField } from "./templates.ts";
import { templateKeyFor } from "./templates.ts";
import { displayable, pdfLiteral, winAnsiByte } from "./winansi.ts";

export type FieldValue = string | boolean;
/** Field name -> text for a text field, true/false for a checkbox. Missing = empty / unticked. */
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

function ruleValue(app: App, rule: FieldRule, globals: Answers, item: Answers | null, writable: boolean, states?: [string, string][]): FieldValue | undefined {
  const shortcuts = app.content.shortcuts;
  const opts = { nullDisposition: app.content.app.nullDisposition ?? "strong" };
  const scope: Answers = { ...globals, ...(item ?? {}) };
  const fill = rule.fill;
  switch (fill.kind) {
    case "answer":
    case "length": {
      if (fill.when && !evalExpr(fill.when, scope, shortcuts)) return "";
      const v = (fill.scope === "global" ? globals : (item ?? {}))[fill.var];
      if (v === undefined || v === null) return "";
      if (typeof v !== "string") throw new Error(`${rule.field}: answer ${fill.var} is not text`);
      return fill.kind === "answer" ? v : v === "" ? "" : String([...v].length);
    }
    case "phone": {
      const a = globals[fill.var];
      if (a === undefined || a === null || a === "") return "";
      if (typeof a !== "string") throw new Error(`${rule.field}: answer ${fill.var} is not text`);
      const p = parsePhone(a);
      if (fill.part === "area") return p ? p.area : "";
      return p ? p.rest : a;
    }
    case "cityZip": {
      const a = globals[fill.var];
      if (a === undefined || a === null || a === "") return "";
      if (typeof a !== "string") throw new Error(`${rule.field}: answer ${fill.var} is not text`);
      const p = parseCityStateZip(a, states);
      if (fill.part === "zip") return p ? p.zip : "";
      return p ? `${p.city}, ${p.state}` : a;
    }
    case "selector": {
      const def = shortcuts[fill.selector];
      const branches = def?.conditions ?? [];
      if (!def || def.mode !== "conditional" || branches.length !== 1 || (def.fallback ?? "") !== "" || !branches[0]!.condition) {
        throw new Error(`${rule.field}: ${fill.selector} is not a single-branch conditional text selector`);
      }
      if (!evalCondition(branches[0]!.condition, scope, shortcuts, opts)) return "";
      let text = (!writable ? (constants.preview as Record<string, string>)[rule.field] : undefined) ?? (constants.final as Record<string, string>)[rule.field];
      if (text === undefined) throw new Error(`${rule.field}: no constant text extracted from the samples`);
      // The finals' "?ATTORNEY?:" and "?SEE BELOW?" carry question marks left by the old platform: they are removed from the
      // captured text (X-1, decided 2026-12-30; the captured previews already print "ATTORNEY:").
      if (fill.selector === SEL_ATTORNEY_LABEL || fill.selector === SEL_REDOCKET_SEE_BELOW) text = text.replaceAll("?", "");
      return text;
    }
    case "constant": {
      if (!evalExpr(fill.when, scope, shortcuts)) return "";
      const text = (constants.final as Record<string, string>)[rule.field];
      if (text === undefined) throw new Error(`${rule.field}: no constant text extracted from the captures`);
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
  options: { item?: Answers | null; states?: [string, string][] } = {},
): ResolvedDocument {
  const templateKey = templateKeyFor(attachment.globalTemplateId);
  const writable = attachment.writable ?? attachment.globalTemplateId.endsWith("*writable");
  const rules = MAPPINGS[templateKey];
  if (!rules) throw new Error(`No mapping for ${templateKey}`);
  const scope = documentScope(app, state);
  const item = options.item !== undefined ? options.item : scope.item;
  const values: FieldValues = {};
  for (const rule of rules) {
    const v = ruleValue(app, rule, scope.globals, item, writable, options.states);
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

/**
 * Numbers as in the captured appearance streams: two decimals, trailing zeros dropped ("83.33", "9.3", "22", "-6.88");
 * below 0.1 two significant digits ("-0.044", live capture E2).
 */
function num(n: number): string {
  if (n !== 0 && Math.abs(n) < 0.1) return String(Number(n.toPrecision(2)));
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

/** How an appearance stream shows text: the font's resource name, its width measure, and its string encoding. */
export interface TextRenderer {
  fontName: string;
  measure: (text: string, size: number) => number;
  encode: (line: string) => string;
  lines: (value: string) => { lines: string[]; substituted: string[] };
}
const HELV: TextRenderer = { fontName: "Helv", measure: plainWidth, encode: pdfLiteral, lines: displayLines };

// Many viewers (Apple's Preview and iOS among them) do not show the stored appearance of a text field: they lay out /V
// themselves from the field's rectangle, /DA size and multiline flag. Fields with `fit` are therefore laid out here the way
// that engine does it (measured), so that both show all of the answer, on the same lines. That engine sets type in whole
// points (so only whole sizes are used here) and leaves 8 pt of a field's width unused:
//   one line (not multiline)  centred: baseline (height - size) / 2 + 2 above the bottom
//   multiline                 from the top: first baseline pitch + 1 below it, then every `pitch(size)`; a line that does
//                             not fit the height (n x pitch + 6) is not drawn at all

/** Smallest type an answer is shrunk to. */
const MIN_SIZE = 6;
/** A "wrap" field takes a second line rather than go below this size on one line. */
const READABLE_SIZE = 9;
const PADDING = 8;
/** Line pitch of a multiline field at a whole size up to 14 pt. */
const pitch = (size: number) => size + (size < 8 ? 1 : size < 13 ? 2 : 3);

/** Text laid out in a field: its rectangle in this document, the size, the lines, each line's baseline above the bottom edge. */
export interface Placed {
  rect: [number, number, number, number];
  size: number;
  lines: string[];
  baselines: number[];
  multiline: boolean;
  /** Horizontal scale of a one-line answer that is too wide even at 6 pt (1 = none). */
  squeeze?: number;
}

/**
 * Lay an answer out in a field with `fit` (see TemplateField.fit) so that all of it is drawn: never cut off, never below
 * 6 pt. `value` is the displayable text, paragraphs separated by line breaks.
 */
export function fitText(value: string, field: Pick<TemplateField, "rect" | "fontSize" | "fit" | "top">, measure: (t: string, s: number) => number = plainWidth): Placed {
  const natural = field.fontSize ?? 12;
  const [x1, y1, x2, y2] = field.rect;
  const width = x2 - x1 - PADDING;
  const smaller = (size: number) => Math.max(MIN_SIZE, size - 1);
  const needed = (lines: number, size: number) => lines * pitch(size) + 6;
  /** Wrapped at the largest size at which the lines fit a field `height` high. */
  const paragraph = (top: number): Placed => {
    const height = top - y1;
    let size = natural;
    let lines = wrapLines(value, size, width, measure);
    while (size > MIN_SIZE && needed(lines.length, size) > height) {
      size = smaller(size);
      lines = wrapLines(value, size, width, measure);
    }
    const baselines = lines.map((_, i) => height - (pitch(size) + 1) - i * pitch(size));
    return { rect: [x1, y1, x2, top], size, lines: lines.map((l) => l.replace(/ +$/, "")), baselines, multiline: true };
  };
  if (field.fit === "area") return paragraph(y2);
  const line = value.split(/\r\n|\r|\n/).join(" ").replace(/ +$/, "");
  let size = natural;
  const wide = measure(line, size);
  if (wide > width) {
    size = Math.max(MIN_SIZE, Math.floor((size * width) / wide));
    while (size > MIN_SIZE && measure(line, size) > width) size = smaller(size);
  }
  const one: Placed = { rect: field.rect, size, lines: [line], baselines: [(y2 - y1 - size) / 2 + 2], multiline: false };
  const fits = measure(line, size) <= width;
  if (fits && (field.fit !== "wrap" || size >= Math.min(natural, READABLE_SIZE))) return one;
  // A second line, in the field grown to `top`.
  const p = field.top === undefined ? null : paragraph(field.top);
  const whole = p !== null && needed(p.lines.length, p.size) <= p.rect[3] - y1;
  if (p && whole && p.lines.length > 1 && (!fits || p.size > size)) return p;
  return fits ? one : { ...one, squeeze: Math.floor((width / measure(line, size)) * 1000) / 1000 };
}

/** A caption on the baseline of another field's first line: its field moves up or down to there, its capitals below `ceiling`. */
function alignedText(own: Placed, other: Placed, ceiling: number | undefined): Placed {
  const at = other.rect[1] + other.baselines[0]!;
  const size = ceiling === undefined ? own.size : Math.max(MIN_SIZE, Math.min(own.size, Math.floor((ceiling - at) / 0.718)));
  const [x1, y1, x2, y2] = own.rect;
  const height = y2 - y1;
  const bottom = at - ((height - size) / 2 + 2);
  return { ...own, size, rect: [x1, bottom, x2, bottom + height], baselines: [at - bottom] };
}

/** The layout of every filled text widget of a template that has `fit` fields (by widget index). */
function fitted(entry: PetitionTemplateEntry, values: FieldValues, rendererFor: (v: string) => Pick<TextRenderer, "lines" | "measure">): Map<number, Placed> {
  const out = new Map<number, Placed>();
  for (const f of entry.fields) {
    const v = values[f.name];
    if (!f.fit || typeof v !== "string" || v === "") continue;
    const r = rendererFor(v);
    out.set(f.index, fitText(r.lines(v).lines.join("\n"), f, r.measure));
  }
  for (const f of entry.fields) {
    const own = out.get(f.index);
    if (!own || !f.alignWith) continue;
    // Of several fields of that name, the one beside the caption.
    const other = entry.fields
      .filter((o) => o.name === f.alignWith && o.page === f.page && out.has(o.index))
      .sort((a, b) => Math.abs(a.rect[1] - f.rect[1]) - Math.abs(b.rect[1] - f.rect[1]))[0];
    if (other) out.set(f.index, alignedText(own, out.get(other.index)!, f.top));
  }
  return out;
}

const LINE = (BBOX_TOP - BBOX_BOTTOM) / 1000;

/** Content of a text widget's normal appearance, in the captured finals' format. */
export function textAppearance(
  value: string,
  field: Pick<TemplateField, "rect" | "fontSize">,
  renderer: TextRenderer = HELV,
  placed?: Placed,
): { content: string; width: number; height: number; substituted: string[] } {
  const exactWidth = field.rect[2] - field.rect[0];
  const exactHeight = field.rect[3] - field.rect[1];
  const width = Math.round(exactWidth * 100) / 100;
  const height = Math.round(exactHeight * 100) / 100;
  const shown = renderer.lines(value);
  let at = placed;
  if (!at) {
    const size = field.fontSize ?? 12;
    const lines = wrapLines(shown.lines.join("\n"), size, exactWidth - 4, renderer.measure);
    const first = exactHeight + 1 - (BBOX_TOP / 1000) * size;
    at = { rect: field.rect, size, lines, multiline: true, baselines: lines.map((_, i) => first - i * LINE * size) };
  }
  let body = at.squeeze ? `${num(at.squeeze * 100)} Tz ` : "";
  // The captured streams drop trailing spaces ("Related Case No.  " is shown as "Related Case No.").
  at.lines.map((l) => l.replace(/ +$/, "")).forEach((line, i) => {
    body += `1 0 0 1 ${placed ? 3 : 2} ${num(at.baselines[i]!)} Tm ${i === 0 ? `/${renderer.fontName} ${num(at.size)} Tf ` : ""}0 0 0 rg ${renderer.encode(line)}Tj 0 g `;
  });
  return { content: `q Q /Tx BMC q 0 0 ${num(width)} ${num(height)} re W n BT ${body}ET Q EMC `, width, height, substituted: shown.substituted };
}

// ---- Unicode font (names outside WinAnsi) -------------------------------------------------------------------------------

export interface FillOptions {
  /**
   * Bytes of a Unicode TrueType/OpenType font (templates/fonts/NotoSans-Regular.ttf). Used only for text fields whose value
   * has characters outside WinAnsi; embedded as a subset. Without it those fields fall back to fold-and-report.
   */
  unicodeFont?: Uint8Array;
}

/** Resource name of the embedded Unicode font in the AcroForm /DR and in appearance streams. */
export const UNICODE_FONT_NAME = "NotoSansU";

export function hasNonWinAnsi(text: string): boolean {
  for (const ch of text.normalize("NFC")) {
    const cp = ch.codePointAt(0)!;
    if (winAnsiByte(cp) === undefined && !(cp < 0x20 || cp === 0x7f || (cp >= 0x80 && cp < 0xa0))) return true;
  }
  return false;
}

/** True when some value has characters the forms' Helvetica cannot show: load the Unicode font and pass it in. */
export function needsUnicodeFont(values: FieldValues): boolean {
  return Object.values(values).some((v) => typeof v === "string" && hasNonWinAnsi(v));
}

export async function embedUnicodeFont(doc: PDFDocument, bytes: Uint8Array): Promise<PDFFont> {
  const fontkit = (await import("@pdf-lib/fontkit")).default;
  doc.registerFontkit(fontkit);
  return doc.embedFont(bytes, { subset: true });
}

/**
 * Lines of a value as the Unicode font shows them: characters the font has are kept, others folded to a base letter the
 * font has, else "?" (reported). Control characters become spaces.
 */
function unicodeDisplayLines(font: PDFFont): (value: string) => { lines: string[]; substituted: string[] } {
  const has = new Set(font.getCharacterSet());
  return (value) => {
    const substituted: string[] = [];
    const lines = value.split(/\r\n|\r|\n/).map((line) => {
      let out = "";
      for (const ch of line.normalize("NFC")) {
        const cp = ch.codePointAt(0)!;
        if (cp < 0x20 || cp === 0x7f || (cp >= 0x80 && cp < 0xa0)) {
          out += " ";
          continue;
        }
        if (has.has(cp)) {
          out += ch;
          continue;
        }
        if (!substituted.includes(ch)) substituted.push(ch);
        const stripped = ch.normalize("NFD").replace(/[\u0300-\u036f\u200d\ufe0e\ufe0f]/g, "");
        out += stripped !== ch && [...stripped].every((c) => has.has(c.codePointAt(0)!)) ? stripped : "?";
      }
      return out;
    });
    return { lines, substituted };
  };
}

export function unicodeRenderer(font: PDFFont): TextRenderer {
  return {
    fontName: UNICODE_FONT_NAME,
    measure: (t, size) => font.widthOfTextAtSize(t, size),
    encode: (line) => font.encodeText(line).toString(),
    lines: unicodeDisplayLines(font),
  };
}

// ---- documents ----------------------------------------------------------------------------------------------------------

const N = (s: string) => PDFName.of(s);

function checkValues(entry: PetitionTemplateEntry, values: FieldValues): void {
  const types = new Map<string, "text" | "checkbox">();
  for (const f of entry.fields) if (f.name) types.set(f.name, f.type);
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

/**
 * Fill a FINAL (fillable) document. A text field whose value has characters outside WinAnsi gets, when `unicodeFont` is
 * given, its appearance drawn with that font, its /DA pointed at it and the font registered in the AcroForm /DR (so viewers
 * honouring NeedAppearances rebuild it with the right glyphs); every other field is written exactly as without the font.
 */
export async function fillPetitionDocumentWithReport(
  templateBytes: Uint8Array,
  entry: PetitionTemplateEntry,
  values: FieldValues,
  options: FillOptions = {},
): Promise<FilledDocument> {
  checkValues(entry, values);
  const doc = await PDFDocument.load(templateBytes, { updateMetadata: false });
  const acro = doc.catalog.lookup(N("AcroForm"), PDFDict);
  const helv = acro.lookup(N("DR"), PDFDict).lookup(N("Font"), PDFDict).get(N("Helv"));
  if (!(helv instanceof PDFRef)) throw new Error(`${entry.key}: no /Helv font in the AcroForm resources`);
  // Fields with `fit` are laid out here (size, lines, baseline): every viewer must show those stored appearances, not redraw
  // the text its own way. The other templates keep the captured flag.
  acro.set(N("NeedAppearances"), doc.context.obj(!entry.fields.some((f) => f.fit)));
  const unicode = options.unicodeFont && needsUnicodeFont(values) ? await embedUnicodeFont(doc, options.unicodeFont) : null;
  if (unicode) acro.lookup(N("DR"), PDFDict).lookup(N("Font"), PDFDict).set(N(UNICODE_FONT_NAME), unicode.ref);
  const unicodeR = unicode ? unicodeRenderer(unicode) : null;
  const fallbacks: AppearanceFallback[] = [];
  const layouts = fitted(entry, values, (v) => (unicodeR !== null && hasNonWinAnsi(v) ? unicodeR : HELV));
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
    const useUnicode = unicodeR !== null && hasNonWinAnsi(v);
    if (useUnicode) {
      const da = (dict.get(N("DA")) as PDFString | PDFHexString | undefined)?.decodeText() ?? "";
      dict.set(N("DA"), PDFString.of(da.replace(/\/Helv\b/, `/${UNICODE_FONT_NAME}`)));
    }
    const renderer = useUnicode ? unicodeR : HELV;
    const placed = layouts.get(field.index);
    if (placed) {
      // What a viewer that redraws the field reads: the rectangle, the size in /DA and the multiline flag.
      const da = (dict.get(N("DA")) as PDFString | PDFHexString).decodeText();
      dict.set(N("DA"), PDFString.of(da.replace(/[\d.]+ Tf/, `${num(placed.size)} Tf`)));
      const ff = dict.lookup(N("Ff"));
      const flags = ff instanceof PDFNumber ? ff.asNumber() : 0;
      dict.set(N("Ff"), PDFNumber.of(placed.multiline ? flags | 4096 : flags & ~4096));
      dict.set(N("Rect"), doc.context.obj(placed.rect));
    }
    const ap = textAppearance(v, placed ? { rect: placed.rect, fontSize: field.fontSize } : field, renderer, placed);
    if (ap.substituted.length && !fallbacks.some((f) => f.field === field.name)) fallbacks.push({ field: field.name, characters: ap.substituted });
    const stream = doc.context.flateStream(ap.content, {
      Type: "XObject",
      Subtype: "Form",
      FormType: 1,
      BBox: [0, 0, ap.width, ap.height],
      Matrix: [1, 0, 0, 1, 0, 0],
      Resources: { ProcSet: ["PDF", "Text", "ImageB", "ImageC", "ImageI"], Font: useUnicode ? { [UNICODE_FONT_NAME]: unicode!.ref } : { Helv: helv } },
    });
    dict.set(N("AP"), doc.context.obj({ N: doc.context.register(stream) }));
  }
  const bytes = await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });
  return { bytes, fallbacks };
}

export async function fillPetitionDocument(templateBytes: Uint8Array, entry: PetitionTemplateEntry, values: FieldValues, options: FillOptions = {}): Promise<Uint8Array> {
  return (await fillPetitionDocumentWithReport(templateBytes, entry, values, options)).bytes;
}

/** Kerned width, as the captured previews measure (their text is drawn with kerning). */
function kernedWidth(font: PDFFont): (t: string, s: number) => number {
  return (t, s) => font.widthOfTextAtSize(t, s);
}

/**
 * Draw lines from the baseline `top` downwards. With `bottom`, a line whose middle (half way between the font bounding
 * box's top and bottom) falls below it is not drawn: the captured previews do this (a short box shows "INTENTIONALLY
 * LEFT" without "BLANK"; rule fitted on three captured boxes). Previews only; finals keep every line in /V and appearance.
 */
function drawLines(page: PDFPage, font: PDFFont, lines: string[], x: number, top: number, size: number, bottom?: number): void {
  const step = ((BBOX_TOP - BBOX_BOTTOM) / 1000) * size;
  lines.forEach((line, i) => {
    const y = top - i * step;
    if (bottom !== undefined && y + ((BBOX_TOP + BBOX_BOTTOM) / 2000) * size < bottom) return;
    if (line !== "") page.drawText(line, { x, y, size, font });
  });
}

/**
 * A PREVIEW (non-writable) document: the values drawn onto the pages, no form fields left.
 * Geometry as in the captured previews: x = the field's left edge, first baseline = top - 1 - ascender, line height =
 * font bounding-box height, lines wrapped to the field width; a ticked box = the preview check glyph sized 10/9 of the box
 * height, baseline 2pt above (top - ascender).
 */
export async function flattenPreviewWithReport(
  templateBytes: Uint8Array,
  entry: PetitionTemplateEntry,
  values: FieldValues,
  options: FillOptions = {},
): Promise<FilledDocument> {
  checkValues(entry, values);
  const doc = await PDFDocument.load(templateBytes, { updateMetadata: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const unicode = options.unicodeFont && needsUnicodeFont(values) ? await embedUnicodeFont(doc, options.unicodeFont) : null;
  const unicodeLines = unicode ? unicodeDisplayLines(unicode) : null;
  /** The font and lines for one value: the Unicode font only for a value Helvetica cannot show. */
  const render = (v: string): { font: PDFFont; shown: { lines: string[]; substituted: string[] } } =>
    unicode && unicodeLines && hasNonWinAnsi(v) ? { font: unicode, shown: unicodeLines(v) } : { font, shown: displayLines(v) };
  const pages = doc.getPages();
  const fallbacks: AppearanceFallback[] = [];
  const note = (name: string, chars: string[]) => {
    if (chars.length && !fallbacks.some((f) => f.field === name)) fallbacks.push({ field: name, characters: chars });
  };
  const widgets = fieldWidgets(doc, entry);
  const layouts = fitted(entry, values, (v) => {
    const r = render(v);
    return { lines: () => r.shown, measure: kernedWidth(r.font) };
  });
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
    const r = render(v);
    note(field.name, r.shown.substituted);
    const placed = layouts.get(field.index);
    if (placed) {
      // The same places as in the final's appearance.
      const [left, bottom] = placed.rect;
      if (placed.squeeze) page.pushOperators(pushGraphicsState(), setCharacterSqueeze(placed.squeeze * 100));
      placed.lines.forEach((line, i) => {
        if (line !== "") page.drawText(line, { x: left + 3, y: bottom + placed.baselines[i]!, size: placed.size, font: r.font });
      });
      if (placed.squeeze) page.pushOperators(popGraphicsState());
      continue;
    }
    const size = field.fontSize ?? 12;
    const lines = wrapLines(r.shown.lines.join("\n"), size, x2 - x1, kernedWidth(r.font));
    drawLines(page, r.font, lines, x1, y2 - 1 - (ASCENDER / 1000) * size, size, y1);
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

export async function flattenPreview(templateBytes: Uint8Array, entry: PetitionTemplateEntry, values: FieldValues, options: FillOptions = {}): Promise<Uint8Array> {
  return (await flattenPreviewWithReport(templateBytes, entry, values, options)).bytes;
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
