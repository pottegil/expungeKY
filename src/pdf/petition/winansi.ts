// WinAnsi (Windows-1252) helpers for the petition PDFs. The forms' text fields use the standard Helvetica font with
// WinAnsiEncoding (/Helv in the AcroForm /DR), so appearance streams can only show characters WinAnsi can encode.
// Pure; no pdf-lib.

// Unicode code points of Windows-1252 bytes 0x80-0x9F. 0 = byte undefined in Windows-1252.
const CP1252_HIGH = [
  0x20ac, 0, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017d, 0,
  0, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0, 0x017e, 0x0178,
];

/** The WinAnsi byte for a code point, or undefined when WinAnsi cannot express it. Control characters are undefined. */
export function winAnsiByte(cp: number): number | undefined {
  if (cp >= 0x20 && cp <= 0x7e) return cp;
  if (cp >= 0xa0 && cp <= 0xff) return cp;
  const i = CP1252_HIGH.indexOf(cp);
  if (cp !== 0 && i >= 0) return 0x80 + i;
  return undefined;
}

/** Decode WinAnsi bytes to a JavaScript string. */
export function decodeWinAnsi(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) {
    if (b >= 0x80 && b <= 0x9f) s += String.fromCodePoint(CP1252_HIGH[b - 0x80] || 0xfffd);
    else s += String.fromCharCode(b);
  }
  return s;
}

// Letters without a canonical decomposition that still have an obvious base letter.
const FOLD: Record<string, string> = {
  Ł: "L", ł: "l", Đ: "D", đ: "d", Ħ: "H", ħ: "h", ı: "i", Ŋ: "N", ŋ: "n", Ŧ: "T", ŧ: "t", Ĳ: "IJ", ĳ: "ij", ẞ: "SS",
};

export interface Displayable {
  /** Text that the standard Helvetica font can show: WinAnsi-encodable characters only. */
  text: string;
  /** Characters of the input that could not be shown as typed (deduplicated, in order of appearance). */
  substituted: string[];
}

/**
 * The closest WinAnsi rendering of one line of `input` (used ONLY for drawn appearances; the field value /V always keeps
 * the exact text). Characters WinAnsi can encode are kept; others are folded to a base letter when one exists
 * ("Ł" -> "L", "ễ" -> "e") and otherwise shown as "?". Tabs and other control characters become spaces.
 */
export function displayable(input: string): Displayable {
  const substituted: string[] = [];
  let text = "";
  for (const ch of input.normalize("NFC")) {
    const cp = ch.codePointAt(0)!;
    if (winAnsiByte(cp) !== undefined) {
      text += ch;
      continue;
    }
    if (cp < 0x20 || cp === 0x7f || (cp >= 0x80 && cp < 0xa0)) {
      text += " ";
      continue;
    }
    if (!substituted.includes(ch)) substituted.push(ch);
    let base = FOLD[ch] ?? "";
    if (!base) {
      const stripped = ch.normalize("NFD").replace(/[̀-ͯ‍︎️]/g, "");
      if (stripped !== ch && [...stripped].every((c) => winAnsiByte(c.codePointAt(0)!) !== undefined)) base = stripped;
    }
    text += base || "?";
  }
  return { text, substituted };
}

/** A PDF literal string `( ... )` of WinAnsi text; ( ) \ escaped, bytes outside printable ASCII as octal escapes. */
export function pdfLiteral(text: string): string {
  let out = "(";
  for (const ch of text) {
    const b = winAnsiByte(ch.codePointAt(0)!);
    if (b === undefined) throw new Error(`Not WinAnsi-encodable: U+${ch.codePointAt(0)!.toString(16)}`);
    if (b === 0x28 || b === 0x29 || b === 0x5c) out += "\\" + String.fromCharCode(b);
    else if (b >= 0x20 && b <= 0x7e) out += String.fromCharCode(b);
    else out += "\\" + b.toString(8).padStart(3, "0");
  }
  return out + ")";
}
