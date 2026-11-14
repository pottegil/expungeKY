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
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { attachments, isInLoop, loopAdd, start, submit } from "../src/engine/index.ts";
import type { Answers, App, State } from "../src/engine/index.ts";
import constants from "../src/pdf/petition/constants.json" with { type: "json" };
import {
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
const samples = [...sampleMap.values()].sort((a, b) => (a.file < b.file ? -1 : 1));

// ---- helpers ----------------------------------------------------------------------------------------------------------

function replay(path: Path): State {
  let state = start(app);
  for (const [block, answer] of path) state = applyStep(app, state, block, answer);
  return state;
}
const sampleBytes = (file: string) => new Uint8Array(readFileSync(join(samplesDir, file)));
const sampleText = (file: string) => readFileSync(join(samplesDir, `${file}.txt`), "utf8");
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
  it("covers all 31 captured PDFs: 24 finals, 7 flattened (6 previews + Sample_Petition)", async () => {
    const pdfs = readdirSync(samplesDir).filter((f) => f.endsWith(".pdf")).sort();
    expect(samples.map((s) => s.file)).toEqual(pdfs);
    expect(samples.filter((s) => s.writable)).toHaveLength(24);
    expect(samples.filter((s) => !s.writable)).toHaveLength(7);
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

describe.each(samples.filter((s) => s.writable).map((s) => [s.file, s] as const))("final %s", (_f, s) => {
  it("engine offers it; every widget's value and state, every appearance, pages and pdftotext equal the capture", async () => {
    const { bytes } = await build(s, s.paths[0]!);
    const want = await widgets(sampleBytes(s.file));
    const got = await widgets(bytes);
    expect(got.map((w) => [w.name, w.type, w.page])).toEqual(want.map((w) => [w.name, w.type, w.page]));
    for (let i = 0; i < want.length; i++) {
      const label = `${s.file} widget ${i} ${want[i]!.name}`;
      expect(got[i]!.v, label).toBe(want[i]!.v);
      expect(got[i]!.as, label).toBe(want[i]!.as);
      expect(got[i]!.ap, label).toBe(want[i]!.ap);
    }
    expect(await pageGeometry(bytes)).toEqual(await pageGeometry(sampleBytes(s.file)));
    expect(pdftotext(bytes)).toBe(sampleText(s.file));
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

describe.each(samples.filter((s) => !s.writable).map((s) => [s.file, s] as const))("flattened %s", (_f, s) => {
  it("engine offers it; same pages; same words as the capture except the listed differences", async () => {
    const expected = previewDiffs[s.file] ?? { missing: [], extra: [], reason: "" };
    for (const path of s.paths) {
      const { bytes } = await build(s, path);
      expect(await pageGeometry(bytes)).toEqual(await pageGeometry(sampleBytes(s.file)));
      expect(await widgets(bytes)).toEqual([]);
      const diff = wordDiff(sampleText(s.file), pdftotext(bytes));
      if (process.env["PRINT_PREVIEW_DIFFS"]) console.log(s.file, JSON.stringify(diff));
      expect({ missing: diff.missing, extra: diff.extra }).toEqual({ missing: expected.missing, extra: expected.extra });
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
      ["felony", "in-forma-pauperis", "misdemeanor", "misdemeanor-addendum", "non-conviction", "non-conviction-addendum", "redocket", "sample-petition"],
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
    // Nothing printed from a capture: an empty fill of a fillable template has no field text at all.
    if (e.kind === "fillable") {
      const text = pdftotext(await fillPetitionDocument(bytes, e, {}));
      expect(text).not.toMatch(/\[V[0-9a-f]+\]|✓/);
    } else {
      expect(pdftotext(bytes)).not.toMatch(/\[V[0-9a-f]+\]|ATTORNEY:/);
    }
  });

  it("every captured final of a form has the identical field set (verified by the build) and the index records it", () => {
    expect(index["felony"]!.sameAs).toHaveLength(6);
    expect(index["misdemeanor"]!.sameAs).toHaveLength(5);
    expect(index["non-conviction"]!.sameAs).toHaveLength(6);
  });
});

// ---- mapping ------------------------------------------------------------------------------------------------------------

describe("mapping", () => {
  it("has exactly one rule for every named field of every template, and no rule for a field that does not exist", () => {
    for (const e of Object.values(index)) {
      const names = e.kind === "flat" ? [...new Set(e.slots!.map((s) => s.slot))] : [...new Set(e.fields.map((f) => f.name).filter((n) => n !== ""))];
      const rules = MAPPINGS[e.key]!.map((r) => r.field);
      expect(new Set(rules).size, `${e.key} duplicate rules`).toBe(rules.length);
      expect([...rules].sort(), e.key).toEqual([...names].sort());
    }
  });

  it("checkbox fields get check/never rules, text fields the others", () => {
    for (const e of Object.values(index)) {
      if (e.kind === "flat") continue;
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
    for (const gid of ["2*writable", "2", "10", "4*writable", "9*writable"]) {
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
    expect(values["Redocket_SeeBelowB*t*182734"]).toBe(constants.final["Redocket_SeeBelowB*t*182734"]);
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

  it("agencies of 250+ characters (the overflow notice threshold): no truncation, full text in /V and in the drawn appearance; See_Addendum/Left_Blank stay empty", async () => {
    const long = Array.from({ length: 25 }, (_, i) => `Agency${i + 1} (Dept. ${i + 1})`).join(", ");
    expect(long.length).toBeGreaterThan(450);
    expect(long.length).toBeLessThanOrEqual(600); // the screen's own limit
    const state = misdState((p) => setAnswer(p, "1571092", { ___ivn_168: long }));
    const { values } = resolveDocumentValues(app, state, { globalTemplateId: "2*writable" });
    expect(values["M_Agencies*t*182674"]).toBe(long);
    expect(values["M_Agencies*t*182678"]).toBe(String(long.length));
    expect(Object.keys(values).some((k) => /See_Addendum|Left_Blank/.test(k))).toBe(false);
    const e = index["misdemeanor"]!;
    const bytes = await fillPetitionDocument(templateBytes(e), e, values);
    const w = (await widgets(bytes)).find((w) => w.name === "M_Agencies*t*182674")!;
    expect(w.v).toBe(long);
    const shown = [...w.ap!.matchAll(/\(((?:[^()\\]|\\.)*)\)Tj/g)].map((m) => m[1]!.replace(/\\(.)/g, "$1")).join(" ");
    expect(shown.replace(/\s+/g, " ")).toBe(long.replace(/\s+/g, " "));
    for (const x of (await widgets(bytes)).filter((x) => /See_Addendum|Left_Blank/.test(x.name))) expect(x.v).toBeNull();
  });

  it("wrapLines never drops text and breaks over-long words between characters", () => {
    const measure = (t: string, s: number) => t.length * s * 0.5;
    expect(wrapLines("aaaa bbbb", 10, 25, measure)).toEqual(["aaaa", "bbbb"]);
    expect(wrapLines("abcdefghij", 10, 25, measure)).toEqual(["abcde", "fghij"]);
    expect(wrapLines("a  b\nc", 10, 100, measure)).toEqual(["a  b", "c"]);
  });

  it("names outside WinAnsi: never throw, /V exact, appearance folded, affected fields reported", async () => {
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
    const sp = index["sample-petition"]!;
    const sample = await flattenPreviewWithReport(templateBytes(sp), sp, resolveDocumentValues(app, state, { globalTemplateId: "10" }).values);
    expect(sample.fallbacks.map((f) => f.field)).toEqual(["Full_Name"]);
    // What poppler shows when it regenerates the appearance from /V (NeedAppearances): recorded, not asserted as correct.
    console.log(`poppler (${poppler}) shows the name as: ${JSON.stringify(pdftotext(bytes).split("\n").find((l) => l.includes("ukasz"))?.trim())}`);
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
