// Shared by tests/petition-addenda-layout-*.test.ts: fill an addendum template, render it three ways and read the drawn words'
// boxes with `pdftotext -bbox` (poppler). The three renderings of one fill: the final as poppler regenerates it from /V
// (NeedAppearances; first baseline 14.9 pt below the widget top), the final drawn from the stored appearance streams (10.17 pt
// below the top) and, where the template has one, the flattened preview.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { expect } from "vitest";
import { fillPetitionDocument, flattenPreview } from "../../src/pdf/petition/fill.ts";
import type { FieldValues } from "../../src/pdf/petition/fill.ts";
import type { PetitionTemplateIndex } from "../../src/pdf/petition/templates.ts";
import { pdftotext } from "./pdf.ts";

const root = resolve(import.meta.dirname, "../..");
const templatesDir = join(root, "templates/petition");
export const index = JSON.parse(readFileSync(join(templatesDir, "index.json"), "utf8")) as PetitionTemplateIndex;
export const templateBytes = (key: string) => new Uint8Array(readFileSync(join(templatesDir, index[key]!.file)));

export interface Box { x1: number; y1: number; x2: number; y2: number }
export interface Word extends Box { text: string }

/** Words of `pdftotext -bbox` with y in PDF space (origin bottom left). */
export function wordsOf(bytes: Uint8Array): Word[] {
  const html = pdftotext(bytes, ["-bbox"]);
  const height = Number(/<page width="[\d.]+" height="([\d.]+)"/.exec(html)![1]);
  return [...html.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)<\/word>/g)].map((m) => ({
    x1: Number(m[1]),
    y1: height - Number(m[4]),
    x2: Number(m[3]),
    y2: height - Number(m[2]),
    text: m[5]!.replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"),
  }));
}
export const hits = (a: Box, b: Box) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
/** The box shrunk by 0.2 pt on every side (touching is not overlapping). */
export const inner = (w: Box): Box => ({ x1: w.x1 + 0.2, x2: w.x2 - 0.2, y1: w.y1 + 0.2, y2: w.y2 - 0.2 });

export const PERSON = {
  Full_Name: "Jordan A. Sample",
  Street_Address: "123 Example Street Apt 4",
  City__State__Zip_Code: "Louisville, KY 40202",
  Phone_Number: "(502) 555-0142",
  DOB: "01/15/1985",
  SSN: "123-45-6789",
};
export const AGENCIES = "Louisville Metro Police Department; Kentucky State Police Post 5; Jefferson County Sheriff's Office; Jefferson County Attorney; Commonwealth Attorney 30th Judicial Circuit; Jefferson Circuit Clerk office records ".slice(0, 260);
export const CHARGES = ["Theft by unlawful taking", "Criminal trespass", "DUI first offense", "Possession of marijuana", "Disorderly conduct", "Public intoxication"];

export type Mode = "final" | "stored appearance" | "flattened";
const renderings = new Map<string, Uint8Array>();
export async function render(key: string, mode: Mode, values: FieldValues): Promise<{ words: Word[]; blank: Word[] }> {
  const entry = index[key]!;
  const id = `${key}/${mode}`;
  if (!renderings.has(id)) {
    let bytes: Uint8Array;
    if (mode === "flattened") bytes = await flattenPreview(templateBytes(key), entry, values);
    else {
      bytes = await fillPetitionDocument(templateBytes(key), entry, values);
      if (mode === "stored appearance") {
        const doc = await PDFDocument.load(bytes);
        doc.catalog.lookup(PDFName.of("AcroForm"), PDFDict).delete(PDFName.of("NeedAppearances"));
        bytes = await doc.save();
      }
    }
    renderings.set(id, bytes);
  }
  return { words: wordsOf(renderings.get(id)!), blank: wordsOf(templateBytes(key)) };
}
export const modesOf = (key: string): Mode[] => (index[key]!.previews.length ? ["final", "stored appearance", "flattened"] : ["final", "stored appearance"]);
export const cases = (keys: string[]) => keys.flatMap((k) => modesOf(k).map((m) => [k, m] as const));

/** The drawn answer word `text`: words that are not the template's own printed words; the top-most one when it occurs more than once. */
export function answer(words: Word[], blank: Word[], text: string): Word {
  const printed = (w: Word) => blank.some((b) => b.text === w.text && Math.abs(b.x1 - w.x1) < 0.5 && Math.abs(b.y1 - w.y1) < 0.5);
  const found = words.filter((w) => w.text === text && !printed(w)).sort((p, q) => q.y1 - p.y1);
  expect(found.length, `answer word ${text}`).toBeGreaterThan(0);
  return found[0]!;
}

// Rule positions (top edge, bottom edge, x range) were measured from the blank templates rendered at 288 dpi (dark horizontal
// runs); label extents from `pdftotext -bbox` of the blank templates.
export interface Rule { x1: number; x2: number; top: number; bottom: number }
export const rule = (x1: number, x2: number, top: number): Rule => ({ x1, x2, top, bottom: top - 0.75 });

/**
 * Answer text must lie above `r` (word box bottom at or above its top edge) and below `above` (box top at or below its bottom
 * edge). pdftotext boxes include the font's descent (2.5 pt at 12 pt): an answer of digits and slashes (`digitsOnly`) has no
 * ink below its baseline, so that much may dip under the rule.
 */
export function expectBetween(w: Word, r: Rule, above: Rule | null, label: string, digitsOnly = false): void {
  expect(w.x2 > r.x1 && w.x1 < r.x2, `${label} is over its rule`).toBe(true);
  expect(w.y1 + (digitsOnly ? 2.49 : 0), `${label}: box bottom ${w.y1.toFixed(2)} against rule top ${r.top}`).toBeGreaterThanOrEqual(r.top - 0.01);
  if (above) expect(w.y2, `${label}: box top ${w.y2.toFixed(2)} against the rule above (bottom ${above.bottom})`).toBeLessThanOrEqual(above.bottom + 0.01);
}
