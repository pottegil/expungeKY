// Official-form mappings (src/pdf/petition/mappings/*): written generically over the registry OFFICIAL_MAPPINGS, so every flow
// added to it is covered. (a) coverage of the template's widgets by rules; (b) every recorded answer path of the flow resolves
// and fills; (c) the parsers and the county/state matching.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument, PDFName } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { loadPathSamples, loadPetitionApp, offeredTemplateKeys, replayPath } from "../scripts/lib/petition-samples.ts";
import { fillOfficialDocument, flattenOfficialPreview } from "../src/pdf/petition/fill-official.ts";
import { OFFICIAL_MAPPINGS } from "../src/pdf/petition/mappings/index.ts";
import { matchOption, parseCityStateZip, parsePhone, partOf } from "../src/pdf/petition/mappings/parse.ts";
import type { OfficialRule } from "../src/pdf/petition/mappings/types.ts";
import { collectFields, fieldFlags, inherited, textOf } from "../src/pdf/petition/official-fields.ts";
import type { OfficialTemplateIndex, OfficialWidget } from "../src/pdf/petition/official-templates.ts";
import { resolveOfficialFromAnswers, resolveOfficialValues } from "../src/pdf/petition/resolve-official.ts";
import constants from "../src/pdf/petition/constants.json" with { type: "json" };

const root = join(import.meta.dirname, "..");
const dir = join(root, "templates/petition/official");
const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")) as OfficialTemplateIndex;
const N = (s: string) => PDFName.of(s);
const keys = Object.keys(OFFICIAL_MAPPINGS);

const fieldsOfRule = (r: OfficialRule): string[] => (r.kind === "lines" ? r.fields : [r.field]);

describe("registry", () => {
  it("only registers built official templates", () => {
    for (const k of keys) expect(index[k], k).toBeDefined();
  });
});

describe.each(keys)("coverage: %s", (key) => {
  const entry = index[key]!;
  const rules = OFFICIAL_MAPPINGS[key]!;
  const byName = new Map<string, OfficialWidget[]>();
  for (const w of entry.widgets) byName.set(w.name, [...(byName.get(w.name) ?? []), w]);
  const rulesFor = (name: string) => rules.filter((r) => fieldsOfRule(r).includes(name));

  it("every widget name has a rule; several rules only when each has a `when`", () => {
    for (const name of byName.keys()) {
      const rs = rulesFor(name);
      expect(rs.length, `no rule for ${name}`).toBeGreaterThanOrEqual(1);
      if (rs.length > 1) for (const r of rs) expect("when" in r && r.when !== undefined, `${name}: several rules, one without when`).toBe(true);
    }
  });

  it("no rule names an unknown field, and every rule suits its field's type", () => {
    for (const r of rules) {
      for (const name of fieldsOfRule(r)) {
        const ws = byName.get(name);
        expect(ws, `unknown field ${name}`).toBeDefined();
        const types = new Set(ws!.map((w) => w.type));
        expect(types.size, name).toBe(1);
        const type = [...types][0]!;
        if (r.kind === "answer" || r.kind === "lines" || r.kind === "constant") expect(type, `${r.kind} ${name}`).toBe("text");
        if (r.kind === "choice" || r.kind === "freeText") expect(type, `${r.kind} ${name}`).toBe("combo");
        if (r.kind === "part") expect(["text", "combo"], name).toContain(type);
        if (r.kind === "check" || r.kind === "state") expect(type, `${r.kind} ${name}`).toBe("checkbox");
        if (r.kind === "check") expect(new Set(ws!.map((w) => w.onState)).size, `${name}: check on a multi-state group`).toBe(1);
      }
      if (r.kind === "lines") expect(r.fields[0]).toBe(r.field);
      if (r.kind === "constant") expect(r.source.length).toBeGreaterThan(5);
    }
  });

  it("a radio-style group: every on-state is a case of its state rule, or the rule is blank", () => {
    for (const [name, ws] of byName) {
      if (ws[0]!.type !== "checkbox" || new Set(ws.map((w) => w.onState)).size < 2) continue;
      for (const r of rulesFor(name)) {
        if (r.kind === "blank") continue;
        expect(r.kind, name).toBe("state");
        if (r.kind === "state") {
          const on = new Set(r.cases.map((c) => c.on));
          for (const w of ws) expect(on.has(w.onState!), `${name} state ${w.onState}`).toBe(true);
          for (const o of on) expect(ws.some((w) => w.onState === o), `${name}: case ${o} is not an on-state`).toBe(true);
        }
      }
    }
  });

  it("constants carry wording read from constants.json", () => {
    for (const r of rules) {
      if (r.kind !== "constant") continue;
      const m = /final\["(.+)"\]/.exec(r.source);
      if (m) expect(r.text).toBe((constants.final as Record<string, string>)[m[1]!]);
    }
  });
});

// ---- (b) recorded paths ------------------------------------------------------------------------------------------------

const app = loadPetitionApp();
const samples = loadPathSamples().map((s) => {
  const state = replayPath(app, s.path);
  return { ...s, state, offered: offeredTemplateKeys(app, state) };
});

describe.each(keys)("recorded paths: %s", (key) => {
  const entry = index[key]!;
  const bytes = new Uint8Array(readFileSync(join(dir, entry.file)));
  const mine = samples.filter((s) => s.offered.includes(key));

  it("the flow has recorded paths", () => {
    expect(mine.length).toBeGreaterThan(0);
  });

  it.each(mine.map((s) => [s.name, s] as const))("%s: resolves, fills and flattens", async (_n, s) => {
    const { values, notes } = resolveOfficialValues(app, s.state, key, entry);
    // notes and values never repeat an answer in a message: codes and field names only
    for (const n of notes) expect(Object.keys(n).sort()).toEqual(["field", "issue"]);
    const { bytes: final, report } = await fillOfficialDocument(bytes, entry, values);
    expect(report.overflow, "overflow for a recorded answer").toEqual([]);
    const doc = await PDFDocument.load(final, { updateMetadata: false });
    const { fields } = collectFields(doc);
    for (const f of fields) {
      const info = entry.widgets.filter((w) => w.name === f.name);
      if (info[0]!.type === "checkbox") {
        const on = f.widgets.filter((w) => w.dict.get(N("AS")) !== N("Off")).length;
        if (new Set(info.map((w) => w.onState)).size > 1) expect(on, `${f.name}: more than one widget on`).toBeLessThanOrEqual(1);
      } else if (info[0]!.type === "combo") {
        const v = inherited(f.dict, "V");
        if (v === undefined) continue;
        const exp = textOf(v)!;
        const free = (fieldFlags(f.dict) & (1 << 18)) !== 0;
        expect(free || info[0]!.options!.some(([e]) => e === exp), `${f.name}: /V is neither an option nor a free choice`).toBe(true);
      }
    }
    const flat = await flattenOfficialPreview(bytes, entry, values);
    expect(flat.report).toEqual(report);
  });

  it("is deterministic and depends only on the answers", async () => {
    const s = mine[0]!;
    const a = resolveOfficialValues(app, s.state, key, entry);
    const b = resolveOfficialValues(app, s.state, key, entry);
    expect(a).toEqual(b);
  });
});

// ---- (c) parsers and matching -----------------------------------------------------------------------------------------

describe("parseCityStateZip", () => {
  it("splits the usual forms", () => {
    expect(parseCityStateZip("Louisville, KY 40202")).toEqual({ city: "Louisville", state: "KY", zip: "40202" });
    expect(parseCityStateZip("  Bowling Green ,  Kentucky,  42101-1234 ")).toEqual({ city: "Bowling Green", state: "Kentucky", zip: "42101" });
    expect(parseCityStateZip("St. Matthews, Ky. 40207")).toEqual({ city: "St. Matthews", state: "Ky.", zip: "40207" });
  });
  it("is strict: anything else is null", () => {
    for (const t of ["Louisville Kentucky", "Louisville KY 40202", "Louisville, KY", "Louisville, 40202", "Louisville, KY 4020", "[V6]", "", "12345, KY 40202"]) {
      expect(parseCityStateZip(t), t).toBeNull();
    }
  });
});

describe("parsePhone", () => {
  it("accepts ten digits with punctuation and a leading 1", () => {
    expect(parsePhone("(502) 555-1234")).toEqual({ area: "502", rest: "555-1234" });
    expect(parsePhone("502.555.1234")).toEqual({ area: "502", rest: "555-1234" });
    expect(parsePhone("1-502-555-1234")).toEqual({ area: "502", rest: "555-1234" });
    expect(parsePhone("+1 502 555 1234")).toEqual({ area: "502", rest: "555-1234" });
  });
  it("rejects anything else", () => {
    for (const t of ["555-1234", "502-555-1234 ext 5", "call me", "", "[V7]", "50255512345", "2-502-555-1234"]) expect(parsePhone(t), t).toBeNull();
  });
});

describe("partOf: failure sends the whole answer to the fallback part", () => {
  it("city / state / zip", () => {
    expect(partOf("city", "Louisville Kentucky")).toEqual({ text: "Louisville Kentucky", parsed: false });
    expect(partOf("stateCode", "Louisville Kentucky")).toEqual({ text: "", parsed: false });
    expect(partOf("zip", "Louisville Kentucky")).toEqual({ text: "", parsed: false });
    expect(partOf("stateCode", "Louisville, KY 40202")).toEqual({ text: "KY", parsed: true });
    expect(partOf("zip", "Louisville, KY 40202")).toEqual({ text: "40202", parsed: true });
  });
  it("phone", () => {
    expect(partOf("areaCode", "555-1234")).toEqual({ text: "", parsed: false });
    expect(partOf("phoneRest", " 555-1234 ")).toEqual({ text: "555-1234", parsed: false });
    expect(partOf("areaCode", "(502) 555-1234")).toEqual({ text: "502", parsed: true });
    expect(partOf("phoneRest", "(502) 555-1234")).toEqual({ text: "555-1234", parsed: true });
  });
});

describe("matchOption", () => {
  const counties: [string, string][] = [["000", " "], ["001", "Adair"], ["055", "McCracken"], ["060", "Boyd"], ["056", "Jefferson"]];
  it("county: case, spacing and a trailing County/Co/Co. are ignored", () => {
    for (const t of ["adair", " ADAIR ", "Adair County", "Adair county", "adair co", "Adair Co.", "Mc Cracken", "mccracken county", "Boyd Co"]) {
      expect(matchOption("county", t, counties), t).not.toBeNull();
    }
    expect(matchOption("county", "Mc Cracken", counties)).toEqual(["055", "McCracken"]);
    expect(matchOption("county", "Adair", counties)).toEqual(["001", "Adair"]);
  });
  it("county: no match, empty, and the blank option never match", () => {
    for (const t of ["Adare", "", "   ", "County", "[V123]", "000"]) expect(matchOption("county", t, counties), t).toBeNull();
  });
  const states: [string, string][] = [[" ", " "], ["KY", "KENTUCKY"], ["MA", "Massachusettes"], ["NY", "New York"]];
  it("state: two-letter code or name, any case; the form's Massachusettes typo does not hide the right spelling", () => {
    expect(matchOption("state", "ky", states)).toEqual(["KY", "KENTUCKY"]);
    expect(matchOption("state", "Ky.", states)).toEqual(["KY", "KENTUCKY"]);
    expect(matchOption("state", "Kentucky", states)).toEqual(["KY", "KENTUCKY"]);
    expect(matchOption("state", "new york", states)).toEqual(["NY", "New York"]);
    expect(matchOption("state", "Massachusetts", states)).toEqual(["MA", "Massachusettes"]);
    expect(matchOption("state", "Atlantis", states)).toBeNull();
    expect(matchOption("state", "", states)).toBeNull();
  });
});

// ---- resolver behaviour on explicit answers (non-conviction, the reference mapping) ------------------------------------------

describe("resolveOfficialFromAnswers (non-conviction)", () => {
  const entry = index["non-conviction"]!;
  const rules = OFFICIAL_MAPPINGS["non-conviction"]!;
  const resolve = (globals: Record<string, unknown>, item: Record<string, unknown> | null, shortcuts = app.content.shortcuts) =>
    resolveOfficialFromAnswers(rules, entry, { globals: globals as never, item: item as never }, shortcuts);

  it("splits phone and address-independent parts; matches the county; notes carry no text", () => {
    const r = resolve({ ___ivn_7: "(502) 555-1234", ___ivn_4: "Pat Doe" }, { ___ivn_123: "jefferson county" });
    expect(r.values["P.area"]).toEqual({ kind: "text", text: "502" });
    expect(r.values["O.phone number"]).toEqual({ kind: "text", text: "555-1234" });
    expect(r.values["P.NAME"]).toEqual({ kind: "text", text: "Pat Doe" });
    expect(r.values["P.County"]).toEqual({ kind: "choice", export: "056", display: "Jefferson" });
    expect(r.notes).toEqual([]);
  });

  it("an unsplittable phone goes whole into the number box; an unknown county is free text; both are noted", () => {
    const r = resolve({ ___ivn_7: "555-1234" }, { ___ivn_123: "Atlantis" });
    expect(r.values["P.area"]).toBeUndefined();
    expect(r.values["P.phone number"]).toEqual({ kind: "text", text: "555-1234" });
    expect(r.values["P.County"]).toEqual({ kind: "freeChoice", text: "Atlantis" });
    expect(r.notes).toContainEqual({ field: "P.area", issue: "part-unparsed" });
    expect(r.notes).toContainEqual({ field: "P.County", issue: "choice-unmatched" });
    expect(JSON.stringify(r.notes)).not.toContain("Atlantis");
  });

  it("the ground boxes follow the resolution type", () => {
    const acq = resolve({}, { ___ivn_261: "Acquittal", ___ivn_550: "No" });
    expect(acq.values["P.check acquitted charges"]).toEqual({ kind: "check", on: true });
    expect(acq.values["P.check chgs dismissed"]).toBeUndefined();
    const gj = resolve({}, { ___ivn_261: "Ref_GJ", ___ivn_292: true });
    expect(gj.values["P.check no current chg"]).toEqual({ kind: "check", on: true });
    expect(Object.keys(gj.values).filter((k) => k.startsWith("O.check"))).toEqual([]);
  });

  it("agencies: the list when short, SEE ADDENDUM on both forms when 250+ characters", () => {
    const short = resolve({}, { ___ivn_170: "Sheriff, 1 Main St" });
    expect(short.values["P.multiple agencies"]).toEqual({ kind: "text", text: "Sheriff, 1 Main St" });
    expect(short.values["O.requiring expungement"]).toEqual({ kind: "text", text: "Sheriff, 1 Main St" });
    const long = resolve({}, { ___ivn_170: "x".repeat(260) });
    expect(long.values["P.multiple agencies"]).toEqual({ kind: "text", text: "SEE ADDENDUM" });
    expect(long.values["O.requiring expungement"]).toEqual({ kind: "text", text: "SEE ADDENDUM" });
  });
});
