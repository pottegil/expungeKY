// Fills the petition app's official-form templates (templates/petition/official/*.pdf, described by index.json; see
// scripts/build-official-templates.ts) with answers keyed by FULL field name ("P.27", "O.Case.County", "F.Text Field 6").
// Pure: pdf-lib only, no fs, no clock, no Node APIs. Works in Workers, browsers and Node. Deterministic output.
//
//   fillOfficialDocument(templateBytes, entry, values, { unicodeFont? })  -> { bytes, report }   fillable final
//   flattenOfficialPreview(templateBytes, entry, values, { unicodeFont? }) -> { bytes, report }   same fill, form removed
//   wrapAcrossFields(text, widgets)  -> { perField, overflowText }   lay one long answer over a run of single-line fields
//
// Values (OfficialValue):
//   { kind: "text", text }                   text widgets of the field (every widget of that name gets it)
//   { kind: "check", on }                    single-state checkbox
//   { kind: "state", state | null }          radio-style group: the widget whose on-state equals `state` is on, all others
//                                            Off; null = all Off. (/V on the field = the state, or /Off)
//   { kind: "choice", export, display }      combo; must be one of the template's [export, display] pairs; /V = export value,
//                                            the appearance shows `display`
//   { kind: "freeChoice", text }             combo value not in the list: the field's Edit flag (Ff bit 19) is set and the
//                                            text is written as /V and drawn
// An unknown field name, or a kind that does not suit the field's type, throws (the message names the field, never a value).
//
// Appearances: every text and combo widget we fill gets our own appearance stream: Helvetica (WinAnsi, standard-14, also for
// fields whose /DA says ArialMT; Helvetica-Bold for HeBo), text aligned by /Q, the widget's background and border (/MK, /BS)
// redrawn. Text wider than the box shrinks from the field's size (auto = 10pt) down to 6pt; multiline fields wrap first, then
// shrink. An answer is never cut to a field's /MaxLen (M-5: nothing is ever cut): the limit is raised in the output to the
// answer's length, so /V is what is drawn; a one-line field whose answer is still too wide at 6pt takes further lines when its
// box is high enough, and otherwise is narrowed (Tz, to 60% at most) so that all of it is still drawn. A multi-line field over printed rules (widget `rules` in index.json) puts each line on its own rule when the wrapped
// text has no more lines than rules; otherwise it keeps the tight layout so that nothing is lost. A text value may carry `size`,
// a cap on the drawn size (the resolver uses it to print one long answer over several fields at one size). Text that still does not fit at 6pt is drawn as far as it fits and reported in `report.overflow` (field name and
// number of characters not shown; NEVER the text). Characters outside WinAnsi: /V is exact; the appearance folds them (see winansi.ts) and `report.fallbacks` lists
// them per field, unless `unicodeFont` (templates/fonts/NotoSans-Regular.ttf bytes) is given, in which case the affected widgets
// use it (embedded as a subset, /DA and /DR pointed at it), as in fill.ts.
// The finals stay fillable (/NeedAppearances false, our appearances are the shown ones). Apple's viewers (Preview, iOS) show
// an appearance only on a read-only field; an editable one they lay out again from /V, /DA and the rectangle, in whole points,
// with 8pt of the width unused (measured; see also fill.ts). So a filled one-line field is left editable only when that gives
// the same: its /DA names the size used. Where it would not (multi-line fields, whose lines Apple spaces its own way and may
// drop; text narrowed or too wide; a non-WinAnsi value; a typed county that is on no list) the filled field is made
// read-only, so the stored appearance is what every viewer shows. Fields left blank stay editable. A typed county is also
// added to that field's own option list in the filled copy: Firefox shows a list value only if it is in the list. The preview draws each widget's
// normal appearance onto its page (the template's own for checkboxes and blank fields, ours for filled ones) and removes the
// form completely (widgets, fields, AcroForm); the original page content streams are kept as they are in both.
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFString, StandardFontEmbedder, StandardFonts } from "pdf-lib";
import type { PDFFont, PDFObject } from "pdf-lib";
import type { AppearanceFallback, TextRenderer } from "./fill.ts";
import { UNICODE_FONT_NAME, embedUnicodeFont, hasNonWinAnsi, unicodeRenderer, wrapLines } from "./fill.ts";
import { FF, N, borderWidth, collectFields, decorationOps, fieldFlags, fmt, inherited, textOf, widgetRect } from "./official-fields.ts";
import type { FieldNode, WidgetNode } from "./official-fields.ts";
import type { OfficialTemplateEntry, OfficialWidget } from "./official-templates.ts";
import { displayable, pdfLiteral } from "./winansi.ts";

export type OfficialValue =
  /** `size`: draw no larger than this (used by the resolver to print one long answer over several lines at one size). */
  | { kind: "text"; text: string; size?: number }
  | { kind: "check"; on: boolean }
  | { kind: "state"; state: string | null }
  | { kind: "choice"; export: string; display: string }
  | { kind: "freeChoice"; text: string };
/** Full field name -> value. Fields not named stay blank. */
export type OfficialValues = Record<string, OfficialValue>;

export interface OfficialFillReport {
  /** Fields drawn smaller than their normal size, with the smallest size used. */
  shrunk: { field: string; fontSize: number }[];
  /** Fields whose text did not fit at the minimum size: characters not shown. */
  overflow: { field: string; lostChars: number }[];
  /** Fields whose drawn text had to replace characters the font cannot show (the stored /V is exact). */
  fallbacks: AppearanceFallback[];
}

export interface OfficialFillOptions {
  unicodeFont?: Uint8Array;
}

export const MIN_FONT_SIZE = 6;
/** A one-line answer still too wide at the smallest size is narrowed, down to this, before any of it is left out. */
export const MIN_SQUEEZE = 0.6;
/** Width of a field that a viewer redrawing from the value does not use (Apple: text starts 3pt in). */
export const REDRAW_PADDING = 8;
/** A one-line field stays editable only when its whole-point size is at most this much below the size that fits the box. */
const EDITABLE_LOSS = 1.5;
const AUTO_FONT_SIZE = 10;

// ---- Helvetica metrics -------------------------------------------------------------------------------------------------

type Metrics = { font: { FontBBox: number[]; Ascender: number }; width: (t: string, s: number) => number };
function metrics(face: StandardFonts.Helvetica | StandardFonts.HelveticaBold): Metrics {
  const e = StandardFontEmbedder.for(face as unknown as Parameters<typeof StandardFontEmbedder.for>[0]);
  return {
    font: e.font as unknown as Metrics["font"],
    // Without kerning: each line is shown with a single Tj, which does not kern.
    width: (t, s) => {
      let w = 0;
      for (const ch of t) w += e.widthOfTextAtSize(ch, s);
      return w;
    },
  };
}
const REGULAR = metrics(StandardFonts.Helvetica);
const BOLD = metrics(StandardFonts.HelveticaBold);
const [, BBOX_BOTTOM, , BBOX_TOP] = REGULAR.font.FontBBox as [number, number, number, number];
/** Line height as a multiple of the font size. */
const LINE_FACTOR = (BBOX_TOP - BBOX_BOTTOM) / 1000;

function helvLines(value: string): { lines: string[]; substituted: string[] } {
  const substituted: string[] = [];
  const lines = value.split(/\r\n|\r|\n/).map((l) => {
    const d = displayable(l);
    for (const c of d.substituted) if (!substituted.includes(c)) substituted.push(c);
    return d.text;
  });
  return { lines, substituted };
}

function helvRenderer(bold: boolean): TextRenderer {
  const m = bold ? BOLD : REGULAR;
  return { fontName: bold ? "HeBo" : "Helv", measure: m.width, encode: pdfLiteral, lines: helvLines };
}

/**
 * Lay one long answer across a sequence of single-line fields. Words are placed greedily by measured Helvetica width at each
 * field's font size (`fontSize` 0 = auto = 10pt); `width` is the field's box width, of which `padding` (default 8: what a
 * viewer redrawing the field does not use) is not usable. A word wider than a whole field is broken between characters. Runs of whitespace (including line breaks)
 * count as one space. Whatever does not fit in the last field comes back as `overflowText`; unused fields get "".
 * Widths are Helvetica's: when the answer has characters outside WinAnsi and a Unicode font is used, allow some slack.
 */
export function wrapAcrossFields(
  text: string,
  widgets: { name: string; width: number; fontSize: number }[],
  options: { padding?: number; maxSize?: number } = {},
): { perField: Record<string, string>; overflowText: string } {
  const padding = options.padding ?? REDRAW_PADDING;
  const perField: Record<string, string> = {};
  const words = text.split(/\s+/).filter((w) => w !== "");
  const measure = (t: string, size: number) => REGULAR.width(helvLines(t).lines.join(" "), size);
  let next = 0;
  let pending: string | null = null;
  for (const w of widgets) {
    if (w.name in perField) throw new Error(`wrapAcrossFields: field ${w.name} listed twice`);
    const natural = w.fontSize > 0 ? w.fontSize : AUTO_FONT_SIZE;
    const size = options.maxSize !== undefined ? Math.min(natural, options.maxSize) : natural;
    const cap = w.width - padding;
    let line = "";
    for (;;) {
      const word: string | undefined = pending ?? words[next];
      if (word === undefined) break;
      const candidate = line === "" ? word : `${line} ${word}`;
      if (measure(candidate, size) <= cap) {
        line = candidate;
        if (pending !== null) pending = null;
        else next++;
        continue;
      }
      if (line !== "") break; // the word starts the next field
      // The word alone is wider than the field: take as many characters as fit (at least one) and carry the rest.
      const chars: string[] = [...word];
      let n = chars.length - 1;
      while (n > 1 && measure(chars.slice(0, n).join(""), size) > cap) n--;
      line = chars.slice(0, Math.max(1, n)).join("");
      const rest: string = chars.slice(Math.max(1, n)).join("");
      if (pending === null) next++;
      pending = rest === "" ? null : rest;
      break;
    }
    perField[w.name] = line;
  }
  const rest = pending !== null ? [pending, ...words.slice(next)] : words.slice(next);
  return { perField, overflowText: rest.join(" ") };
}

// ---- layout of one widget's text ---------------------------------------------------------------------------------------

interface Layout {
  content: string;
  size: number;
  /** Size the field asked for (its /DA size; auto = 10, or less when the box is shorter), to tell a shrink. */
  startSize: number;
  lost: number;
  substituted: string[];
  /** A viewer that redraws the field from its value shows the same: one line, a whole-point size, narrow enough. */
  redraws: boolean;
  /** A one-line field's answer took several lines: the field is marked multiline, so a redrawing viewer wraps it too. */
  wrapped: boolean;
}

/** Height of a ruled line's baseline above its printed rule (descenders just reach the rule). */
const RULE_GAP = 2.5;

const cpCount = (s: string) => [...s].length;

function layoutText(text: string, info: OfficialWidget, dict: PDFDict, renderer: TextRenderer, maxSize?: number): Layout {
  const [x1, y1, x2, y2] = info.rect;
  const w = x2 - x1;
  const h = y2 - y1;
  const bw = borderWidth(dict);
  const padX = Math.max(2, bw + 1);
  const padY = Math.max(1, bw);
  const availW = w - 2 * padX;
  const availH = h - 2 * padY;
  const shown = renderer.lines(text);
  let start = info.fontSize > 0 ? info.fontSize : AUTO_FONT_SIZE;
  if (info.fontSize <= 0) start = Math.min(start, Math.max(MIN_FONT_SIZE, Math.floor((availH / LINE_FACTOR) * 10) / 10));
  const startSize = start;
  if (maxSize !== undefined) start = Math.max(MIN_FONT_SIZE, Math.min(start, maxSize));
  const floor = Math.min(start, MIN_FONT_SIZE);
  let size = start;
  let lines: string[];
  let lost = 0;
  let squeeze = 1;
  let redraws = false;
  // A one-line field whose answer is too wide even at the smallest size wraps, when its box holds a second line.
  const wrapped = !info.multiline && 2 * LINE_FACTOR * floor <= availH && renderer.measure(shown.lines.join(" "), floor) > availW;
  const multiline = info.multiline || wrapped;

  if (!multiline) {
    const line = shown.lines.join(" ");
    const wide = renderer.measure(line, size);
    if (wide > availW && wide > 0) {
      size = Math.max(floor, Math.floor(((size * availW) / wide) * 100) / 100);
      while (size > floor && renderer.measure(line, size) > availW) size = Math.max(floor, Math.round((size - 0.01) * 100) / 100);
    }
    const atSize = renderer.measure(line, size);
    if (atSize > availW) squeeze = Math.max(MIN_SQUEEZE, Math.floor((availW / atSize) * 1000) / 1000);
    const chars = [...line];
    while (chars.length > 0 && renderer.measure(chars.join(""), size) * squeeze > availW) chars.pop();
    lost = cpCount(line) - chars.length;
    lines = [chars.join("")];
    // The same line at a whole-point size that a redrawing viewer shows in full, when that costs little size.
    let whole = Math.floor(size);
    while (whole > MIN_FONT_SIZE && renderer.measure(line, whole) > w - REDRAW_PADDING) whole--;
    if (whole >= MIN_FONT_SIZE && renderer.measure(line, whole) <= w - REDRAW_PADDING && whole >= size - EDITABLE_LOSS) {
      size = whole;
      squeeze = 1;
      lost = 0;
      lines = [line];
      redraws = true;
    }
  } else {
    const fit = (s: number) => wrapLines(shown.lines.join("\n"), s, availW, renderer.measure);
    lines = fit(size);
    while (lines.length * LINE_FACTOR * size > availH && size > floor) {
      size = Math.max(floor, Math.round((size - 0.5) * 100) / 100);
      lines = fit(size);
    }
    const capacity = Math.max(1, Math.floor(availH / (LINE_FACTOR * size) + 1e-6));
    if (lines.length > capacity) {
      lost = lines.slice(capacity).reduce((n, l) => n + cpCount(l), 0);
      lines = lines.slice(0, capacity);
    }
  }

  // Multi-line field over printed rules: when the wrapped text has no more lines than there are rules, each line sits on its own rule.
  let onRules: number[] | null = null;
  if (info.multiline && info.rules && info.rules.length > 0) {
    const ruled = wrapLines(shown.lines.join("\n"), start, availW, renderer.measure);
    if (ruled.length <= info.rules.length) {
      onRules = info.rules.map((r) => r - y1 + RULE_GAP);
      lines = ruled;
      size = start;
      lost = 0;
    }
  }

  let body = "";
  lines.forEach((raw, i) => {
    const line = raw.replace(/ +$/, "");
    const tw = renderer.measure(line, size) * squeeze;
    const x = info.align === 1 ? padX + (availW - tw) / 2 : info.align === 2 ? padX + availW - tw : padX;
    const y = onRules
      ? onRules[i]!
      : multiline
      ? h - padY - (BBOX_TOP / 1000) * size - i * LINE_FACTOR * size
      : (h - LINE_FACTOR * size) / 2 - (BBOX_BOTTOM / 1000) * size;
    if (line === "") return;
    body += `1 0 0 1 ${fmt(x)} ${fmt(y)} Tm ${i === 0 ? `/${renderer.fontName} ${fmt(size)} Tf ` : ""}0 g ${renderer.encode(line)} Tj `;
  });
  const narrow = squeeze < 1 ? `${fmt(squeeze * 100)} Tz ` : "";
  const content = `${decorationOps(w, h, dict)}/Tx BMC q ${fmt(padY)} ${fmt(padY)} ${fmt(w - 2 * padY)} ${fmt(h - 2 * padY)} re W n BT ${narrow}${body}ET Q EMC `;
  return { content, size, startSize, lost, substituted: shown.substituted, redraws, wrapped };
}

// ---- filling -----------------------------------------------------------------------------------------------------------

/** PDF text string: plain for printable ASCII, UTF-16 otherwise. */
function pdfText(s: string): PDFString | PDFHexString {
  // PDFString.of takes the text already escaped as a PDF literal: unbalanced parentheses and backslashes in an answer must be escaped.
  return /^[\x20-\x7e]*$/.test(s) ? PDFString.of(s.replace(/[\\()]/g, "\\$&")) : PDFHexString.fromText(s);
}

interface Group {
  fields: FieldNode[];
  widgets: { w: WidgetNode; info: OfficialWidget }[];
}

function groupsOf(doc: PDFDocument, entry: OfficialTemplateEntry): Map<string, Group> {
  const { fields, widgets } = collectFields(doc);
  if (widgets.length !== entry.widgets.length) throw new Error(`${entry.key}: template does not match its index`);
  const groups = new Map<string, Group>();
  widgets.forEach((w, i) => {
    const info = entry.widgets[i]!;
    if (w.field.name !== info.name) throw new Error(`${entry.key}: widget ${i} is not ${info.name}`);
    let g = groups.get(info.name);
    if (!g) groups.set(info.name, (g = { fields: [], widgets: [] }));
    g.widgets.push({ w, info });
  });
  for (const f of fields) groups.get(f.name)!.fields.push(f);
  return groups;
}

async function applyValues(
  doc: PDFDocument,
  entry: OfficialTemplateEntry,
  values: OfficialValues,
  options: OfficialFillOptions,
): Promise<OfficialFillReport> {
  const ctx = doc.context;
  const acro = doc.catalog.lookup(N("AcroForm"), PDFDict);
  acro.set(N("NeedAppearances"), ctx.obj(false));
  const groups = groupsOf(doc, entry);

  const shrunk = new Map<string, number>();
  const overflow = new Map<string, number>();
  const fallbacks: AppearanceFallback[] = [];
  const fonts = new Map<string, PDFFont>();
  const face = async (bold: boolean): Promise<PDFFont> => {
    const k = bold ? "HeBo" : "Helv";
    let f = fonts.get(k);
    if (!f) fonts.set(k, (f = await doc.embedFont(bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica)));
    return f;
  };
  let unicode: PDFFont | null = null;
  const lose = (field: string, n: number) => {
    if (n > 0) overflow.set(field, Math.max(overflow.get(field) ?? 0, n));
  };

  /** An answer longer than the field's /MaxLen raises the limit in this document: the value stored is the value drawn. */
  const allow = (g: Group, length: number): void => {
    for (const { w, info } of g.widgets) {
      if (info.maxLen === null || length <= info.maxLen) continue;
      for (let d: PDFDict | undefined = w.dict; d; d = d.lookupMaybe(N("Parent"), PDFDict)) if (d.has(N("MaxLen"))) d.set(N("MaxLen"), PDFNumber.of(length));
    }
  };

  /** The stored appearance becomes what every viewer shows (see the header). */
  const readOnly = (g: Group): void => {
    for (const f of g.fields) f.dict.set(N("Ff"), PDFNumber.of(fieldFlags(f.dict) | FF.readOnly));
  };

  const drawText = async (name: string, g: Group, shownText: string, storedText: string, maxSize?: number): Promise<void> => {
    for (const f of g.fields) {
      f.dict.set(N("V"), pdfText(storedText));
    }
    let fieldLost = 0;
    for (const { w, info } of g.widgets) {
      const useUnicode = options.unicodeFont !== undefined && hasNonWinAnsi(shownText);
      let renderer: TextRenderer;
      let fontRef: PDFRef;
      if (useUnicode) {
        unicode ??= await embedUnicodeFont(doc, options.unicodeFont!);
        renderer = unicodeRenderer(unicode);
        fontRef = unicode.ref;
        acro.lookup(N("DR"), PDFDict).lookup(N("Font"), PDFDict).set(N(UNICODE_FONT_NAME), unicode.ref);
        const da = textOf(inherited(w.dict, "DA")) ?? textOf(acro.get(N("DA"))) ?? "/Helv 0 Tf 0 g";
        w.dict.set(N("DA"), PDFString.of(da.replace(/\/\S+(?=\s+-?[\d.]+\s+Tf)/, `/${UNICODE_FONT_NAME}`)));
      } else {
        const bold = /HeBo|Bold/i.test(info.fontName);
        renderer = helvRenderer(bold);
        fontRef = (await face(bold)).ref;
      }
      const lay = layoutText(shownText, info, w.dict, renderer, maxSize);
      if (lay.redraws && !useUnicode) {
        // What a redrawing viewer reads: the font and the size used here.
        w.dict.set(N("DA"), PDFString.of(`/${renderer.fontName} ${fmt(lay.size)} Tf 0 g`));
        const dr = acro.lookup(N("DR"), PDFDict).lookup(N("Font"), PDFDict);
        if (!dr.has(N(renderer.fontName))) dr.set(N(renderer.fontName), fontRef);
      } else {
        readOnly(g);
      }
      fieldLost = Math.max(fieldLost, lay.lost);
      if (lay.wrapped) for (const f of g.fields) f.dict.set(N("Ff"), PDFNumber.of(fieldFlags(f.dict) | FF.multiline));
      if (lay.size < lay.startSize - 1e-9) shrunk.set(name, Math.min(shrunk.get(name) ?? Infinity, lay.size));
      if (lay.substituted.length && !fallbacks.some((f) => f.field === name)) fallbacks.push({ field: name, characters: lay.substituted });
      const [x1, y1, x2, y2] = info.rect;
      const stream = ctx.flateStream(lay.content, {
        Type: "XObject",
        Subtype: "Form",
        FormType: 1,
        BBox: [0, 0, Number(fmt(x2 - x1)), Number(fmt(y2 - y1))],
        Matrix: [1, 0, 0, 1, 0, 0],
        Resources: { ProcSet: ["PDF", "Text"], Font: { [renderer.fontName]: fontRef } },
      });
      w.dict.set(N("AP"), ctx.obj({ N: ctx.register(stream) }));
    }
    lose(name, fieldLost);
  };

  for (const name of Object.keys(values).sort()) {
    const v = values[name]!;
    const g = groups.get(name);
    if (!g) throw new Error(`${entry.key}: no field named ${JSON.stringify(name)}`);
    const type = g.widgets[0]!.info.type;
    const need = v.kind === "text" ? "text" : v.kind === "check" || v.kind === "state" ? "checkbox" : "combo";
    if (type !== need) throw new Error(`${entry.key}: value kind ${v.kind} does not suit the ${type} field ${name}`);

    if (v.kind === "text" || v.kind === "freeChoice") {
      const text = v.text;
      allow(g, cpCount(text));
      if (v.kind === "freeChoice" && text !== "") {
        for (const f of g.fields) f.dict.set(N("Ff"), PDFNumber.of(fieldFlags(f.dict) | FF.edit));
        // In this document's copy of the list (the template's array may be shared between fields, so it is not changed).
        const listed = g.widgets[0]!.info.options ?? [];
        if (!listed.some(([e]) => e === text)) {
          for (const { w } of g.widgets) w.dict.delete(N("Opt"));
          for (const f of g.fields) f.dict.set(N("Opt"), ctx.obj([...listed, [text, text] as [string, string]].map(([e, d]) => ctx.obj([pdfText(e), pdfText(d)]))));
        }
        readOnly(g);
      }
      if (text === "") {
        for (const f of g.fields) f.dict.delete(N("V"));
        continue;
      }
      await drawText(name, g, text, text, v.kind === "text" ? v.size : undefined);
    } else if (v.kind === "choice") {
      const options0 = g.widgets[0]!.info.options!;
      if (!options0.some(([e, d]) => e === v.export && d === v.display)) throw new Error(`${entry.key}: the choice for ${name} is not one of its options`);
      for (const f of g.fields) f.dict.set(N("V"), pdfText(v.export));
      await drawText(name, g, v.display, v.export);
    } else if (v.kind === "check") {
      const states = new Set(g.widgets.map((x) => x.info.onState));
      if (v.on && states.size !== 1) throw new Error(`${entry.key}: ${name} has several on-states; use kind "state"`);
      const on = g.widgets[0]!.info.onState!;
      for (const f of g.fields) f.dict.set(N("V"), v.on ? N(on) : N("Off"));
      for (const { w, info } of g.widgets) w.dict.set(N("AS"), v.on ? N(info.onState!) : N("Off"));
    } else {
      const state = v.state;
      if (state !== null && !g.widgets.some((x) => x.info.onState === state)) throw new Error(`${entry.key}: ${name} has no state ${JSON.stringify(state)}`);
      for (const f of g.fields) f.dict.set(N("V"), state === null ? N("Off") : N(state));
      for (const { w, info } of g.widgets) w.dict.set(N("AS"), state !== null && info.onState === state ? N(state) : N("Off"));
    }
  }

  return {
    shrunk: [...shrunk].sort(([a], [b]) => (a < b ? -1 : 1)).map(([field, fontSize]) => ({ field, fontSize })),
    overflow: [...overflow].sort(([a], [b]) => (a < b ? -1 : 1)).map(([field, lostChars]) => ({ field, lostChars })),
    fallbacks: fallbacks.sort((a, b) => (a.field < b.field ? -1 : 1)),
  };
}

const SAVE = { useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false } as const;

/** The fillable final: the template with the values written (/V, /AS) and our appearance streams. */
export async function fillOfficialDocument(
  templateBytes: Uint8Array,
  entry: OfficialTemplateEntry,
  values: OfficialValues,
  options: OfficialFillOptions = {},
): Promise<{ bytes: Uint8Array; report: OfficialFillReport }> {
  const doc = await PDFDocument.load(templateBytes, { updateMetadata: false });
  const report = await applyValues(doc, entry, values, options);
  return { bytes: await doc.save(SAVE), report };
}

// ---- preview (flattened) -----------------------------------------------------------------------------------------------

const nums = (a: PDFArray | undefined, dflt: number[]) => (a ? a.asArray().map((n) => (n as PDFNumber).asNumber()) : dflt);

/** Matrix that maps an appearance stream's transformed bounding box onto the widget's rectangle (PDF 32000-1, 12.5.5). */
function placement(ap: PDFRawStream, rect: [number, number, number, number]): number[] {
  const [b0, b1, b2, b3] = nums(ap.dict.lookupMaybe(N("BBox"), PDFArray), [0, 0, 1, 1]) as [number, number, number, number];
  const [a, b, c, d, e, f] = nums(ap.dict.lookupMaybe(N("Matrix"), PDFArray), [1, 0, 0, 1, 0, 0]) as [number, number, number, number, number, number];
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [x, y] of [[b0, b1], [b2, b1], [b2, b3], [b0, b3]] as [number, number][]) {
    xs.push(a * x + c * y + e);
    ys.push(b * x + d * y + f);
  }
  const tx0 = Math.min(...xs);
  const ty0 = Math.min(...ys);
  const sx = (rect[2] - rect[0]) / (Math.max(...xs) - tx0 || 1);
  const sy = (rect[3] - rect[1]) / (Math.max(...ys) - ty0 || 1);
  return [sx, 0, 0, sy, rect[0] - tx0 * sx, rect[1] - ty0 * sy];
}

function dropUnreachable(doc: PDFDocument): void {
  const ctx = doc.context;
  const seen = new Set<string>();
  const visit = (o: PDFObject | undefined): void => {
    if (o instanceof PDFRef) {
      if (seen.has(o.tag)) return;
      seen.add(o.tag);
      visit(ctx.lookup(o));
    } else if (o instanceof PDFRawStream) visit(o.dict);
    else if (o instanceof PDFDict) for (const [, v] of o.entries()) visit(v);
    else if (o instanceof PDFArray) for (const v of o.asArray()) visit(v);
  };
  visit(ctx.trailerInfo.Root);
  for (const [ref] of ctx.enumerateIndirectObjects()) if (!seen.has(ref.tag)) ctx.delete(ref);
}

/** The same fill as the final, then the form flattened: widget appearances drawn on the pages, every field removed. */
export async function flattenOfficialPreview(
  templateBytes: Uint8Array,
  entry: OfficialTemplateEntry,
  values: OfficialValues,
  options: OfficialFillOptions = {},
): Promise<{ bytes: Uint8Array; report: OfficialFillReport }> {
  const doc = await PDFDocument.load(templateBytes, { updateMetadata: false });
  const report = await applyValues(doc, entry, values, options);
  const ctx = doc.context;
  const { widgets } = collectFields(doc);
  const byPage = new Map<string, { page: ReturnType<PDFDocument["getPage"]>; draws: string[] }>();
  const pages = doc.getPages();
  let n = 0;
  for (const w of widgets) {
    const flags = w.dict.get(N("F"));
    const f = flags instanceof PDFNumber ? flags.asNumber() : 0;
    if (f & (2 | 32)) continue; // hidden, no-view
    const ap = w.dict.lookupMaybe(N("AP"), PDFDict);
    let nRef = ap?.get(N("N"));
    if (nRef && !(ctx.lookup(nRef) instanceof PDFRawStream)) {
      const states = ctx.lookup(nRef);
      const as = w.dict.get(N("AS"));
      nRef = states instanceof PDFDict && as instanceof PDFName ? states.get(as) : undefined;
    }
    const stream = nRef ? ctx.lookup(nRef) : undefined;
    if (!(nRef instanceof PDFRef) || !(stream instanceof PDFRawStream)) continue;
    const page = pages.find((p) => (p.node.lookupMaybe(N("Annots"), PDFArray)?.asArray() ?? []).some((a) => a === w.ref || (a as PDFRef).tag === w.ref.tag));
    if (!page) continue;
    const name = `FlatAP${n++}`;
    const res = page.node.lookup(N("Resources"), PDFDict);
    let xo = res.lookupMaybe(N("XObject"), PDFDict);
    if (!xo) res.set(N("XObject"), (xo = ctx.obj({})));
    xo.set(N(name), nRef);
    let slot = byPage.get(page.ref.tag);
    if (!slot) byPage.set(page.ref.tag, (slot = { page, draws: [] }));
    slot.draws.push(`q ${placement(stream, widgetRect(w.dict)).map(fmt).join(" ")} cm /${name} Do Q`);
  }
  for (const { page, draws } of byPage.values()) {
    const c = page.node.get(N("Contents"));
    const resolved = c instanceof PDFRef ? ctx.lookup(c) : c;
    const existing = resolved instanceof PDFArray ? resolved.asArray() : [c!];
    const head = ctx.register(ctx.flateStream("q "));
    const tail = ctx.register(ctx.flateStream(`Q\n${draws.join("\n")}\n`));
    page.node.set(N("Contents"), ctx.obj([head, ...existing, tail]));
  }
  // Remove the form: widgets from the pages' /Annots, the AcroForm, and (below) every object no longer reachable.
  const widgetTags = new Set(widgets.map((w) => w.ref.tag));
  for (const page of pages) {
    const annots = page.node.lookupMaybe(N("Annots"), PDFArray);
    if (!annots) continue;
    const keep = annots.asArray().filter((r) => !(r instanceof PDFRef && widgetTags.has(r.tag)));
    if (keep.length) page.node.set(N("Annots"), ctx.obj(keep));
    else page.node.delete(N("Annots"));
  }
  doc.catalog.delete(N("AcroForm"));
  dropUnreachable(doc);
  return { bytes: await doc.save(SAVE), report };
}

/** True when a value's text has characters outside WinAnsi, so the Unicode font is worth fetching. */
export function needsUnicodeFontOfficial(values: OfficialValues): boolean {
  return Object.values(values).some((v) => (v.kind === "text" || v.kind === "freeChoice" ? hasNonWinAnsi(v.text) : v.kind === "choice" ? hasNonWinAnsi(v.display) : false));
}
