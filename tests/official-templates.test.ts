// templates/petition/official/*: reproducible, same pages as the official blanks, same widgets (minus buttons), no scripts.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFRef } from "pdf-lib";
import { afterAll, describe, expect, it } from "vitest";
import { collectFields, fieldFlags, fieldType, inherited, isPushButton } from "../src/pdf/petition/official-fields.ts";
import type { OfficialTemplateIndex } from "../src/pdf/petition/official-templates.ts";

const root = join(import.meta.dirname, "..");
const committed = join(root, "templates/petition/official");
const blanks = join(root, "docs/assets/official-forms/kycourts-2026-11-15");
const index = JSON.parse(readFileSync(join(committed, "index.json"), "utf8")) as OfficialTemplateIndex;
const PREFIX = (i: number, n: number) => (n === 1 ? "F" : i === 0 ? "P" : "O");
const N = (s: string) => PDFName.of(s);

const tmp = mkdtempSync(join(tmpdir(), "official-templates-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

/** The raw (still encoded) bytes of each content stream of a page, in order. */
function contentBytes(doc: PDFDocument, pageIndex: number): string[] {
  const c = doc.getPage(pageIndex).node.lookup(N("Contents"));
  const items = c instanceof PDFArray ? c.asArray() : [c];
  return items.map((i) => Buffer.from((doc.context.lookup(i as PDFRef) as PDFRawStream).contents).toString("base64"));
}

describe("rules of multi-line fields", () => {
  it("are recorded only for multi-line text fields, lie inside the widget, run top to bottom, and the misdemeanor ones are found", () => {
    for (const e of Object.values(index)) {
      for (const w of e.widgets) {
        if (w.rules === undefined) continue;
        expect(w.multiline && w.type === "text", `${e.key} ${w.name}`).toBe(true);
        expect(w.rules.length).toBeGreaterThan(0);
        w.rules.forEach((y, i) => {
          expect(y).toBeGreaterThan(w.rect[1]);
          expect(y).toBeLessThan(w.rect[3]);
          if (i > 0) expect(y).toBeLessThan(w.rules![i - 1]!);
        });
      }
    }
    const byName = (k: string, n: string) => index[k]!.widgets.find((w) => w.name === n)!;
    expect(byName("misdemeanor", "P.Agencies").rules).toEqual([653, 635, 617]);
    // AOC-497.2 page 1 holds underscore text under the agencies prompt that does not show: no rules
    expect(byName("non-conviction", "P.multiple agencies").rules).toBeUndefined();
  });
});

describe("official templates", () => {
  it("has the four templates", () => {
    expect(Object.keys(index)).toEqual(["felony", "misdemeanor", "non-conviction", "in-forma-pauperis"]);
  });

  it("is rebuilt byte for byte by the script", () => {
    execFileSync(process.execPath, [join(root, "scripts/build-official-templates.ts"), "--out", tmp], { stdio: "pipe" });
    const names = readdirSync(committed).sort();
    expect(readdirSync(tmp).sort()).toEqual(names);
    for (const f of names) expect(Buffer.compare(readFileSync(join(tmp, f)), readFileSync(join(committed, f))), f).toBe(0);
  });

  for (const [key, entry] of Object.entries(index)) {
    describe(key, () => {
      const bytes = readFileSync(join(committed, entry.file));

      it("matches its index entry and the pinned blanks", async () => {
        expect(createHash("sha256").update(bytes).digest("hex")).toBe(entry.sha256);
        const doc = await PDFDocument.load(bytes, { updateMetadata: false });
        expect(doc.getPageCount()).toBe(entry.pages);
        expect(doc.getPages().map((p) => ({ width: p.getWidth(), height: p.getHeight() }))).toEqual(entry.pageSizes);
        expect(entry.sources.reduce((n, s) => n + s.pages, 0)).toBe(entry.pages);
        for (const s of entry.sources) {
          expect(createHash("sha256").update(readFileSync(join(blanks, s.file))).digest("hex")).toBe(s.sha256);
        }
      });

      it("keeps the page content streams of the blanks (raw bytes identical)", async () => {
        const doc = await PDFDocument.load(bytes, { updateMetadata: false });
        let offset = 0;
        for (const s of entry.sources) {
          const src = await PDFDocument.load(readFileSync(join(blanks, s.file)), { updateMetadata: false });
          for (let i = 0; i < s.pages; i++) {
            expect(contentBytes(doc, offset + i), `${s.form} page ${i}`).toEqual(contentBytes(src, i));
            expect(doc.getPage(offset + i).getMediaBox()).toEqual(src.getPage(i).getMediaBox());
          }
          offset += s.pages;
        }
      });

      it("has no push buttons, no JavaScript, no default values, all boxes off", async () => {
        const doc = await PDFDocument.load(bytes, { updateMetadata: false });
        expect(doc.catalog.has(N("Names"))).toBe(false);
        expect(doc.catalog.has(N("OpenAction"))).toBe(false);
        const acro = doc.catalog.lookup(N("AcroForm"), PDFDict);
        expect(acro.get(N("NeedAppearances"))?.toString()).toBe("false");
        expect(acro.has(N("CO"))).toBe(false);
        for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
          const d = obj instanceof PDFRawStream ? obj.dict : obj;
          const text = d instanceof PDFDict ? d.toString() : "";
          expect(text, ref.toString()).not.toMatch(/\/JavaScript|\/JS\b|\/AA\b/);
        }
        const { fields, widgets } = collectFields(doc);
        expect(widgets.length).toBe(entry.widgets.length);
        for (const w of widgets) {
          expect(isPushButton(w.dict)).toBe(false);
          expect(w.dict.has(N("A"))).toBe(false);
        }
        for (const f of fields) {
          const type = fieldType(f.dict);
          // Read-only fields are the court's own printed captions: they keep the blank's value (checked below).
          if (type === "text" && (fieldFlags(f.dict) & 1) !== 0) continue;
          expect(inherited(f.dict, "DV"), f.name).toBeUndefined();
          if (type === "checkbox") {
            expect(inherited(f.dict, "V")?.toString(), f.name).toBe("/Off");
            for (const w of f.widgets) expect(w.dict.get(N("AS"))?.toString(), f.name).toBe("/Off");
          } else {
            expect(inherited(f.dict, "V"), f.name).toBeUndefined();
          }
        }
        // Parents: P / O / F, valueless.
        const tops = acro.lookup(N("Fields"), PDFArray).asArray();
        expect(tops.length).toBe(entry.sources.length);
        tops.forEach((t, i) => {
          const d = doc.context.lookup(t, PDFDict);
          expect(d.has(N("V"))).toBe(false);
          expect(d.has(N("FT"))).toBe(false);
          expect(entry.widgets.some((w) => w.name.startsWith(`${PREFIX(i, tops.length)}.`))).toBe(true);
          expect(String(d.lookup(N("T")))).toBe(`(${PREFIX(i, tops.length)})`);
        });
      });

      it("has every widget of the blanks except buttons, under the prefixed name, with the same rect", () => {
        type Row = { key: string; rect: number[] };
        const expected: Row[] = [];
        let offset = 0;
        entry.sources.forEach((s, si) => {
          const inv = JSON.parse(readFileSync(join(blanks, s.form + ".fields.json"), "utf8")) as { name: string; type: string; page: number; rect: number[] }[];
          for (const w of inv) {
            if (w.type === "button") continue;
            const r = [Math.min(w.rect[0]!, w.rect[2]!), Math.min(w.rect[1]!, w.rect[3]!), Math.max(w.rect[0]!, w.rect[2]!), Math.max(w.rect[1]!, w.rect[3]!)];
            expected.push({ key: `${PREFIX(si, entry.sources.length)}.${w.name}|${w.page + offset}`, rect: r });
          }
          offset += s.pages;
        });
        const actual: Row[] = entry.widgets.map((w) => ({ key: `${w.name}|${w.page}`, rect: w.rect }));
        const order = (a: Row, b: Row) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.rect[0]! - b.rect[0]! || b.rect[1]! - a.rect[1]!);
        actual.sort(order);
        expected.sort(order);
        expect(actual.map((r) => r.key)).toEqual(expected.map((r) => r.key));
        // The inventories round coordinates to two decimals.
        actual.forEach((r, i) => r.rect.forEach((v, j) => expect(Math.abs(v - expected[i]!.rect[j]!), r.key).toBeLessThan(0.0051)));
      });

      it("keeps the captions the court put in read-only fields, with their values and appearances", async () => {
        const captions = async (b: Uint8Array) =>
          collectFields(await PDFDocument.load(b, { updateMetadata: false }))
            .fields.filter((f) => !f.widgets.some((w) => isPushButton(w.dict)) && fieldType(f.dict) === "text" && (fieldFlags(f.dict) & 1) !== 0)
            .flatMap((f) =>
              f.widgets.map((w) => {
                const ap = w.dict.lookup(N("AP"), PDFDict).lookup(N("N")) as PDFRawStream;
                return `${inherited(f.dict, "V")?.toString()} ${Buffer.from(ap.contents).toString("base64")}`;
              }),
            );
        const own: string[] = [];
        for (const s of entry.sources) own.push(...(await captions(readFileSync(join(blanks, s.file)))));
        expect((await captions(bytes)).sort()).toEqual(own.sort());
      });

      it("describes checkbox on-states and combo options", () => {
        for (const w of entry.widgets) {
          if (w.type === "checkbox") expect(w.onState, w.name).toBeTruthy();
          else expect(w.onState).toBeNull();
          if (w.type === "combo") expect(w.options!.length, w.name).toBeGreaterThan(1);
          else expect(w.options).toBeNull();
        }
      });
    });
  }
});
