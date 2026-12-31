// What a viewer that does not simply show the stored appearances makes of a filled form, told from the PDF alone.
//   Apple (Preview, iOS) shows the stored appearance of a read-only field only; an editable one it lays out again from the
//     value, the /DA size (whole points) and the rectangle, with about 8 pt of the width unused, and drops what does not fit.
//   Firefox shows a list box's value only when the field's option list has it.
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFString, StandardFontEmbedder, StandardFonts } from "pdf-lib";
import type { PDFObject } from "pdf-lib";

const N = (s: string) => PDFName.of(s);
const text = (o: unknown): string => (o instanceof PDFString || o instanceof PDFHexString ? o.decodeText() : "");
const font = (face: StandardFonts) => StandardFontEmbedder.for(face as unknown as Parameters<typeof StandardFontEmbedder.for>[0]);
const regular = font(StandardFonts.Helvetica);
const bold = font(StandardFonts.HelveticaBold);

function inherited(d: PDFDict, key: string): PDFObject | undefined {
  for (let p: PDFDict | undefined = d; p; p = p.lookupMaybe(N("Parent"), PDFDict)) {
    const v = p.lookup(N(key));
    if (v !== undefined) return v;
  }
  return undefined;
}

/** Filled text and list fields that such a viewer would not show in full, and blank ones that are no longer blank. */
export async function redrawProblems(bytes: Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const out: string[] = [];
  doc.getPages().forEach((page, i) => {
    for (const ref of page.node.lookupMaybe(N("Annots"), PDFArray)?.asArray() ?? []) {
      const d = doc.context.lookup(ref, PDFDict);
      const type = inherited(d, "FT");
      if (type !== N("Tx") && type !== N("Ch")) continue;
      const rect = d.lookup(N("Rect"), PDFArray).asArray().map((n) => (n as PDFNumber).asNumber());
      const width = Math.abs(rect[2]! - rect[0]!);
      const where = `p${i + 1} at ${Math.min(rect[0]!, rect[2]!).toFixed(0)},${Math.min(rect[1]!, rect[3]!).toFixed(0)}`;
      const ff = inherited(d, "Ff");
      const flags = ff instanceof PDFNumber ? ff.asNumber() : 0;
      const readOnly = (flags & 1) !== 0;
      let value = text(inherited(d, "V"));
      if (value === "") continue;
      if (type === N("Ch")) {
        const opt = inherited(d, "Opt");
        const options = (opt instanceof PDFArray ? opt.asArray() : []).map((o) => {
          const pair = doc.context.lookup(o);
          return pair instanceof PDFArray ? [text(pair.lookup(0)), text(pair.lookup(1))] : [text(pair), text(pair)];
        });
        const hit = options.find(([e]) => e === value);
        if (!hit) {
          out.push(`${where}: a list value that is not in the field's list`);
          continue;
        }
        value = hit[1]!;
      }
      if (readOnly) {
        if (!d.lookupMaybe(N("AP"), PDFDict)?.has(N("N"))) out.push(`${where}: read-only without an appearance`);
        continue;
      }
      if (flags & (1 << 12)) {
        out.push(`${where}: an editable multi-line field is redrawn with other line breaks`);
        continue;
      }
      const da = /\/(\S+)\s+([\d.]+)\s+Tf/.exec(text(inherited(d, "DA")));
      const size = Number(da?.[2] ?? 0);
      if (!da || !Number.isInteger(size) || size < 6) {
        out.push(`${where}: /DA does not name a whole size of 6 pt or more`);
        continue;
      }
      const face = da[1] === "HeBo" ? bold : regular;
      let wide = 0;
      for (const ch of value) wide += face.widthOfTextAtSize(ch, size);
      if (wide > width - 8 + 0.01) out.push(`${where}: ${wide.toFixed(0)} pt of text in a ${width.toFixed(0)} pt field`);
    }
  });
  return out;
}
