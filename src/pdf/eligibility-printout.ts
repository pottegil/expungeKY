// Fills the date and the user's optional label into an eligibility "list of answers" printout template.
// The templates (templates/eligibility/*.pdf, built by scripts/build-templates.ts from the captured samples) are
// flattened PDFs. Everything is static except two strings in a small Form XObject, which the build replaced by
// placeholders. Pure: pdf-lib only, no fs. Works in the browser, in Workers and in Node.
//
// Label encoding decision (non-WinAnsi characters)
//   The form text is unembedded Helvetica with WinAnsiEncoding. Everything WinAnsi can express (ASCII, Latin-1
//   accents, curly quotes, euro, etc.) is written exactly, as a hex string, so parentheses and backslashes need no
//   escaping and cannot break the stream. For characters WinAnsi cannot express we do NOT embed a font: a Unicode
//   font subset needs @pdf-lib/fontkit plus a font file with the glyphs (hundreds of KB to MBs per script, and CJK or
//   emoji need several fonts), which would be loaded in every browser for a rare case. Instead, such characters are
//   folded to their base letter when one exists (accents stripped, "Ł" -> "L", "ø" -> "o", ...) and otherwise
//   written as "?". This is never silent: `analyzeLabel()` reports every substitution so the UI can warn before
//   generating, and `strictEncoding: true` makes fillPrintout throw `UnsupportedLabelCharacterError` instead.
//   Trade-off: a name like "Łukasz" prints as "Lukasz"; a name in a non-Latin script prints as question marks.
//
// Long label decision
//   Nothing is truncated. The label is shrunk (12pt down to 6pt) to fit between its slot position and the right
//   margin. If it does not fit even at 6pt, fillPrintout throws `LabelTooLongError` (carrying the maximum width) so
//   the UI can ask the user to shorten it, rather than printing off the page or silently cutting text.
import { PDFDocument, StandardFonts } from "pdf-lib";
import { parseShowOps, readXObject, writeXObject } from "./printout-stream.ts";

export interface PrintoutSlots {
  /** Name of the Form XObject on page 1 holding the variable text. */
  xobject: string;
  /** Literal placeholder string in the template stream to be replaced by the formatted date. */
  datePlaceholder: string;
  label: {
    /** Literal placeholder string in the template stream to be replaced by the label. */
    placeholder: string;
    /** Slot position and size as in the original capture (points; PDF user space). */
    x: number;
    y: number;
    fontSize: number;
  };
  pageWidth: number;
}

export class LabelTooLongError extends Error {
  readonly maxWidth: number;
  readonly width: number;
  constructor(width: number, maxWidth: number) {
    super(`The label is too long to fit on the printout (needs ${width.toFixed(0)}pt, ${maxWidth.toFixed(0)}pt available at the smallest size).`);
    this.name = "LabelTooLongError";
    this.width = width;
    this.maxWidth = maxWidth;
  }
}

export class UnsupportedLabelCharacterError extends Error {
  readonly characters: string[];
  constructor(characters: string[]) {
    super(`The label contains characters the printout font cannot show: ${characters.join(" ")}`);
    this.name = "UnsupportedLabelCharacterError";
    this.characters = characters;
  }
}

export interface FillOptions {
  /** Throw instead of substituting characters WinAnsi cannot express. Default false. */
  strictEncoding?: boolean;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "November 9, 2026": full month name, day without leading zero, 4-digit year; local time. */
export function formatPrintoutDate(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

// Unicode code points of Windows-1252 bytes 0x80-0x9F (the part that differs from Latin-1). 0 = undefined byte.
const CP1252_HIGH = [
  0x20ac, 0, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017d, 0,
  0, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0, 0x017e, 0x0178,
];

function winAnsiByte(cp: number): number | undefined {
  if (cp >= 0x20 && cp <= 0x7e) return cp;
  if (cp >= 0xa0 && cp <= 0xff) return cp;
  const i = CP1252_HIGH.indexOf(cp);
  if (cp !== 0 && i >= 0) return 0x80 + i;
  return undefined;
}

// Letters with no canonical decomposition that still have an obvious base letter.
const FOLD: Record<string, string> = {
  Ł: "L", ł: "l", Đ: "D", đ: "d", Ħ: "H", ħ: "h", ı: "i", Ŋ: "N", ŋ: "n", Ŧ: "T", ŧ: "t", Ĳ: "IJ", ĳ: "ij", ẞ: "SS",
};

export interface LabelAnalysis {
  /** The text that will be printed. */
  text: string;
  /** Characters that were replaced (deduplicated, in order of appearance). */
  substituted: string[];
}

/** What would be printed for `label`, and which characters had to be replaced. Whitespace runs are kept as typed except control characters, which become spaces. */
export function analyzeLabel(label: string): LabelAnalysis {
  const substituted: string[] = [];
  const note = (ch: string) => {
    if (!substituted.includes(ch)) substituted.push(ch);
  };
  let text = "";
  for (const ch of label.normalize("NFC")) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x20 || cp === 0x7f || (cp >= 0x80 && cp < 0xa0 && winAnsiByte(cp) === undefined)) {
      text += " ";
      continue;
    }
    if (winAnsiByte(cp) !== undefined) {
      text += ch;
      continue;
    }
    note(ch);
    let base = FOLD[ch] ?? "";
    if (!base) {
      // Strip combining marks (and variation selectors / joiners) from the canonical decomposition.
      const stripped = ch.normalize("NFD").replace(/[̀-ͯ‍︎️]/g, "");
      if ([...stripped].every((c) => winAnsiByte(c.codePointAt(0)!) !== undefined)) base = stripped;
    }
    text += base || "?";
  }
  return { text, substituted };
}

function toHex(text: string): string {
  let hex = "";
  for (const ch of text) hex += winAnsiByte(ch.codePointAt(0)!)!.toString(16).padStart(2, "0");
  return `<${hex}>`;
}

function replaceOnce(haystack: string, needle: string, replacement: string): string {
  const i = haystack.indexOf(needle);
  if (i < 0 || haystack.indexOf(needle, i + 1) >= 0) throw new Error(`placeholder ${needle} not found exactly once in the template`);
  return haystack.slice(0, i) + replacement + haystack.slice(i + needle.length);
}

const MIN_FONT_SIZE = 6;
const RIGHT_MARGIN = 36;

export async function fillPrintout(
  templateBytes: Uint8Array,
  slots: PrintoutSlots,
  values: { label: string; date: Date | string },
  options: FillOptions = {},
): Promise<Uint8Array> {
  const dateText = analyzeLabel(typeof values.date === "string" ? values.date : formatPrintoutDate(values.date));
  const label = analyzeLabel(values.label.trim());
  if (options.strictEncoding && (label.substituted.length || dateText.substituted.length)) {
    throw new UnsupportedLabelCharacterError([...label.substituted, ...dateText.substituted]);
  }

  // updateMetadata:false keeps the template's Info dictionary untouched (no new ModDate/Producer).
  const doc = await PDFDocument.load(templateBytes, { updateMetadata: false });
  const handle = readXObject(doc);
  let stream = handle.text;

  stream = replaceOnce(stream, `(${slots.datePlaceholder})`, toHex(dateText.text));

  let labelHex = "<>";
  let fontSize = slots.label.fontSize;
  if (label.text) {
    const measure = await PDFDocument.create();
    const font = await measure.embedFont(StandardFonts.Helvetica);
    const maxWidth = slots.pageWidth - RIGHT_MARGIN - slots.label.x;
    const widthAt = (size: number) => font.widthOfTextAtSize(label.text, size);
    while (widthAt(fontSize) > maxWidth && fontSize > MIN_FONT_SIZE) fontSize = Math.max(MIN_FONT_SIZE, fontSize - 0.5);
    if (widthAt(fontSize) > maxWidth) throw new LabelTooLongError(widthAt(fontSize), maxWidth);
    labelHex = toHex(label.text);
  }
  stream = replaceOnce(stream, `(${slots.label.placeholder})`, labelHex);
  if (fontSize !== slots.label.fontSize) {
    // Only the label's own `Tf` changes: find its show operation by the hex operand we just wrote.
    const op = parseShowOps(stream).find((o) => o.operand.includes(labelHex) && o.operand !== toHex(dateText.text));
    if (!op) throw new Error("label operation not found after substitution");
    const head = stream.slice(0, op.start);
    const tf = [...head.matchAll(/([\d.]+)(\s+Tf)/g)].at(-1)!;
    stream = head.slice(0, tf.index) + `${fontSize}${tf[2]}` + head.slice(tf.index + tf[0].length) + stream.slice(op.start);
  }

  writeXObject(doc, handle, stream);
  return doc.save({ useObjectStreams: false, addDefaultPage: false });
}
