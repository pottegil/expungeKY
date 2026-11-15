// Shared helpers for the official-form templates (templates/petition/official/*, see scripts/build-official-templates.ts) and
// for filling them (fill-official.ts): the AcroForm field-tree walk, inherited attributes, widget classification, and the
// background/border part of a widget appearance. pdf-lib only; no Node APIs, so it runs in Workers.
import { PDFArray, PDFDict, PDFHexString, PDFName, PDFNumber, PDFRef, PDFString } from "pdf-lib";
import type { PDFDocument, PDFObject } from "pdf-lib";
import type { OfficialWidgetType } from "./official-templates.ts";

export const N = (s: string) => PDFName.of(s);

/** Field flag bits (/Ff), as 1 << (bit - 1) of the PDF specification's numbering. */
export const FF = { readOnly: 1, multiline: 1 << 12, radio: 1 << 15, pushButton: 1 << 16, combo: 1 << 17, edit: 1 << 18 } as const;

/** A PDF text string (/T, /V, ...) as JavaScript text. */
export function textOf(o: PDFObject | undefined): string | undefined {
  return o instanceof PDFString || o instanceof PDFHexString ? o.decodeText() : undefined;
}

/** An inheritable field attribute: the entry of the dictionary itself, else of the nearest ancestor (via /Parent). */
export function inherited(dict: PDFDict, key: string): PDFObject | undefined {
  let d: PDFDict | undefined = dict;
  for (let depth = 0; d && depth < 32; depth++) {
    const v = d.get(N(key));
    if (v !== undefined) return dict.context.lookup(v);
    d = d.lookupMaybe(N("Parent"), PDFDict);
  }
  return undefined;
}

export function fieldFlags(dict: PDFDict): number {
  const v = inherited(dict, "Ff");
  return v instanceof PDFNumber ? v.asNumber() : 0;
}

export function isPushButton(dict: PDFDict): boolean {
  return inherited(dict, "FT") === N("Btn") && (fieldFlags(dict) & FF.pushButton) !== 0;
}

/** text / checkbox / combo for a field's widgets; throws for anything else (push button, list box, signature). */
export function fieldType(dict: PDFDict): OfficialWidgetType {
  const ft = inherited(dict, "FT");
  const ff = fieldFlags(dict);
  if (ft === N("Tx")) return "text";
  if (ft === N("Btn") && !(ff & FF.pushButton)) return "checkbox";
  if (ft === N("Ch") && ff & FF.combo) return "combo";
  throw new Error(`unsupported field type ${String(ft)} (Ff ${ff})`);
}

export interface FieldNode {
  /** Full name: the /T of the field and its ancestors joined with ".". */
  name: string;
  dict: PDFDict;
  ref: PDFRef;
  widgets: WidgetNode[];
}
export interface WidgetNode {
  dict: PDFDict;
  ref: PDFRef;
  field: FieldNode;
}

/**
 * Every terminal field (one that owns widgets: itself when it has no /Kids, else its kids without a /T) and every widget,
 * depth-first in /Fields and /Kids order. The order is the template index's widget order.
 */
export function collectFields(doc: PDFDocument): { fields: FieldNode[]; widgets: WidgetNode[] } {
  const acro = doc.catalog.lookupMaybe(N("AcroForm"), PDFDict);
  const top = acro?.lookupMaybe(N("Fields"), PDFArray);
  const fields: FieldNode[] = [];
  const widgets: WidgetNode[] = [];
  const visit = (ref: PDFRef, prefix: string): void => {
    const dict = doc.context.lookup(ref, PDFDict);
    const t = textOf(dict.lookup(N("T")));
    const name = t === undefined ? prefix : prefix === "" ? t : `${prefix}.${t}`;
    const kids = dict.lookupMaybe(N("Kids"), PDFArray);
    if (!kids) {
      const field: FieldNode = { name, dict, ref, widgets: [] };
      const w: WidgetNode = { dict, ref, field };
      field.widgets.push(w);
      fields.push(field);
      widgets.push(w);
      return;
    }
    const field: FieldNode = { name, dict, ref, widgets: [] };
    let own = false;
    for (const kid of kids.asArray()) {
      if (!(kid instanceof PDFRef)) throw new Error(`${name}: a /Kids entry is not a reference`);
      const kd = doc.context.lookup(kid, PDFDict);
      if (kd.has(N("T"))) {
        visit(kid, name);
      } else {
        const w: WidgetNode = { dict: kd, ref: kid, field };
        field.widgets.push(w);
        widgets.push(w);
        own = true;
      }
    }
    if (own) fields.push(field);
  };
  for (const r of top?.asArray() ?? []) {
    if (!(r instanceof PDFRef)) throw new Error("a /Fields entry is not a reference");
    visit(r, "");
  }
  return { fields, widgets };
}

/** The font resource name and size of a /DA string ("/Helv 10 Tf 0 g"), from the widget's inherited /DA or the AcroForm's. */
export function parseDA(da: string | undefined): { fontName: string; fontSize: number } {
  const m = /\/(\S+)\s+(-?[\d.]+)\s+Tf/.exec(da ?? "");
  return m ? { fontName: m[1]!, fontSize: Number(m[2]) } : { fontName: "", fontSize: 0 };
}

/** A widget's /Rect normalised to [x1, y1, x2, y2] with x1 <= x2 and y1 <= y2. */
export function widgetRect(dict: PDFDict): [number, number, number, number] {
  const a = dict.lookup(N("Rect"), PDFArray).asArray().map((n) => (n as PDFNumber).asNumber());
  return [Math.min(a[0]!, a[2]!), Math.min(a[1]!, a[3]!), Math.max(a[0]!, a[2]!), Math.max(a[1]!, a[3]!)];
}

/** The non-Off state name of a checkbox widget's /AP /N, decoded ("4 " for /4#20); null when it has none. */
export function widgetOnState(dict: PDFDict): string | null {
  const n = dict.lookupMaybe(N("AP"), PDFDict)?.lookupMaybe(N("N"), PDFDict);
  if (!n) return null;
  const states = n.keys().filter((k) => k !== N("Off")).map((k) => k.decodeText());
  if (states.length > 1) throw new Error("a checkbox widget has several on-states");
  return states[0] ?? null;
}

/** Numbers formatted for content streams: at most 2 decimals, no trailing zeros. */
export function fmt(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? "0" : String(r);
}

function colorOps(arr: PDFArray | undefined, stroke: boolean): string | null {
  const c = (arr?.asArray() ?? []).map((n) => (n as PDFNumber).asNumber());
  if (c.length === 1) return `${fmt(c[0]!)} ${stroke ? "G" : "g"}`;
  if (c.length === 3) return `${c.map(fmt).join(" ")} ${stroke ? "RG" : "rg"}`;
  if (c.length === 4) return `${c.map(fmt).join(" ")} ${stroke ? "K" : "k"}`;
  return null;
}

/** Content-stream operators for a widget's background (/MK /BG) and border (/MK /BC with /BS), at the widget's own size. */
export function decorationOps(width: number, height: number, widget: PDFDict): string {
  const mk = widget.lookupMaybe(N("MK"), PDFDict);
  if (!mk) return "";
  const bs = widget.lookupMaybe(N("BS"), PDFDict);
  const bw = bs?.lookupMaybe(N("W"), PDFNumber)?.asNumber() ?? 1;
  const style = bs?.lookupMaybe(N("S"), PDFName)?.decodeText() ?? "S";
  let out = "";
  const bg = colorOps(mk.lookupMaybe(N("BG"), PDFArray), false);
  if (bg) out += `q ${bg} 0 0 ${fmt(width)} ${fmt(height)} re f Q `;
  const bc = colorOps(mk.lookupMaybe(N("BC"), PDFArray), true);
  if (bc && bw > 0) {
    out +=
      style === "U"
        ? `q ${bc} ${fmt(bw)} w 0 ${fmt(bw / 2)} m ${fmt(width)} ${fmt(bw / 2)} l S Q `
        : `q ${bc} ${fmt(bw)} w ${fmt(bw / 2)} ${fmt(bw / 2)} ${fmt(width - bw)} ${fmt(height - bw)} re S Q `;
  }
  return out;
}

/** Border width of a widget as the appearance generator uses it (0 when it has no visible border). */
export function borderWidth(widget: PDFDict): number {
  const mk = widget.lookupMaybe(N("MK"), PDFDict);
  if (!mk?.has(N("BC")) || (mk.lookupMaybe(N("BC"), PDFArray)?.size() ?? 0) === 0) return 0;
  return widget.lookupMaybe(N("BS"), PDFDict)?.lookupMaybe(N("W"), PDFNumber)?.asNumber() ?? 1;
}
