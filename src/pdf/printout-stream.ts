// Shared helpers for reading and rewriting the small Form XObject (/Xi0) that holds the only two
// variable strings (date and user label) of an eligibility "list of answers" printout.
// Pure: pdf-lib only, no fs. Works in the browser, in Workers and in Node.
import { PDFDict, PDFName, PDFRawStream, PDFRef, decodePDFRawStream } from "pdf-lib";
import type { PDFDocument } from "pdf-lib";

export const XOBJECT_NAME = "Xi0";

/** One text-showing operation inside the XObject stream: `BT x y Td /Font size Tf <operand> TJ|Tj ET`. */
export interface ShowOp {
  /** Offset of the operand (the `[...]` array or string) in the decoded stream text. */
  start: number;
  end: number;
  x: number;
  y: number;
  font: string;
  fontSize: number;
  operand: string;
  /** Decoded text (hex and literal strings concatenated; kerning numbers ignored). */
  text: string;
}

const SHOW_OP =
  /BT\s+(-?[\d.]+)\s+(-?[\d.]+)\s+Td\s*\/(\S+)\s+([\d.]+)\s+Tf\s*(\[[^\]]*\]|<[0-9a-fA-F\s]*>|\((?:\\.|[^\\)])*\))\s*(?:TJ|Tj)\s*ET/g;

function decodeOperand(operand: string): string {
  let text = "";
  const piece = /<([0-9a-fA-F\s]*)>|\(((?:\\.|[^\\)])*)\)/g;
  for (const m of operand.matchAll(piece)) {
    if (m[1] !== undefined) {
      const hex = m[1].replace(/\s+/g, "");
      for (let i = 0; i < hex.length; i += 2) text += String.fromCharCode(parseInt(hex.slice(i, i + 2).padEnd(2, "0"), 16));
    } else {
      text += m[2]!.replace(/\\(.)/g, "$1");
    }
  }
  return text;
}

export function parseShowOps(stream: string): ShowOp[] {
  const ops: ShowOp[] = [];
  for (const m of stream.matchAll(SHOW_OP)) {
    const operand = m[5]!;
    const start = m.index + m[0].indexOf(operand, m[0].indexOf("Tf"));
    ops.push({
      start,
      end: start + operand.length,
      x: Number(m[1]),
      y: Number(m[2]),
      font: m[3]!,
      fontSize: Number(m[4]),
      operand,
      text: decodeOperand(operand),
    });
  }
  return ops;
}

export interface XObjectHandle {
  ref: PDFRef;
  stream: PDFRawStream;
  text: string;
}

/** Locate page 1's /Xi0 and return its decoded (latin1) content stream text. */
export function readXObject(doc: PDFDocument): XObjectHandle {
  const resources = doc.getPage(0).node.Resources();
  const xobjects = resources?.lookupMaybe(PDFName.of("XObject"), PDFDict);
  const ref = xobjects?.get(PDFName.of(XOBJECT_NAME));
  if (!(ref instanceof PDFRef)) throw new Error(`printout template has no /${XOBJECT_NAME} XObject on page 1`);
  const stream = doc.context.lookup(ref);
  if (!(stream instanceof PDFRawStream)) throw new Error(`/${XOBJECT_NAME} is not a raw stream`);
  const bytes = decodePDFRawStream(stream).decode();
  let text = "";
  for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]!);
  return { ref, stream, text };
}

/** Replace the XObject's content with `text` (latin1), stored uncompressed; other dict entries are kept. */
export function writeXObject(doc: PDFDocument, handle: XObjectHandle, text: string): void {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 0xff;
  const dict = PDFDict.withContext(doc.context);
  for (const [key, value] of handle.stream.dict.entries()) {
    if (key.asString() === "/Filter" || key.asString() === "/DecodeParms" || key.asString() === "/Length") continue;
    dict.set(key, value);
  }
  doc.context.assign(handle.ref, PDFRawStream.of(dict, bytes));
}
