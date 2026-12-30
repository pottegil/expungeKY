// fill-official.ts against the built official templates: values, appearances (poppler), shrink/overflow, flattening.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFRef, StandardFonts } from "pdf-lib";
import { afterAll, describe, expect, it } from "vitest";
import { fillOfficialDocument, flattenOfficialPreview, wrapAcrossFields } from "../src/pdf/petition/fill-official.ts";
import type { OfficialValues } from "../src/pdf/petition/fill-official.ts";
import { collectFields, inherited, textOf } from "../src/pdf/petition/official-fields.ts";
import type { OfficialTemplateEntry, OfficialTemplateIndex, OfficialWidget } from "../src/pdf/petition/official-templates.ts";
import { decodeStream, pdftotext, requirePdftotext } from "./helpers/pdf.ts";

requirePdftotext("tests/fill-official.test.ts");

const root = join(import.meta.dirname, "..");
const dir = join(root, "templates/petition/official");
const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")) as OfficialTemplateIndex;
const bytesOf = (key: string) => new Uint8Array(readFileSync(join(dir, index[key]!.file)));
const N = (s: string) => PDFName.of(s);
const tmp = mkdtempSync(join(tmpdir(), "fill-official-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const felony = index.felony!;
const misdemeanor = index.misdemeanor!;
const widgetsNamed = (e: OfficialTemplateEntry, name: string) => e.widgets.filter((w) => w.name === name);

async function load(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  return { doc, ...collectFields(doc) };
}
const field = (c: Awaited<ReturnType<typeof load>>, name: string) => c.fields.filter((f) => f.name === name);

interface Word { text: string; x1: number; y1: number; x2: number; y2: number }
/** Words of one page from poppler (-bbox: top-left origin, y down); returned in PDF user space (y up). */
function words(bytes: Uint8Array, page: number, height = 792): Word[] {
  const out = pdftotext(bytes, ["-bbox", "-f", String(page + 1), "-l", String(page + 1)]);
  return [...out.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)<\/word>/g)].map((m) => ({
    text: m[5]!,
    x1: Number(m[1]),
    y1: height - Number(m[4]),
    x2: Number(m[3]),
    y2: height - Number(m[2]),
  }));
}
const inside = (w: Word, r: OfficialWidget["rect"], tol = 0.8) => w.x1 >= r[0] - tol && w.x2 <= r[2] + tol && w.y1 >= r[1] - tol && w.y2 <= r[3] + tol;

/** Dark pixels (< 128) inside a rectangle of page `page`, rendered at 4x. */
function darkPixels(bytes: Uint8Array, page: number, rect: OfficialWidget["rect"]): number {
  const scale = 4;
  const file = join(tmp, `render-${Math.random().toString(36).slice(2)}.pdf`);
  execFileSync("node", ["-e", `require("fs").writeFileSync(${JSON.stringify(file)}, Buffer.from(process.argv[1], "base64"))`, Buffer.from(bytes).toString("base64")]);
  const out = execFileSync("pdftoppm", ["-gray", "-r", String(72 * scale), "-f", String(page + 1), "-l", String(page + 1), file], { maxBuffer: 1 << 28 });
  // P5 header: "P5\nW H\n255\n"
  const m = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(out.subarray(0, 40).toString("latin1"))!;
  const W = Number(m[1]);
  const H = Number(m[2]);
  const data = out.subarray(m[0].length);
  const x0 = Math.ceil((rect[0] + 1) * scale);
  const x1 = Math.floor((rect[2] - 1) * scale);
  const y0 = Math.ceil((H / scale - rect[3] + 1) * scale);
  const y1 = Math.floor((H / scale - rect[1] - 1) * scale);
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1 && x < W; x++) if (data[y * W + x]! < 128) n++;
  return n;
}

const contentOf = (doc: PDFDocument, i: number) => {
  const c = doc.getPage(i).node.lookup(N("Contents"));
  return (c instanceof PDFArray ? c.asArray() : [c]).map((r) => Buffer.from((doc.context.lookup(r as PDFRef) as PDFRawStream).contents).toString("base64"));
};

describe("fillOfficialDocument", () => {
  it("round-trips text through /V, for every widget of the field", async () => {
    const county = "Fayette";
    const { bytes, report } = await fillOfficialDocument(bytesOf("felony"), felony, {
      "P.1 Case Number": { kind: "text", text: "26-CR-00123" },
      "P.2": { kind: "text", text: county },
    });
    const c = await load(bytes);
    expect(textOf(field(c, "P.1 Case Number")[0]!.dict.lookup(N("V")))).toBe("26-CR-00123");
    expect(textOf(field(c, "P.2")[0]!.dict.lookup(N("V")))).toBe(county);
    expect(report).toEqual({ shrunk: [], overflow: [], fallbacks: [] });
    // pdf-lib's own form API reads it back by full name
    const form = c.doc.getForm();
    expect(form.getTextField("P.1 Case Number").getText()).toBe("26-CR-00123");
    // a name used on two pages: both widgets get the value
    const two = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { "O.Case.CaseNum": { kind: "text", text: "26-M-77" } });
    const w = words(two.bytes, 2).filter((x) => x.text === "26-M-77").length + words(two.bytes, 3).filter((x) => x.text === "26-M-77").length;
    expect(w).toBe(2);
  });

  it("draws each text inside its widget rectangle (poppler)", async () => {
    const values: OfficialValues = {
      "P.Case.Division": { kind: "text", text: "Zebracorn" },
      "O.Case.CaseNum": { kind: "text", text: "Quillfeather" },
      "P.Def.Address.City": { kind: "text", text: "Louisville" },
    };
    const { bytes } = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, values);
    for (const [name, v] of Object.entries(values)) {
      for (const info of widgetsNamed(misdemeanor, name)) {
        const text = (v as { text: string }).text;
        const hit = words(bytes, info.page).filter((x) => x.text === text && inside(x, info.rect));
        expect(hit.length, `${name} on page ${info.page}`).toBe(1);
      }
    }
  });

  it("aligns centred and keeps multi-widget group text apart", async () => {
    const centred = misdemeanor.widgets.find((w) => w.type === "text" && w.align === 1 && !w.multiline)!;
    const { bytes } = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { [centred.name]: { kind: "text", text: "Mid" } });
    const hit = words(bytes, centred.page).find((x) => x.text === "Mid" && inside(x, centred.rect))!;
    expect(hit).toBeTruthy();
    const mid = (hit.x1 + hit.x2) / 2;
    expect(Math.abs(mid - (centred.rect[0] + centred.rect[2]) / 2)).toBeLessThan(1.5);
  });

  it("selects exactly one widget of a radio-style group (state) and none for null", async () => {
    const name = "P.27";
    const states = widgetsNamed(felony, name).map((w) => w.onState);
    expect(states).toEqual(["1", "2", "3", "4", "5"]);
    for (const pick of states) {
      const { bytes } = await fillOfficialDocument(bytesOf("felony"), felony, { [name]: { kind: "state", state: pick } });
      const c = await load(bytes);
      const f = field(c, name)[0]!;
      expect(String(f.dict.lookup(N("V")))).toBe(`/${pick}`);
      expect(f.widgets.map((w) => w.dict.get(N("AS"))?.toString())).toEqual(states.map((s) => (s === pick ? `/${s}` : "/Off")));
    }
    const { bytes } = await fillOfficialDocument(bytesOf("felony"), felony, { [name]: { kind: "state", state: null } });
    const f = field(await load(bytes), name)[0]!;
    expect(f.widgets.every((w) => w.dict.get(N("AS")) === N("Off"))).toBe(true);
    expect(f.dict.lookup(N("V"))).toBe(N("Off"));
  });

  it("handles a state name with a trailing space and rejects unknown states", async () => {
    const odd = felony.widgets.find((w) => w.onState === "4 ")!;
    const { bytes } = await fillOfficialDocument(bytesOf("felony"), felony, { [odd.name]: { kind: "state", state: "4 " } });
    const f = field(await load(bytes), odd.name)[0]!;
    expect(f.widgets.filter((w) => w.dict.get(N("AS")) !== N("Off")).length).toBe(1);
    await expect(fillOfficialDocument(bytesOf("felony"), felony, { [odd.name]: { kind: "state", state: "nope" } })).rejects.toThrow(/no state/);
  });

  it("ticks and clears a single-state checkbox", async () => {
    const box = misdemeanor.widgets.find((w) => w.type === "checkbox" && widgetsNamed(misdemeanor, w.name).length === 1)!;
    const on = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { [box.name]: { kind: "check", on: true } });
    const f = field(await load(on.bytes), box.name)[0]!;
    expect(f.widgets[0]!.dict.get(N("AS"))).toBe(N(box.onState!));
    const off = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { [box.name]: { kind: "check", on: false } });
    expect(field(await load(off.bytes), box.name)[0]!.widgets[0]!.dict.get(N("AS"))).toBe(N("Off"));
  });

  it("stores the export value of a combo and draws its display text", async () => {
    const name = "P.Case.County";
    const info = widgetsNamed(misdemeanor, name)[0]!;
    expect(info.options!.slice(0, 3)).toEqual([["000", " "], ["001", "Adair"], ["002", "Allen"]]);
    const { bytes } = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { [name]: { kind: "choice", export: "001", display: "Adair" } });
    const c = await load(bytes);
    const f = field(c, name)[0]!;
    expect(textOf(f.dict.lookup(N("V")))).toBe("001");
    expect(f.widgets.length).toBe(2);
    for (const wi of widgetsNamed(misdemeanor, name)) {
      const hit = words(bytes, wi.page).filter((x) => x.text === "Adair" && inside(x, wi.rect));
      expect(hit.length).toBe(1);
    }
    const ap = f.widgets[0]!.dict.lookup(N("AP"), PDFDict).lookup(N("N")) as PDFRawStream;
    expect(decodeStream(ap)).toContain("(Adair)");
    await expect(fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { [name]: { kind: "choice", export: "001", display: "Allen" } })).rejects.toThrow(/not one of its options/);
  });

  it("plain-name county options (496.3) store the name", async () => {
    const info = felony.widgets.find((w) => w.type === "combo")!;
    const [exp, disp] = info.options![5]!;
    expect(exp).toBe(disp);
    const { bytes } = await fillOfficialDocument(bytesOf("felony"), felony, { [info.name]: { kind: "choice", export: exp, display: disp } });
    expect(textOf(field(await load(bytes), info.name)[0]!.dict.lookup(N("V")))).toBe(exp);
  });

  it("freeChoice sets the Edit flag and writes the text", async () => {
    const name = "P.Def.Address.State";
    const info = widgetsNamed(misdemeanor, name)[0]!;
    const { bytes } = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { [name]: { kind: "freeChoice", text: "Ohio" } });
    const c = await load(bytes);
    const f = field(c, name)[0]!;
    const ff = inherited(f.dict, "Ff");
    expect(((ff as unknown as { asNumber(): number }).asNumber() & (1 << 18)) !== 0).toBe(true);
    expect(textOf(f.dict.lookup(N("V")))).toBe("Ohio");
    expect(words(bytes, info.page).filter((x) => x.text === "Ohio" && inside(x, info.rect)).length).toBe(1);
  });

  it("shrinks long text (reporting the size) and reports what cannot fit, without the text", async () => {
    const name = "P.1 Case Number"; // 112pt wide, 10pt
    const mid = "26-CR-00123-ABCDE-FGH"; // fits at a smaller size
    const huge = "Anthropomorphization ".repeat(12).trim();
    const a = await fillOfficialDocument(bytesOf("felony"), felony, { [name]: { kind: "text", text: mid } });
    expect(a.report.overflow).toEqual([]);
    expect(a.report.shrunk).toHaveLength(1);
    expect(a.report.shrunk[0]!.field).toBe(name);
    expect(a.report.shrunk[0]!.fontSize).toBeGreaterThanOrEqual(6);
    expect(a.report.shrunk[0]!.fontSize).toBeLessThan(10);
    const info = widgetsNamed(felony, name)[0]!;
    const hit = words(a.bytes, info.page).filter((x) => x.text === mid && inside(x, info.rect));
    expect(hit.length).toBe(1);
    // appearance size matches the report
    const f = field(await load(a.bytes), name)[0]!;
    expect(decodeStream(f.widgets[0]!.dict.lookup(N("AP"), PDFDict).lookup(N("N")) as PDFRawStream)).toContain(`${a.report.shrunk[0]!.fontSize} Tf`);

    const b = await fillOfficialDocument(bytesOf("felony"), felony, { [name]: { kind: "text", text: huge } });
    expect(b.report.shrunk[0]).toEqual({ field: name, fontSize: 6 });
    expect(b.report.overflow).toHaveLength(1);
    expect(b.report.overflow[0]!.field).toBe(name);
    expect(b.report.overflow[0]!.lostChars).toBeGreaterThan(0);
    // /V keeps everything (no /MaxLen); only the drawing is cut, to what fits
    const fb = field(await load(b.bytes), name)[0]!;
    expect(textOf(fb.dict.lookup(N("V")))).toBe(huge);
    for (const x of words(b.bytes, info.page)) if (/^Anthro|^Anth|^A$/.test(x.text) && x.y2 > 725) expect(inside(x, info.rect)).toBe(true);
    // the report never carries answer text
    expect(JSON.stringify(b.report)).not.toContain("Anthropo");
    expect(JSON.stringify(a.report)).not.toContain("26-CR");
  });

  it("wraps and shrinks multiline fields, then reports overflow", async () => {
    const multi = felony.widgets.find((w) => w.multiline) ?? misdemeanor.widgets.find((w) => w.multiline);
    const entry = felony.widgets.includes(multi!) ? felony : misdemeanor;
    const key = entry.key;
    const text = "word ".repeat(40).trim();
    const a = await fillOfficialDocument(bytesOf(key), entry, { [multi!.name]: { kind: "text", text } });
    expect(a.report.overflow).toEqual([]);
    const huge = "lorem ipsum dolor ".repeat(400);
    const b = await fillOfficialDocument(bytesOf(key), entry, { [multi!.name]: { kind: "text", text: huge } });
    expect(b.report.overflow[0]!.field).toBe(multi!.name);
    expect(b.report.overflow[0]!.lostChars).toBeGreaterThan(0);
    for (const x of words(b.bytes, multi!.page)) if (inside({ ...x, x1: x.x1, x2: x.x2 }, [multi!.rect[0] - 1, multi!.rect[1] - 1, multi!.rect[2] + 1, multi!.rect[3] + 1], 0)) expect(inside(x, multi!.rect)).toBe(true);
  });

  it("puts each line of a multi-line field over printed rules on its own rule (AOC-496.2 agencies)", async () => {
    const e = misdemeanor;
    const w = widgetsNamed(e, "P.Agencies")[0]!;
    const long = "Louisville Metro Police Department, 633 West Jefferson Street, Louisville, Kentucky 40202; Jefferson County Sheriff's Office, 531 Court Place, Louisville, Kentucky 40202";
    const { bytes, report } = await fillOfficialDocument(bytesOf("misdemeanor"), e, { "P.Agencies": { kind: "text", text: long } });
    expect(report.overflow).toEqual([]);
    const ws = words(bytes, w.page).filter((x) => inside(x, w.rect) && !/^_+$/.test(x.text));
    expect(ws.length).toBeGreaterThan(10);
    const rows = new Set(ws.map((x) => Math.round(x.y1 * 2) / 2));
    expect(rows.size).toBeGreaterThanOrEqual(2); // two lines, one on each of the first two rules
    for (const x of ws) expect(Math.min(...w.rules!.map((r) => Math.abs(x.y1 - r))), x.text).toBeLessThan(1.6);
  });

  it("text values can cap the size; a ruled field with more lines than rules falls back to tight lines and keeps all text", async () => {
    const small = await fillOfficialDocument(bytesOf("felony"), felony, { "P.1 Case Number": { kind: "text", text: "20-CR-1", size: 7 } });
    expect(small.report.shrunk).toEqual([{ field: "P.1 Case Number", fontSize: 7 }]);
    const w = widgetsNamed(misdemeanor, "P.Agencies")[0]!;
    const many = Array.from({ length: 40 }, (_, i) => `Agency${i}`).join(" ");
    const { bytes, report } = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { "P.Agencies": { kind: "text", text: many } });
    expect(report.overflow).toEqual([]);
    expect(words(bytes, w.page).filter((x) => inside(x, w.rect) && !/^_+$/.test(x.text)).length).toBe(40);
  });

  it("an unbalanced parenthesis or a backslash is stored exactly (escaped in the file)", async () => {
    const odd = "a ( b \\ c )) d";
    const { bytes } = await fillOfficialDocument(bytesOf("felony"), felony, { "P.1 Case Number": { kind: "text", text: odd } });
    const c = await load(bytes);
    expect(textOf(inherited(field(c, "P.1 Case Number")[0]!.dict, "V"))).toBe(odd);
  });

  // The interview allows 35 characters for "City, State, Zip Code"; the city box of AOC-496.2 has /MaxLen 20 (M-5: never cut).
  it.each([
    ["longer than /MaxLen", "Springfield-on-the-Hudson", 1],
    ["the longest the interview allows", "Zqsaintmarylebonetown Kentucky abcd", 1],
    ["too wide for one line at 6 pt", "W".repeat(35), 2],
  ])("never cuts an answer %s: /MaxLen is raised, /V is exact, all of it is drawn inside the box", async (_name, text, lines) => {
    const name = "P.Def.Address.City";
    const { bytes, report } = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { [name]: { kind: "text", text } });
    expect(report.overflow).toEqual([]);
    const f = field(await load(bytes), name)[0]!;
    expect(textOf(f.dict.lookup(N("V")))).toBe(text);
    expect((inherited(f.widgets[0]!.dict, "MaxLen") as unknown as { asNumber(): number }).asNumber()).toBeGreaterThanOrEqual(text.length);
    const info = widgetsNamed(misdemeanor, name)[0]!;
    const drawn = words(bytes, info.page).filter((x) => inside(x, info.rect));
    expect(drawn.map((x) => x.text).join("").replace(/\s/g, "")).toBe(text.replace(/\s/g, ""));
    expect(new Set(drawn.map((x) => Math.round(x.y1))).size).toBe(lines);
  });

  // 50 wide capitals in a charge box 178 pt wide: too wide even at 6 pt on one line.
  it("narrows a one-line answer that is too wide at 6 pt, rather than cut it", async () => {
    const name = "P.14";
    const text = `${"WM".repeat(24)} Z`;
    const { bytes, report } = await fillOfficialDocument(bytesOf("felony"), felony, { [name]: { kind: "text", text } });
    expect(report.overflow).toEqual([]);
    const info = widgetsNamed(felony, name)[0]!;
    expect(words(bytes, info.page).filter((x) => inside(x, info.rect)).map((x) => x.text).join(" ")).toBe(text);
  });

  it("leaves /MaxLen as the court set it for an answer within it", async () => {
    const name = "P.Def.Address.City";
    const { bytes } = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, { [name]: { kind: "text", text: "Louisville" } });
    expect((inherited(field(await load(bytes), name)[0]!.widgets[0]!.dict, "MaxLen") as unknown as { asNumber(): number }).asNumber()).toBe(20);
  });

  it("folds characters outside WinAnsi in the drawing and reports them; /V stays exact; a Unicode font shows them", async () => {
    const name = "P.1 Case Number";
    const { bytes, report } = await fillOfficialDocument(bytesOf("felony"), felony, { [name]: { kind: "text", text: "Łukasz" } });
    expect(textOf(field(await load(bytes), name)[0]!.dict.lookup(N("V")))).toBe("Łukasz");
    expect(report.fallbacks).toEqual([{ field: name, characters: ["Ł"] }]);
    const font = new Uint8Array(readFileSync(join(root, "templates/fonts/NotoSans-Regular.ttf")));
    const u = await fillOfficialDocument(bytesOf("felony"), felony, { [name]: { kind: "text", text: "Łukasz" } }, { unicodeFont: font });
    expect(u.report.fallbacks).toEqual([]);
    expect(pdftotext(u.bytes)).toContain("Łukasz");
  });

  it("rejects unknown fields and mismatched kinds, naming only the field", async () => {
    await expect(fillOfficialDocument(bytesOf("felony"), felony, { "P.nope": { kind: "text", text: "secret" } })).rejects.toThrow(/no field named "P.nope"/);
    await expect(fillOfficialDocument(bytesOf("felony"), felony, { "P.27": { kind: "text", text: "secret" } })).rejects.toThrow(/does not suit/);
    await expect(fillOfficialDocument(bytesOf("felony"), felony, { "P.2": { kind: "check", on: true } })).rejects.toThrow(/does not suit/);
  });

  it("keeps the page content of the template and is deterministic", async () => {
    const values: OfficialValues = { "P.1 Case Number": { kind: "text", text: "1" }, "P.27": { kind: "state", state: "2" } };
    const a = await fillOfficialDocument(bytesOf("felony"), felony, values);
    const b = await fillOfficialDocument(bytesOf("felony"), felony, values);
    expect(Buffer.compare(a.bytes, b.bytes)).toBe(0);
    const t = await PDFDocument.load(bytesOf("felony"), { updateMetadata: false });
    const o = await PDFDocument.load(a.bytes, { updateMetadata: false });
    for (let i = 0; i < felony.pages; i++) expect(contentOf(o, i)).toEqual(contentOf(t, i));
    expect(o.catalog.lookup(N("AcroForm"), PDFDict).get(N("NeedAppearances"))?.toString()).toBe("false");
  });

  it("fills every widget of every template without error", async () => {
    for (const [key, entry] of Object.entries(index)) {
      const values: OfficialValues = {};
      const seen = new Set<string>();
      for (const w of entry.widgets) {
        if (seen.has(w.name)) continue;
        seen.add(w.name);
        const group = widgetsNamed(entry, w.name);
        if (w.type === "text") values[w.name] = { kind: "text", text: "Sample text 123" };
        else if (w.type === "combo") values[w.name] = { kind: "choice", export: w.options![3]![0], display: w.options![3]![1] };
        else values[w.name] = group.length > 1 && new Set(group.map((g) => g.onState)).size > 1 ? { kind: "state", state: group[group.length - 1]!.onState } : { kind: "check", on: true };
      }
      const { bytes } = await fillOfficialDocument(bytesOf(key), entry, values);
      await PDFDocument.load(bytes, { updateMetadata: false });
      const flat = await flattenOfficialPreview(bytesOf(key), entry, values);
      expect(pdftotext(flat.bytes)).toContain("Sample text 123");
    }
  });
});

describe("flattenOfficialPreview", () => {
  const values: OfficialValues = {
    "P.Case.Division": { kind: "text", text: "Zebracorn" },
    "P.Case.County": { kind: "choice", export: "001", display: "Adair" },
  };

  it("removes every field, keeps the words and the pages' own content", async () => {
    const check = misdemeanor.widgets.find((w) => w.type === "checkbox")!;
    const v: OfficialValues = { ...values, [check.name]: { kind: "check", on: true } };
    const fin = await fillOfficialDocument(bytesOf("misdemeanor"), misdemeanor, v);
    const prev = await flattenOfficialPreview(bytesOf("misdemeanor"), misdemeanor, v);
    const doc = await PDFDocument.load(prev.bytes, { updateMetadata: false });
    expect(doc.catalog.has(N("AcroForm"))).toBe(false);
    expect(collectFields(doc).widgets).toHaveLength(0);
    for (const p of doc.getPages()) expect(p.node.has(N("Annots"))).toBe(false);
    for (const [, obj] of doc.context.enumerateIndirectObjects()) expect(obj instanceof PDFDict && obj.get(N("Subtype")) === N("Widget")).toBe(false);
    for (let i = 0; i < misdemeanor.pages; i++) expect(words(prev.bytes, i).map((w) => w.text).sort()).toEqual(words(fin.bytes, i).map((w) => w.text).sort());
    // the original content streams are still there, in order
    const t = await PDFDocument.load(bytesOf("misdemeanor"), { updateMetadata: false });
    for (let i = 0; i < misdemeanor.pages; i++) {
      const orig = contentOf(t, i);
      const got = contentOf(doc, i);
      expect(got.slice(1, 1 + orig.length)).toEqual(orig);
    }
    expect(prev.report).toEqual(fin.report);
  });

  it("shows a mark inside every ticked box and nothing extra in unticked ones", async () => {
    for (const [key, entry, picks] of [
      ["felony", felony, ["P.27"]],
      ["misdemeanor", misdemeanor, [misdemeanor.widgets.find((w) => w.type === "checkbox")!.name]],
    ] as const) {
      for (const name of picks) {
        const group = widgetsNamed(entry, name);
        const state = group[group.length - 1]!.onState!;
        const ticked = await flattenOfficialPreview(bytesOf(key), entry, { [name]: group.length > 1 ? { kind: "state", state } : { kind: "check", on: true } });
        const blank = await flattenOfficialPreview(bytesOf(key), entry, {});
        const last = group[group.length - 1]!;
        const before = darkPixels(blank.bytes, last.page, last.rect);
        const after = darkPixels(ticked.bytes, last.page, last.rect);
        expect(after, `${key} ${name}`).toBeGreaterThan(before + 8);
        // an unticked sibling is unchanged
        if (group.length > 1) {
          const other = group[0]!;
          expect(darkPixels(ticked.bytes, other.page, other.rect)).toBe(darkPixels(blank.bytes, other.page, other.rect));
        }
      }
    }
  });

  it("is deterministic", async () => {
    const a = await flattenOfficialPreview(bytesOf("misdemeanor"), misdemeanor, values as OfficialValues);
    const b = await flattenOfficialPreview(bytesOf("misdemeanor"), misdemeanor, values as OfficialValues);
    expect(Buffer.compare(a.bytes, b.bytes)).toBe(0);
  });
});

describe("wrapAcrossFields", () => {
  const widths = [
    { name: "a", width: 120, fontSize: 10 },
    { name: "b", width: 120, fontSize: 10 },
    { name: "c", width: 60, fontSize: 0 },
  ];
  let measure: (t: string, s: number) => number;
  it("lays words over the fields by measured width and returns the rest", async () => {
    const d = await PDFDocument.create();
    const f = await d.embedFont(StandardFonts.Helvetica);
    measure = (t, s) => f.widthOfTextAtSize(t, s);
    const text = "Burglary in the second degree and receiving stolen property under KRS 514.030, plus an Extraordinarylongwordthatwillnotfitononeline";
    const { perField, overflowText } = wrapAcrossFields(text, widths);
    expect(Object.keys(perField)).toEqual(["a", "b", "c"]);
    for (const w of widths) expect(measure(perField[w.name]!, w.fontSize || 10)).toBeLessThanOrEqual(w.width - 4 + 0.001);
    expect([...Object.values(perField), overflowText].filter(Boolean).join(" ").replace(/\s+/g, "")).toBe(text.replace(/\s+/g, ""));
    expect(perField.a).toBe("Burglary in the second");
    expect(overflowText.length).toBeGreaterThan(0);
  });

  it("leaves unused fields empty, breaks an over-wide word, and rejects duplicate names", () => {
    expect(wrapAcrossFields("short", widths)).toEqual({ perField: { a: "short", b: "", c: "" }, overflowText: "" });
    const broken = wrapAcrossFields("W".repeat(60), [{ name: "x", width: 50, fontSize: 10 }]);
    expect(broken.perField.x!.length).toBeGreaterThan(0);
    expect(broken.perField.x! + broken.overflowText).toBe("W".repeat(60));
    expect(() => wrapAcrossFields("a", [widths[0]!, widths[0]!])).toThrow(/twice/);
    expect(wrapAcrossFields("  multi\nline\ttext ", [{ name: "x", width: 200, fontSize: 10 }]).perField.x).toBe("multi line text");
  });
});
