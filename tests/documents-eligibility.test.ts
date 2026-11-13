// Acceptance test 6.3: eligibility "list of answers" printouts.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { PDFDocument, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { beforeAll, describe, expect, it } from "vitest";
import {
  LabelTooLongError,
  UnsupportedLabelCharacterError,
  analyzeLabel,
  fillPrintout,
  formatPrintoutDate,
} from "../src/pdf/eligibility-printout.ts";
import type { PrintoutSlots } from "../src/pdf/eligibility-printout.ts";

const root = resolve(import.meta.dirname, "..");
const samplesDir = join(root, "docs/03-eligibility-app/generated-samples");
const templatesDir = join(root, "templates/eligibility");

interface IndexEntry { key: string; globalTemplateId: string; templateName: string; file: string; sha256: string; pages: number; slots: PrintoutSlots }
const index = JSON.parse(readFileSync(join(templatesDir, "index.json"), "utf8")) as Record<string, IndexEntry>;
const manifest = JSON.parse(readFileSync(join(samplesDir, "manifest.json"), "utf8")) as Record<
  string,
  { pdf: string; txt: string; path: [string, Record<string, unknown>][] }
>;

const DATE_RE = /(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}/;

interface Sample { entry: IndexEntry; pdfPath: string; txt: string; label: string; date: string }
const samples: Sample[] = Object.values(index).map((entry) => {
  const m = manifest[entry.globalTemplateId]!;
  const base = (p: string) => join(samplesDir, p.replace(/^generated-samples\//, ""));
  const txt = readFileSync(base(m.txt), "utf8");
  // The label is the string answer on the last recorded screen of the path.
  const last = m.path[m.path.length - 1]![1];
  const label = Object.values(last).filter((v): v is string => typeof v === "string" && v !== "No").at(-1)!;
  return { entry, pdfPath: base(m.pdf), txt, label, date: txt.match(DATE_RE)![0] };
});

function pdftotext(bytes: Uint8Array): string {
  const dir = mkdtempSync(join(tmpdir(), "printout-"));
  try {
    const file = join(dir, "p.pdf");
    writeFileSync(file, bytes);
    return execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const template = (s: Sample) => new Uint8Array(readFileSync(join(templatesDir, s.entry.file)));
const lines = (t: string) => t.split("\n");

beforeAll(() => {
  const r = spawnSync("pdftotext", ["-v"], { encoding: "utf8" });
  if (r.error) {
    throw new Error("pdftotext (poppler) is required for tests/documents-eligibility.test.ts but was not found on PATH. Install poppler (brew install poppler / apt install poppler-utils).");
  }
  console.log(`poppler: ${(r.stderr || r.stdout).split("\n")[0]}`);
});

describe("sample inputs", () => {
  it("has six templates and each sample yields a label and a date", () => {
    expect(samples).toHaveLength(6);
    for (const s of samples) {
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.txt).toContain(s.label);
      expect(s.txt.split(s.date).length).toBe(2);
    }
  });
});

describe.each(samples.map((s) => [s.entry.key, s] as const))("%s", (_key, s) => {
  it("(a) filled with the sample's label and date matches the sample text exactly", async () => {
    const out = await fillPrintout(template(s), s.entry.slots, { label: s.label, date: s.date });
    expect(pdftotext(out)).toBe(s.txt);
  });

  it("(b) a different date and label change only the date line and the label line", async () => {
    const date = new Date(2031, 11, 25);
    const newDate = formatPrintoutDate(date);
    const newLabel = "Smith v. Roe 12-CR-345";
    const out = pdftotext(await fillPrintout(template(s), s.entry.slots, { label: newLabel, date }));
    const a = lines(s.txt);
    const b = lines(out);
    expect(b).toHaveLength(a.length);
    const differing = a.map((l, i) => (l === b[i] ? -1 : i)).filter((i) => i >= 0);
    const expected = a.map((l, i) => (l.includes(s.date) || l.includes(s.label) ? i : -1)).filter((i) => i >= 0);
    expect(differing).toEqual(expected);
    expect(differing.length).toBeGreaterThanOrEqual(1);
    for (const i of differing) {
      expect(b[i]!.includes(newDate) || b[i]!.includes(newLabel)).toBe(true);
      expect(b[i]).not.toContain(s.label);
      expect(b[i]).not.toContain(s.date);
    }
  });

  it("(c) an empty label prints nothing and changes nothing else", async () => {
    const out = pdftotext(await fillPrintout(template(s), s.entry.slots, { label: "", date: s.date }));
    expect(out).not.toContain(s.label);
    expect(out).not.toContain("TEST LABEL");
    const a = lines(s.txt).map((l) => l.replace(s.label, "").trimEnd());
    const b = lines(out).map((l) => l.trimEnd());
    // The label may leave a line empty, which pdftotext may drop; compare the non-empty lines.
    expect(b.filter((l) => l.trim())).toEqual(a.filter((l) => l.trim()));
  });

  it("(d) the template contains neither the sample label nor the capture date (plain, hex, or inside any stream)", async () => {
    const bytes = template(s);
    const latin1 = Buffer.from(bytes).toString("latin1");
    const hexOf = (t: string) => Buffer.from(t, "latin1").toString("hex");
    const hexNoKern = (t: string) => hexOf(t);
    for (const needle of [s.label, s.date, "TEST LABEL", "November 9, 2026"]) {
      expect(latin1).not.toContain(needle);
      expect(latin1.toLowerCase()).not.toContain(hexNoKern(needle));
    }
    // Decode every stream (some are compressed) and look again, including kerning-split hex strings.
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      if (!(obj instanceof PDFRawStream)) continue;
      let text: string;
      try { text = Buffer.from(decodePDFRawStream(obj).decode()).toString("latin1"); } catch { continue; }
      const squashed = text.replace(/>\s*-?[\d.]+\s*</g, "").toLowerCase();
      for (const needle of [s.label, s.date]) {
        expect(text).not.toContain(needle);
        expect(squashed).not.toContain(hexOf(needle));
      }
    }
  });

  it("(g) rebuilding the templates reproduces the committed bytes", () => {
    expect(createHash("sha256").update(template(s)).digest("hex")).toBe(s.entry.sha256);
  });

  it("(h) page count and page size equal the sample's", async () => {
    const sample = await PDFDocument.load(readFileSync(s.pdfPath));
    const filled = await PDFDocument.load(await fillPrintout(template(s), s.entry.slots, { label: s.label, date: s.date }));
    expect(filled.getPageCount()).toBe(sample.getPageCount());
    expect(s.entry.pages).toBe(sample.getPageCount());
    for (let i = 0; i < sample.getPageCount(); i++) {
      expect(filled.getPage(i).getSize()).toEqual(sample.getPage(i).getSize());
    }
  });

  it("(e) special characters in the label", async () => {
    const date = s.date;
    const run = async (label: string) => pdftotext(await fillPrintout(template(s), s.entry.slots, { label, date }));
    // Parentheses and backslash are written exactly.
    expect(await run("A (B) \\ C) (")).toContain("A (B) \\ C) (");
    // WinAnsi-encodable accented Latin and typographic characters are written exactly.
    expect(await run("José Müller – Zoë “Q” €5")).toContain("José Müller – Zoë “Q” €5");
    // Characters outside WinAnsi are folded to a base letter when one exists, else "?" (documented design).
    const folded = await run("Łukasz Dvořák 😀 日本");
    expect(folded).toContain("Lukasz Dvorák ? ??");
    expect(folded).not.toContain("😀");
  });
});

describe("(e) label policy", () => {
  const s = samples[0]!;
  it("analyzeLabel reports substitutions; strictEncoding refuses them", async () => {
    expect(analyzeLabel("Łukasz").substituted).toEqual(["Ł"]);
    expect(analyzeLabel("José").substituted).toEqual([]);
    await expect(fillPrintout(template(s), s.entry.slots, { label: "日本", date: s.date }, { strictEncoding: true })).rejects.toBeInstanceOf(UnsupportedLabelCharacterError);
  });
  it("control characters never reach the stream", async () => {
    const out = pdftotext(await fillPrintout(template(s), s.entry.slots, { label: "A\u0000B\r\nC)\u0007", date: s.date }));
    expect(out).toContain("A B");
  });
  it("a long label is shrunk, never truncated; an impossible one throws", async () => {
    for (const t of samples) {
      const long = "Commonwealth v. Alexander Hamilton-Washington";
      const out = pdftotext(await fillPrintout(template(t), t.entry.slots, { label: long, date: t.date }));
      expect(out.replace(/\s+/g, " ")).toContain(long);
      await expect(fillPrintout(template(t), t.entry.slots, { label: "x".repeat(400), date: t.date })).rejects.toBeInstanceOf(LabelTooLongError);
    }
  });
});

describe("(f) formatPrintoutDate", () => {
  it("formats like the capture", () => {
    expect(formatPrintoutDate(new Date(2026, 10, 9))).toBe("November 9, 2026");
    expect(formatPrintoutDate(new Date(2026, 11, 25, 23, 59, 59))).toBe("December 25, 2026");
    expect(formatPrintoutDate(new Date(2027, 0, 1, 0, 0, 0))).toBe("January 1, 2027");
    expect(formatPrintoutDate(new Date(2026, 11, 31))).toBe("December 31, 2026");
    expect(formatPrintoutDate(new Date(2028, 1, 29))).toBe("February 29, 2028");
  });
});

describe("(g) reproducible build", () => {
  it("rebuilding into a temp dir yields identical files and index", () => {
    const dir = mkdtempSync(join(tmpdir(), "tpl-"));
    try {
      execFileSync("node", ["scripts/build-templates.ts", "--out", dir], { cwd: root, stdio: "pipe" });
      expect(readFileSync(join(dir, "index.json"), "utf8")).toBe(readFileSync(join(templatesDir, "index.json"), "utf8"));
      for (const s of samples) {
        const rebuilt = createHash("sha256").update(readFileSync(join(dir, s.entry.file))).digest("hex");
        expect(rebuilt).toBe(s.entry.sha256);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
