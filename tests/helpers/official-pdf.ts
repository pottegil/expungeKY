// Helpers for tests of the official-form documents: field values by full name, and the page content streams.
import { PDFArray, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import type { PDFRef } from "pdf-lib";
import { collectFields, inherited, textOf } from "../../src/pdf/petition/official-fields.ts";

const N = (s: string) => PDFName.of(s);

/** Full field name -> /V as text (state name for buttons), for the fields that have a value. */
export async function officialValues(bytes: Uint8Array): Promise<Map<string, string>> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const out = new Map<string, string>();
  for (const f of collectFields(doc).fields) {
    const v = inherited(f.dict, "V");
    if (v === undefined) continue;
    out.set(f.name, textOf(v) ?? v.toString().replace(/^\//, ""));
  }
  return out;
}

/** The content streams of page `i`, as base64 strings, in order. */
export function contentStreams(doc: PDFDocument, i: number): string[] {
  const c = doc.getPage(i).node.lookup(N("Contents"));
  return (c instanceof PDFArray ? c.asArray() : [c]).map((r) => Buffer.from((doc.context.lookup(r as PDFRef) as PDFRawStream).contents).toString("base64"));
}
