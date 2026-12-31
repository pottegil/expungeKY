// Acceptance test 6.3 for the petition app: every captured document in docs/04-petition-app/generated-samples.
//
// For every sample: replay its recorded answer path through the ENGINE to the screen that offers the document, check the
// engine offers that attachment (template id, writable flag, file name), resolve the field values with mapping.ts and
// build the PDF from templates/petition. Finals must match the capture exactly (every widget's /V and /AS, every text
// widget's appearance stream, field set, pages, and the full `pdftotext -layout` text). Previews (flattened) must have the
// same pages and the same multiset of words as the capture, apart from the differences listed, with a reason each, in
// tests/fixtures/petition-docs-preview-diffs.json (the test fails when those change).
//
// Date line: no captured petition-app document prints a date (checked below: no date in any sample text, field value or
// metadata of the capture), so no line is exempt from the exact comparison; generating the same document under two
// different system clocks must give identical bytes.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString } from "pdf-lib";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { attachments, isInLoop, loopAdd, loopContinue, start, submit } from "../src/engine/index.ts";
import type { Answers, App, State } from "../src/engine/index.ts";
import constants from "../src/pdf/petition/constants.json" with { type: "json" };
import {
  UNICODE_FONT_NAME,
  needsUnicodeFont,
  appearanceFallbacks,
  fillPetitionDocument,
  fillPetitionDocumentWithReport,
  flattenPreview,
  flattenPreviewWithReport,
  resolveDocumentValues,
  wrapLines,
} from "../src/pdf/petition/fill.ts";
import type { FieldValues } from "../src/pdf/petition/fill.ts";
import { MAPPINGS } from "../src/pdf/petition/mapping.ts";
import type { PetitionTemplateEntry, PetitionTemplateIndex } from "../src/pdf/petition/templates.ts";
import { pageGeometry, pdftotext, requirePdftotext, widgets, wordDiff, objectTexts } from "./helpers/pdf.ts";
import { applyStep, loadPetitionApp } from "./helpers/replay.ts";
import { templateKeyFor } from "../src/pdf/petition/templates.ts";
import { ADDED, OVERRIDES } from "../scripts/petition-template-overrides.ts";

const root = resolve(import.meta.dirname, "..");
const samplesDir = join(root, "docs/04-petition-app/generated-samples");
const templatesDir = join(root, "templates/petition");
const index = JSON.parse(readFileSync(join(templatesDir, "index.json"), "utf8")) as PetitionTemplateIndex;
const previewDiffs = JSON.parse(readFileSync(join(root, "tests/fixtures/petition-docs-preview-diffs.json"), "utf8")) as Record<
  string,
  { missing: string[]; extra: string[]; reason: string }
>;
const app: App = loadPetitionApp();

type Path = [string, Answers | null][];
interface Sample {
  file: string;
  gid: string;
  writable: boolean;
  block: string;
  /** Recorded file name (with the [Vxx] placeholders the path used). */
  filename: string;
  paths: Path[];
  note?: string;
}

// ---- the 31 samples ---------------------------------------------------------------------------------------------------

const manifest = JSON.parse(readFileSync(join(samplesDir, "manifest.json"), "utf8")) as Record<
  string,
  { pdf: string; block: string; path: Path; attachment: { globalTemplateId: string; writable: boolean; attachmentFilename: string; blockId: string } }
>;
const sampleMap = new Map<string, Sample>();
for (const m of Object.values(manifest)) {
  const a = m.attachment;
  sampleMap.set(basename(m.pdf), { file: basename(m.pdf), gid: a.globalTemplateId, writable: a.writable, block: a.blockId, filename: a.attachmentFilename, paths: [m.path] });
}
for (const f of readdirSync(samplesDir).filter((f) => f.startsWith("variant_") && f.endsWith(".path.json")).sort()) {
  const v = JSON.parse(readFileSync(join(samplesDir, f), "utf8")) as {
    target: string;
    path: Path;
    templates: Record<string, { globalTemplateId: string; writable: boolean; attachmentFilename: string; templateName: string }>;
    files: string[];
  };
  for (const abs of v.files) {
    const file = basename(abs);
    const t = Object.values(v.templates).find((t) => file.includes(t.templateName.trim().replace(/ /g, "_")));
    if (!t) throw new Error(`no template for ${file}`);
    sampleMap.set(file, { file, gid: t.globalTemplateId, writable: t.writable, block: v.target, filename: t.attachmentFilename, paths: [v.path] });
  }
}
// The preview without a recorded path: every recorded edge into S58 (block 1571124) whose answers agree with what the sample
// shows (court DISTRICT; both NC_A_60D_T boxes ticked = acquittal; agencies; no related case) stands in for it. Each such
// edge is replayed and must give the same document.
const NO_PATH = "block1571124__Non_Conviction_Petition.pdf";
{
  const edges = JSON.parse(readFileSync(join(root, "docs/04-petition-app/raw/edges.json"), "utf8")) as { to: string | null; path: Path }[];
  const answered = (e: { path: Path }, v: string, value: string) => e.path.some(([, a]) => a?.[v] === value);
  const acquittal = edges.filter((e) => e.to === "1571124" && answered(e, "___ivn_261", "Acquittal") && answered(e, "___ivn_485", "DISTRICT"));
  sampleMap.set(NO_PATH, {
    file: NO_PATH,
    gid: "8",
    writable: false,
    block: "1571124",
    filename: "Non_Conviction_Petition",
    paths: acquittal.map((e) => e.path),
    note: "no recorded path: replayed with every recorded acquittal edge into S58 in a District Court case (the sample prints DISTRICT)",
  });
}
const sampleDir = new Map<string, string>([...sampleMap.keys()].map((f) => [f, samplesDir]));

// Live captures of the cases the samples never covered (docs/08-live-checks/pdf; README.md there): `<name>__<id>.pdf` with
// `<name>__<id>.path.json` (<id> = global template id without "*"). File names the app gave: the README table (A-G) and the
// served blocks (block_*_overflow.json) for the agencies cases.
const liveDir = join(root, "docs/08-live-checks/pdf");
const LIVE = readdirSync(liveDir).filter((f) => f.endsWith(".pdf")).sort();
{
  const names = new Map<string, string>();
  const readme = readFileSync(join(liveDir, "README.md"), "utf8");
  for (const row of readme.split("\n").filter((l) => /^\| [A-Z]\d?\. /.test(l))) {
    const cols = row.split(" | ");
    const files = [...cols[2]!.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);
    const given = [...cols[3]!.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);
    files.forEach((f, i) => names.set(f, given[i] ?? given[0]!));
  }
  const served = new Map<string, string>(); // "<block>|<gid>" -> file name
  for (const f of readdirSync(liveDir).filter((f) => /^block_.*\.json$/.test(f))) {
    const b = (JSON.parse(readFileSync(join(liveDir, f), "utf8")) as { block: { id: string; pdfAttachments: { globalTemplateId: string; attachmentFilename: string }[] } }).block;
    for (const a of b.pdfAttachments) served.set(`${b.id}|${a.globalTemplateId}`, a.attachmentFilename);
  }
  for (const file of LIVE) {
    const m = /^(.*)__(\d+)(writable)?\.pdf$/.exec(file)!;
    const gid = m[3] ? `${m[2]}*writable` : m[2]!;
    const p = JSON.parse(readFileSync(join(liveDir, file.replace(/\.pdf$/, ".path.json")), "utf8")) as { target: string; path: Path };
    const filename = names.get(`${m[1]}__${m[2]}${m[3] ?? ""}`) ?? served.get(`${p.target}|${gid}`);
    if (filename === undefined) throw new Error(`no recorded file name for ${file}`);
    sampleMap.set(file, { file, gid, writable: !!m[3], block: p.target, filename, paths: [p.path] });
    sampleDir.set(file, liveDir);
  }
}
const samples = [...sampleMap.values()].sort((a, b) => (a.file < b.file ? -1 : 1));
// felony, misdemeanor, non-conviction and in-forma-pauperis are produced from the OFFICIAL kycourts.gov blanks now (the app
// no longer reproduces the old platform's widget-for-widget output for them: tests/official-*.test.ts, fill-official.test.ts and
// app-documents-petition.test.ts cover those). The capture-reproduction describes below run only for the other templates; the
// old fill.ts/mapping.ts code that remains is still exercised by "templates", "mapping" and "unsampled branches".
// The sample petition is printed on the official misdemeanor form too (tests/official-decisions.test.ts).
const OFFICIAL_KEYS = new Set(["felony", "misdemeanor", "non-conviction", "in-forma-pauperis", "sample-petition"]);
const oldPath = (s: Sample) => !OFFICIAL_KEYS.has(templateKeyFor(s.gid));

// ---- helpers ----------------------------------------------------------------------------------------------------------

/** Replay a recorded path. Live paths mark loop actions as "REPEAT_LOOP ..." (Add) and "TERMINATE_LOOP ..." (Continue). */
function replay(path: Path): State {
  let state = start(app);
  for (const [recorded, answer] of path) {
    const block = recorded.split(" ")[0]!; // live paths may annotate the block id, e.g. "1571072 (preview S52, ...)"
    if (block.startsWith("REPEAT_LOOP")) state = loopAdd(app, state);
    else if (block.startsWith("TERMINATE_LOOP")) state = loopContinue(app, state);
    else state = applyStep(app, state, block, answer);
  }
  return state;
}
/** The font of an appearance stream and everything it shows, without positions and line breaks. */
function fontAndText(ap: string | null): [string, string] | null {
  if (ap === null) return null;
  const shown = [...ap.matchAll(/\(((?:[^()\\]|\\.)*)\)Tj/g)].map((m) => m[1]).join("");
  return [/\/\w+ [\d.]+ Tf/.exec(ap)?.[0] ?? "", shown.replace(/ /g, "")];
}

/** A word difference as the letters only one side has, however they are grouped into words. */
function letterDiff(d: { missing: string[]; extra: string[] }): { missing: string; extra: string } {
  const count = new Map<string, number>();
  for (const c of d.missing.join("")) count.set(c, (count.get(c) ?? 0) + 1);
  for (const c of d.extra.join("")) count.set(c, (count.get(c) ?? 0) - 1);
  const side = (sign: number) => [...count].flatMap(([c, n]) => (n * sign > 0 ? [c.repeat(n * sign)] : [])).sort().join("");
  return { missing: side(1), extra: side(-1) };
}
const sampleBytes = (file: string) => new Uint8Array(readFileSync(join(sampleDir.get(file)!, file)));
const sampleText = (file: string) => readFileSync(join(sampleDir.get(file)!, `${file}.txt`), "utf8");
const templateBytes = (e: PetitionTemplateEntry) => new Uint8Array(readFileSync(join(templatesDir, e.file)));
const DATE = /(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b|\b20\d\d-\d\d-\d\d\b/;

async function build(s: Sample, path: Path): Promise<{ bytes: Uint8Array; values: FieldValues; entry: PetitionTemplateEntry; state: State }> {
  const state = replay(path);
  expect(app.screenById[state.screen]!.blockId, "replay lands on the screen that offers the document").toBe(s.block);
  const offered = attachments(app, state).find((a) => a.globalTemplateId === s.gid);
  expect(offered, `engine offers ${s.gid}`).toBeDefined();
  expect(offered!.writable).toBe(s.writable);
  expect(offered!.filename).toBe(s.filename);
  const resolved = resolveDocumentValues(app, state, offered!);
  expect(resolved.writable).toBe(s.writable);
  const entry = index[resolved.templateKey]!;
  expect(entry.globalTemplateIds).toContain(s.gid);
  const bytes = s.writable
    ? await fillPetitionDocument(templateBytes(entry), entry, resolved.values)
    : await flattenPreview(templateBytes(entry), entry, resolved.values);
  return { bytes, values: resolved.values, entry, state };
}

let poppler = "";
beforeAll(() => {
  poppler = requirePdftotext("tests/documents-petition.test.ts");
  console.log(`poppler: ${poppler}`);
});
afterEach(() => {
  vi.useRealTimers();
});

// ---- sample inventory ---------------------------------------------------------------------------------------------------

describe("sample inventory", () => {
  it("covers all 31 samples and 16 live captures: 37 finals, 10 flattened", async () => {
    const pdfs = [...readdirSync(samplesDir).filter((f) => f.endsWith(".pdf")), ...LIVE].sort((a, b) => (a < b ? -1 : 1));
    expect(samples.map((s) => s.file)).toEqual(pdfs);
    expect(LIVE).toHaveLength(16);
    expect(samples.filter((s) => s.writable)).toHaveLength(37);
    expect(samples.filter((s) => !s.writable)).toHaveLength(10);
    for (const s of samples) expect((await widgets(sampleBytes(s.file))).length > 0).toBe(s.writable);
  });

  it("no captured petition document carries a date (so no line is exempt from the exact comparison)", async () => {
    for (const s of samples) {
      expect(sampleText(s.file), s.file).not.toMatch(DATE);
      for (const w of await widgets(sampleBytes(s.file))) expect(w.v ?? "", `${s.file} ${w.name}`).not.toMatch(DATE);
      const raw = Buffer.from(sampleBytes(s.file)).toString("latin1");
      expect(raw, s.file).not.toMatch(/D:202611|2026-11-(09|1\d)/);
    }
  });
});

// ---- finals -------------------------------------------------------------------------------------------------------------

/** The re-docket finals' "?ATTORNEY?:" / "?SEE BELOW?" are printed without the question marks (X-1); `skip` for ATTORNEY is in the overrides. */
const QUESTION_MARKED = /^\?(ATTORNEY\?:|SEE BELOW\?)$/;
const unmarked = (v: string | null) => (v !== null && QUESTION_MARKED.test(v) ? v.replaceAll("?", "") : v);

/**
 * An appearance stream with its position taken out: the clip rectangle's size and the baselines. What is drawn (every line's
 * font, colour and text) stays. Used for widgets whose rectangle the template build moved (scripts/petition-template-overrides.ts).
 */
const withoutPosition = (ap: string | null) => ap?.replace(/0 0 [-\d.e]+ [-\d.e]+ re /, "0 0 W H re ").replace(/1 0 0 1 [23] [-\d.e]+ Tm/g, "1 0 0 1 X Y Tm") ?? null;

describe.each(samples.filter((s) => s.writable && oldPath(s)).map((s) => [s.file, s] as const))("final %s", (_f, s) => {
  it("engine offers it; every widget's value and state, every appearance, pages and pdftotext equal the capture (except the listed layout overrides)", async () => {
    const { bytes, values, entry } = await build(s, s.paths[0]!);
    // Layout overrides of the template build: a moved rectangle (appearance equal up to its position) and, once, a renamed widget.
    const overrides = new Map((OVERRIDES[entry.key] ?? []).map((o) => [o.index, o]));
    const want = await widgets(sampleBytes(s.file));
    const got = await widgets(bytes);
    const added = ADDED[entry.key] ?? [];
    expect(got.slice(0, want.length).map((w) => [w.name, w.type, w.page])).toEqual(want.map((w, i) => [overrides.get(i)?.rename ?? w.name, w.type, w.page]));
    expect(got.slice(want.length).map((w) => w.name)).toEqual(added.map((a) => a.name));
    for (let i = 0; i < want.length; i++) {
      const label = `${s.file} widget ${i} ${want[i]!.name}`;
      const o = overrides.get(i);
      if (o?.rename) {
        // The capture filled the widget with the street (it shares the street line's name); it now gets the answer of its new name.
        expect(got[i]!.v, label).toBe(values[o.rename] === undefined ? null : String(values[o.rename]));
        expect(got[i]!.as, label).toBe(want[i]!.as);
        continue;
      }
      expect(got[i]!.v, label).toBe(unmarked(want[i]!.v));
      expect(got[i]!.as, label).toBe(want[i]!.as);
      if (o?.appearance === "skip") continue;
      const wantAp = want[i]!.v !== unmarked(want[i]!.v) ? want[i]!.ap!.replaceAll("?", "") : want[i]!.ap;
      // Fields with `fit` are laid out by the filler (fill.ts fitText): the same text in the same font, in its own places
      // and with its own line breaks. A two-line field also grows upwards (`top`).
      if (entry.fields[i]!.fit) {
        expect(fontAndText(got[i]!.ap), label).toEqual(fontAndText(wantAp));
        continue;
      }
      const moved = o?.rect || wantAp !== want[i]!.ap;
      expect(moved ? withoutPosition(got[i]!.ap) : got[i]!.ap, label).toBe(moved ? withoutPosition(wantAp) : wantAp);
    }
    expect(await pageGeometry(bytes)).toEqual(await pageGeometry(sampleBytes(s.file)));
    if (overrides.size === 0) expect(pdftotext(bytes)).toBe(sampleText(s.file));
    else {
      // Moved text reads in another order and the layout text differs: the same words, except the city on the misdemeanor
      // addendum's City/State/Zip line (the capture printed the street there a second time).
      const renamed = [...overrides.values()].find((o) => o.rename);
      const expected = renamed ? wordDiff(String(values["Street_Address"]), String(values[renamed.rename!])) : { missing: [] as string[], extra: [] as string[] };
      // Re-docket: the question marks are gone and "?ATTORNEY?:" is no longer broken over two lines (X-1).
      if (entry.key === "redocket") {
        expected.missing.push("?ATTORNE", "Y?:", "?SEE", "?SEE", "?SEE", "BELOW?", "BELOW?", "BELOW?");
        expected.extra.push("ATTORNEY:", "SEE", "SEE", "SEE", "BELOW", "BELOW", "BELOW");
        expected.missing.sort();
        expected.extra.sort();
      }
      // The capture's related-case label overprinted the title: poppler reads "PROCEEDINGSRelated" as one word.
      if (sampleText(s.file).includes("PROCEEDINGSRelated")) {
        expected.missing.push("PROCEEDINGSRelated");
        expected.extra.push("PROCEEDINGS", "Related");
      }
      // Fields with `fit` are drawn with our line breaks in every viewer (the capture left the viewer to redraw them), so
      // poppler groups the letters into other words.
      const fitted = entry.fields.some((f) => f.fit);
      const actual = wordDiff(sampleText(s.file), pdftotext(bytes));
      expect(fitted ? letterDiff(actual) : actual, s.file).toEqual(fitted ? letterDiff(expected) : expected);
    }
  });

  it("does not depend on the clock: two different system dates give identical bytes", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 9, 10, 0, 0));
    const a = (await build(s, s.paths[0]!)).bytes;
    vi.setSystemTime(new Date(2031, 11, 25, 23, 59, 0));
    const b = (await build(s, s.paths[0]!)).bytes;
    expect(createHash("sha256").update(b).digest("hex")).toBe(createHash("sha256").update(a).digest("hex"));
  });
});

// ---- previews and Sample_Petition -----------------------------------------------------------------------------------------

describe.each(samples.filter((s) => !s.writable && oldPath(s)).map((s) => [s.file, s] as const))("flattened %s", (_f, s) => {
  it("engine offers it; same pages; same words as the capture except the listed differences", async () => {
    const expected = previewDiffs[s.file] ?? { missing: [], extra: [], reason: "" };
    for (const path of s.paths) {
      const { bytes } = await build(s, path);
      expect(await pageGeometry(bytes)).toEqual(await pageGeometry(sampleBytes(s.file)));
      expect(await widgets(bytes)).toEqual([]);
      const diff = wordDiff(sampleText(s.file), pdftotext(bytes));
      if (process.env["PRINT_PREVIEW_DIFFS"]) console.log(s.file, JSON.stringify(diff));
      // As for the finals: fields with `fit` break their lines their own way, so only the letters are comparable there.
      const fitted = index[templateKeyFor(s.gid)]!.fields.some((f) => f.fit);
      const words = { missing: diff.missing, extra: diff.extra };
      const listed = { missing: expected.missing, extra: expected.extra };
      expect(fitted ? letterDiff(words) : words).toEqual(fitted ? letterDiff(listed) : listed);
    }
    if (s.note) expect(s.paths.length).toBeGreaterThanOrEqual(2);
  });
});

describe("preview difference fixture", () => {
  it("lists only flattened samples, each with a reason", () => {
    const flat = new Set(samples.filter((s) => !s.writable).map((s) => s.file));
    for (const [file, d] of Object.entries(previewDiffs)) {
      expect(flat.has(file), file).toBe(true);
      expect(d.reason.length, file).toBeGreaterThan(10);
    }
  });
});

// ---- templates ----------------------------------------------------------------------------------------------------------

describe("templates", () => {
  it("one per form; pages equal the captures; reproducible from the samples (rebuild into a temp dir)", () => {
    expect(Object.keys(index).sort()).toEqual(
      [
        "felony",
        "felony-agencies-addendum",
        "in-forma-pauperis",
        "misdemeanor",
        "misdemeanor-addendum",
        "misdemeanor-agencies-addendum",
        "non-conviction",
        "non-conviction-addendum",
        "non-conviction-agencies-addendum",
        "redocket",
      ],
    );
    for (const e of Object.values(index)) expect(createHash("sha256").update(templateBytes(e)).digest("hex"), e.file).toBe(e.sha256);
    const dir = mkdtempSync(join(tmpdir(), "petition-tpl-"));
    try {
      execFileSync("node", ["scripts/build-petition-templates.ts", "--out", dir], { cwd: root, stdio: "pipe" });
      expect(readFileSync(join(dir, "index.json"), "utf8")).toBe(readFileSync(join(templatesDir, "index.json"), "utf8"));
      expect(readFileSync(join(dir, "constants.json"), "utf8")).toBe(readFileSync(join(root, "src/pdf/petition/constants.json"), "utf8"));
      for (const e of Object.values(index)) {
        expect(createHash("sha256").update(readFileSync(join(dir, e.file))).digest("hex"), e.file).toBe(e.sha256);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);

  it.each(Object.values(index).map((e) => [e.key, e] as const))("%s contains no [V token, no ticked box, no capture date, no field text", async (_k, e) => {
    const bytes = templateBytes(e);
    for (const w of await widgets(bytes)) {
      if (w.type === "/Tx") {
        expect(w.v, w.name).toBeNull();
        expect(w.ap, w.name).toBeNull();
      } else {
        expect([w.v, w.as], w.name).toEqual(["Off", "Off"]);
      }
    }
    const fieldTexts = [...Object.values(constants.final), ...Object.values(constants.preview)].map((c) => c.trim());
    for (const o of await objectTexts(bytes)) {
      expect(o.text, o.ref).not.toMatch(/\[V[0-9a-f]{1,6}\]/);
      expect(o.text, o.ref).not.toMatch(/\/(V|AS)\s*\/Yes\b/);
      expect(o.text, o.ref).not.toMatch(/D:202611|2026-11-(09|1\d)|November (9|1\d), 2026/);
      if (o.isForm) expect(o.text.replace(/>\s*-?[\d.]+\s*</g, "").toLowerCase(), o.ref).not.toMatch(/<5b56[0-9a-f]{2,12}5d>/);
      for (const c of fieldTexts) expect(o.text.includes(c), `${o.ref} contains ${c}`).toBe(false);
    }
    // Nothing printed from a capture: an empty fill has no field text at all.
    const text = pdftotext(await fillPetitionDocument(bytes, e, {}));
    expect(text).not.toMatch(/\[V[0-9a-f]+\]|✓/);
  });

  it("every captured final of a form has the identical field set (verified by the build) and the index records it", () => {
    // 7 felony / 6 misdemeanor / 7 non-conviction sample finals plus the live captures B, H2 / A, D2, E2, F / C, E1.
    expect(index["felony"]!.sameAs).toHaveLength(8);
    expect(index["misdemeanor"]!.sameAs).toHaveLength(9);
    expect(index["non-conviction"]!.sameAs).toHaveLength(8);
    expect(index["redocket"]!.sameAs).toEqual(["D3_redocket__4writable.pdf"]);
    expect(index["in-forma-pauperis"]!.sameAs).toEqual(["D4_ifp__9writable.pdf"]);
  });
});

// ---- mapping ------------------------------------------------------------------------------------------------------------

describe("mapping", () => {
  it("has exactly one rule for every named field of every template, and no rule for a field that does not exist", () => {
    for (const e of Object.values(index)) {
      const names = [...new Set(e.fields.map((f) => f.name).filter((n) => n !== ""))];
      const rules = MAPPINGS[e.key]!.map((r) => r.field);
      expect(new Set(rules).size, `${e.key} duplicate rules`).toBe(rules.length);
      expect([...rules].sort(), e.key).toEqual([...names].sort());
    }
  });

  it("checkbox fields get check/never rules, text fields the others", () => {
    for (const e of Object.values(index)) {
      for (const r of MAPPINGS[e.key]!) {
        const type = e.fields.find((f) => f.name === r.field)!.type;
        if (type === "checkbox") expect(["check", "never"], `${e.key} ${r.field}`).toContain(r.fill.kind);
        else expect(r.fill.kind, `${e.key} ${r.field}`).not.toBe("check");
      }
    }
  });

  it("every selector is a single-branch conditional definition whose text variable no screen defines; its text came from the samples", () => {
    const defined = new Set(app.content.screens.flatMap((s) => s.fields.map((f) => f.var)));
    for (const rules of Object.values(MAPPINGS)) {
      for (const r of rules) {
        if (r.fill.kind !== "selector") continue;
        const def = app.content.shortcuts[r.fill.selector]!;
        expect(def.mode).toBe("conditional");
        expect(def.conditions).toHaveLength(1);
        expect(defined.has(def.conditions![0]!.value!), `${r.field}: ${def.conditions![0]!.value} is defined on a screen`).toBe(false);
        expect((constants.final as Record<string, string>)[r.field], r.field).toBeDefined();
      }
    }
  });
});

// ---- unsampled branches and edge cases --------------------------------------------------------------------------------------

/** The misdemeanor final (variant_Misd_VS275) state, optionally with answers changed. */
function misdState(change: (path: Path) => Path = (p) => p): State {
  const p = JSON.parse(readFileSync(join(samplesDir, "variant_Misd_VS275.path.json"), "utf8")) as { path: Path };
  return replay(change(structuredClone(p.path)));
}
function setAnswer(path: Path, block: string, answers: Answers): Path {
  const step = path.find(([b]) => b === block);
  if (!step) throw new Error(`no step ${block}`);
  step[1] = { ...(step[1] ?? {}), ...answers };
  return path;
}
const S02 = "1571028";
const S03 = "1571029";

describe("unsampled branches", () => {
  it("attorney = No: no lawyer name and no ATTORNEY label on any form (definition: label only when Attorney is true)", async () => {
    const state = misdState((p) => setAnswer(p, S03, { ___ivn_82: false, ___ivn_196: "" }));
    for (const gid of ["2*writable", "2", "4*writable", "9*writable"]) {
      const { values } = resolveDocumentValues(app, state, { globalTemplateId: gid });
      if ("AttorneyB" in values) expect(values["AttorneyB"], gid).toBe("");
      if ("Attorney_Name_Address_Phone" in values) expect(values["Attorney_Name_Address_Phone"], gid).toBe("");
    }
    expect(resolveDocumentValues(app, state, { globalTemplateId: "4*writable" }).values["Redocket_SeeBelowB*t*182733"]).toBe("");
    const e = index["misdemeanor"]!;
    const text = pdftotext(await fillPetitionDocument(templateBytes(e), e, resolveDocumentValues(app, state, { globalTemplateId: "2*writable" }).values));
    expect(text).not.toMatch(/ATTORNE|\[V196\]/);
    expect(text).toContain("[V4]");
  });

  it("attorney = Yes on the re-docket form also prints the three SEE BELOW labels", () => {
    const { values } = resolveDocumentValues(app, misdState(), { globalTemplateId: "4*writable" });
    // the captured constant without its question marks (X-1)
    expect(values["Redocket_SeeBelowB*t*182734"]).toBe(constants.final["Redocket_SeeBelowB*t*182734"].replaceAll("?", ""));
    expect(values["AttorneyB"]).toBe(constants.final["AttorneyB"].replaceAll("?", ""));
  });

  it("DOB and SSN left blank: the fields are simply empty (no value, no appearance)", async () => {
    const state = misdState((p) => {
      const step = p.find(([b]) => b === S02)!;
      delete step[1]!["___ivn_8"];
      delete step[1]!["___ivn_9"];
      return p;
    });
    const { values } = resolveDocumentValues(app, state, { globalTemplateId: "2*writable" });
    expect(values["DOB"]).toBe("");
    expect(values["SSN"]).toBe("");
    const e = index["misdemeanor"]!;
    const bytes = await fillPetitionDocument(templateBytes(e), e, values);
    for (const w of (await widgets(bytes)).filter((w) => w.name === "DOB" || w.name === "SSN")) expect([w.v, w.ap]).toEqual([null, null]);
    expect(pdftotext(bytes)).not.toMatch(/\[V8\]|\[V9\]/);
  });

  it.each([
    ["misdemeanor", "1571092", "___ivn_168", "S75", "2*writable", "17*writable", "M_Agencies*t*182674", "M_Agencies*t*182696"],
  ] as const)("%s: the agencies addendum is offered exactly when the petition switches to SEE ADDENDUM (249 vs 250 characters)", (_k, block, v, screen, petition, addendum, petField, addField) => {
    for (const n of [249, 250, 600]) {
      const text = "A".repeat(n);
      const state = misdState((p) => setAnswer(p, block, { [v]: text }));
      expect(state.screen).toBe(screen);
      const offered = attachments(app, state).map((a) => a.globalTemplateId);
      const pet = resolveDocumentValues(app, state, { globalTemplateId: petition }).values;
      const overflow = n >= 250;
      expect(offered.includes(addendum), `${n}`).toBe(overflow);
      expect(pet["See_Addendum*t*182676"] !== "", `${n}`).toBe(overflow);
      expect(pet["Left_Blank*t*182675"] !== "", `${n}`).toBe(overflow);
      expect(pet[petField]).toBe(overflow ? "" : text);
      expect(pet["M_Agencies*t*182678"]).toBe(overflow ? "" : String(n));
      if (overflow) expect(resolveDocumentValues(app, state, { globalTemplateId: addendum }).values[addField]).toBe(text);
    }
  });

  it("felony and non-conviction: the addendum switch follows the same 250-character definitions", () => {
    const felonyPath = (JSON.parse(readFileSync(join(samplesDir, "variant_Felony_no_lower_court.path.json"), "utf8")) as { path: Path }).path;
    const ncPath = (JSON.parse(readFileSync(join(samplesDir, "variant_NC_Acquittal.path.json"), "utf8")) as { path: Path }).path;
    for (const n of [249, 250]) {
      const f = replay(setAnswer(structuredClone(felonyPath), "1571066", { ___ivn_187: "B".repeat(n) }));
      expect(attachments(app, f).some((a) => a.globalTemplateId === "13*writable")).toBe(n >= 250);
      expect(resolveDocumentValues(app, f, { globalTemplateId: "18*writable" }).values["See_Addendum*t*182713"] !== "").toBe(n >= 250);
      const c = replay(setAnswer(structuredClone(ncPath), "1571122", { ___ivn_170: "C".repeat(n) }));
      expect(attachments(app, c).some((a) => a.globalTemplateId === "16*writable")).toBe(n >= 250);
      expect(resolveDocumentValues(app, c, { globalTemplateId: "8*writable" }).values["See_Addendum*t*182698"] !== "").toBe(n >= 250);
    }
  });

  it("a long agencies list is never truncated in the addendum (/V and drawn appearance hold all of it)", async () => {
    const long = Array.from({ length: 25 }, (_, i) => `Agency${i + 1} (Dept. ${i + 1})`).join(", ");
    expect(long.length).toBeLessThanOrEqual(600); // the screen's own limit
    const state = misdState((p) => setAnswer(p, "1571092", { ___ivn_168: long }));
    const { values } = resolveDocumentValues(app, state, { globalTemplateId: "17*writable" });
    const e = index["misdemeanor-agencies-addendum"]!;
    const w = (await widgets(await fillPetitionDocument(templateBytes(e), e, values))).find((w) => w.name === "M_Agencies*t*182696")!;
    expect(w.v).toBe(long);
    const shown = [...w.ap!.matchAll(/\(((?:[^()\\]|\\.)*)\)Tj/g)].map((m) => m[1]!.replace(/\\(.)/g, "$1")).join(" ");
    expect(shown.replace(/\s+/g, " ")).toBe(long.replace(/\s+/g, " "));
  });

  it("wrapLines never drops text and breaks over-long words between characters", () => {
    const measure = (t: string, s: number) => t.length * s * 0.5;
    expect(wrapLines("aaaa bbbb", 10, 25, measure)).toEqual(["aaaa", "bbbb"]);
    expect(wrapLines("abcdefghij", 10, 25, measure)).toEqual(["abcde", "fghij"]);
    expect(wrapLines("a  b\nc", 10, 100, measure)).toEqual(["a  b", "c"]);
  });

  it("names outside WinAnsi WITHOUT the Unicode font: never throw, /V exact, appearance folded, affected fields reported", async () => {
    const name = "Łukasz Nguyễn 日本";
    const state = misdState((p) => setAnswer(p, S02, { ___ivn_4: name }));
    const { values } = resolveDocumentValues(app, state, { globalTemplateId: "2*writable" });
    expect(values["Full_Name"]).toBe(name);
    const e = index["misdemeanor"]!;
    const { bytes, fallbacks } = await fillPetitionDocumentWithReport(templateBytes(e), e, values);
    expect(fallbacks).toEqual([{ field: "Full_Name", characters: ["Ł", "ễ", "日", "本"] }]);
    expect(appearanceFallbacks(values)).toEqual(fallbacks);
    const ws = (await widgets(bytes)).filter((w) => w.name === "Full_Name");
    expect(ws.length).toBeGreaterThan(1);
    for (const w of ws) {
      expect(w.v).toBe(name);
      expect(w.ap).toContain("(Lukasz Nguyen ??)Tj");
    }
    const preview = await flattenPreviewWithReport(templateBytes(e), e, resolveDocumentValues(app, state, { globalTemplateId: "2" }).values);
    expect(preview.fallbacks).toEqual(fallbacks);
    expect(pdftotext(preview.bytes)).toContain("Lukasz Nguyen ??");
    // What poppler shows when it regenerates the appearance from /V (NeedAppearances): recorded, not asserted as correct.
    console.log(`poppler (${poppler}) shows the name as: ${JSON.stringify(pdftotext(bytes).split("\n").find((l) => l.includes("ukasz"))?.trim())}`);
  });

  it("names outside WinAnsi WITH the Unicode font: the name comes out intact (finals, previews); only CJK is folded", async () => {
    const name = "Łukasz Nguyễn 日本";
    const unicodeFont = new Uint8Array(readFileSync(join(root, "templates/fonts/NotoSans-Regular.ttf")));
    const state = misdState((p) => setAnswer(p, S02, { ___ivn_4: name }));
    const { values } = resolveDocumentValues(app, state, { globalTemplateId: "2*writable" });
    expect(needsUnicodeFont(values)).toBe(true);
    const e = index["misdemeanor"]!;
    const { bytes, fallbacks } = await fillPetitionDocumentWithReport(templateBytes(e), e, values, { unicodeFont });
    expect(fallbacks).toEqual([{ field: "Full_Name", characters: ["日", "本"] }]);
    const text = pdftotext(bytes);
    expect(text).toContain("Łukasz Nguyễn");
    expect(text).not.toContain("Lukasz");
    // Only the Full_Name widgets change: their /DA names the embedded font, registered in the AcroForm /DR.
    const doc = await PDFDocument.load(bytes);
    const acro = doc.catalog.lookup(PDFName.of("AcroForm"), PDFDict);
    expect(acro.lookup(PDFName.of("DR"), PDFDict).lookup(PDFName.of("Font"), PDFDict).get(PDFName.of(UNICODE_FONT_NAME))).toBeDefined();
    const plain = await widgets(await fillPetitionDocument(templateBytes(e), e, values));
    const withFont = await widgets(bytes);
    for (let i = 0; i < plain.length; i++) {
      if (plain[i]!.name === "Full_Name") {
        expect(withFont[i]!.v).toBe(name);
        expect(withFont[i]!.ap).toContain(`/${UNICODE_FONT_NAME} 12 Tf`);
      } else {
        expect(withFont[i], plain[i]!.name).toEqual(plain[i]);
      }
    }
    for (const ref of acro.lookup(PDFName.of("Fields"), PDFArray).asArray()) {
      const d = doc.context.lookup(ref, PDFDict);
      const da = (d.get(PDFName.of("DA")) as PDFString | undefined)?.decodeText() ?? "";
      expect(da.includes(UNICODE_FONT_NAME)).toBe((d.get(PDFName.of("T")) as PDFString).decodeText() === "Full_Name");
    }
    const preview = await flattenPreviewWithReport(templateBytes(e), e, resolveDocumentValues(app, state, { globalTemplateId: "2" }).values, { unicodeFont });
    expect(pdftotext(preview.bytes)).toContain("Łukasz Nguyễn ??");
    console.log(`Unicode font: ${unicodeFont.length} bytes; final grows by ${bytes.length - (await fillPetitionDocument(templateBytes(e), e, values)).length} bytes (subset)`);
  });

  it("the Unicode font file is Noto Sans Regular with its OFL licence beside it", () => {
    const ttf = readFileSync(join(root, "templates/fonts/NotoSans-Regular.ttf"));
    expect(createHash("sha256").update(ttf).digest("hex")).toBe("fe8c022f48d8dd29f17b744d16f9346f4357e16f7d4f7be58b000ae7c291b614");
    expect(readFileSync(join(root, "templates/fonts/OFL.txt"), "utf8")).toContain("SIL Open Font License");
  });

  it("the Unicode font changes nothing when every value is WinAnsi (samples stay byte for byte)", async () => {
    const unicodeFont = new Uint8Array(readFileSync(join(root, "templates/fonts/NotoSans-Regular.ttf")));
    const { values } = resolveDocumentValues(app, misdState(), { globalTemplateId: "2*writable" });
    expect(needsUnicodeFont(values)).toBe(false);
    const e = index["misdemeanor"]!;
    const a = await fillPetitionDocument(templateBytes(e), e, values);
    const b = await fillPetitionDocument(templateBytes(e), e, values, { unicodeFont });
    expect(Buffer.from(b).equals(Buffer.from(a))).toBe(true);
  });

  it("D2: two petitions in one session; the second final uses the second item's answers and the shared personal information", () => {
    const p = JSON.parse(readFileSync(join(liveDir, "D2_misd_second_petition__2writable.path.json"), "utf8")) as { path: Path };
    const state = replay(p.path);
    expect(state.screen).toBe("S75");
    expect(state.items).toHaveLength(1); // the first (non-conviction) petition, committed
    expect(state.items[0]!["___ivn_121"]).toBe("[V121]");
    const { values } = resolveDocumentValues(app, state, { globalTemplateId: "2*writable" });
    expect(values["M_Case_Number"]).toBe("[V87b]");
    expect(values["M_Agencies*t*182674"]).toBe("[V168b]");
    expect(values["M_Agencies*t*182678"]).toBe("7");
    expect(values["Full_Name"]).toBe("[V4]");
    expect(values["Attorney_Name_Address_Phone"]).toBe("[V196]");
    expect(Object.values(values).some((v) => typeof v === "string" && /\[V(121|123|124|170|52\d)\]/.test(v))).toBe(false);
  });

  it("a second petition fills from ITS answers plus the shared personal information", async () => {
    // Pass 1: the misdemeanor final (S75), committed by continuing to the review screen.
    let state = misdState();
    const r = submit(app, state, { ___ivn_28: true });
    if (!r.ok) throw new Error("S75 rejected");
    state = r.state;
    expect(state.screen).toBe("S47");
    // Pass 2: the felony path's loop steps with different case answers.
    state = loopAdd(app, state);
    const felony = JSON.parse(readFileSync(join(samplesDir, "variant_Felony_no_pardon_classD.path.json"), "utf8")) as { path: Path };
    const loopSteps = felony.path.filter(([b]) => isInLoop(app, app.screenByBlock[b]!.id));
    for (const [block, answer] of loopSteps) {
      const changed: Answers = {};
      for (const [k, v] of Object.entries(answer ?? {})) changed[k] = typeof v === "string" && /^\[V/.test(v) ? `${v}#2` : v;
      state = applyStep(app, state, block, changed);
    }
    expect(state.screen).toBe("S53");
    const offered = attachments(app, state).find((a) => a.globalTemplateId === "18*writable")!;
    expect(offered.filename).toBe("[V4] -[V22]#2  -Felony-Conviction-Petition (6-23)");
    const { values } = resolveDocumentValues(app, state, offered);
    expect(values["F_Case_Number"]).toBe("[V22]#2");
    expect(values["F_Rehab_in_Prison"]).toBe("[V68]#2");
    expect(values["Full_Name"]).toBe("[V4]");
    expect(values["SSN"]).toBe("[V9]");
    expect(values["F_Single_(1)(d) is true*t*182741"]).toBe(true);
    // The first petition is still available from its committed item.
    const first = resolveDocumentValues(app, state, { globalTemplateId: "2*writable" }, { item: state.items[0]! }).values;
    expect(first["M_Case_Number"]).toBe("[V87]");
    expect(first["M_Void&Sael is true*t*182682"]).toBe(true);
  });

  it("answers left over from a route the user backed out of do not reach the document", () => {
    // Felony: answer the listed-offense route (On_List = Yes, more than one, single incident = No), then go back to the
    // pardon screen and answer Yes. The stale "single incident = No" must not tick the (1)(d) multiple box.
    const listed = JSON.parse(readFileSync(join(samplesDir, "variant_Felony_listed_multiple_separate.path.json"), "utf8")) as { path: Path };
    let state = replay(listed.path);
    expect(state.screen).toBe("S53");
    const pardonStep = state.history.indexOf("S26");
    state = { ...state, screen: "S26", history: state.history.slice(0, pardonStep) };
    const r = submit(app, state, { ___ivn_6b93e2174bce45228f9318483dc47f7d: true });
    if (!r.ok) throw new Error("rejected");
    state = r.state;
    for (const [block, answer] of listed.path.slice(listed.path.findIndex(([b]) => b === "1571066"))) state = applyStep(app, state, block, answer);
    expect(state.screen).toBe("S53");
    expect(state.draftItem!.answers["___ivn_90add5f3c252404f9e36ed6f2559b694"]).toBe(false); // still in the draft
    const { values } = resolveDocumentValues(app, state, { globalTemplateId: "18*writable" });
    expect(values["F_Pardon is true"]).toBe(true);
    expect(values["F_Multiple_(1)(d) is true*t*182977"]).toBe(false);
    expect(values["F_Rehab_in_Prison"]).toBe("");
  });
});
