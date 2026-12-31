// The court-form decisions of 2026-12-30 (decisions/12-decisions-2026-12-30.md): charge order, comma-less addresses, the sample
// petition on the official form, the re-docket form, the fee-waiver caption and the installment plan request.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadPetitionApp, replayPath, type Path } from "../scripts/lib/petition-samples.ts";
import { attachments } from "../src/engine/index.ts";
import type { Answers, State } from "../src/engine/index.ts";
import constants from "../src/pdf/petition/constants.json" with { type: "json" };
import { fillPetitionDocument, resolveDocumentValues } from "../src/pdf/petition/fill.ts";
import { flattenOfficialPreview } from "../src/pdf/petition/fill-official.ts";
import { OFFICIAL_MAPPINGS } from "../src/pdf/petition/mappings/index.ts";
import { parseCityStateZip, partOf } from "../src/pdf/petition/mappings/parse.ts";
import { F, M, NC } from "../src/pdf/petition/mappings/vars.ts";
import type { OfficialTemplateIndex } from "../src/pdf/petition/official-templates.ts";
import { resolveOfficialFromAnswers, resolveOfficialValues } from "../src/pdf/petition/resolve-official.ts";
import type { PetitionTemplateIndex } from "../src/pdf/petition/templates.ts";
import { SAMPLE_FORM, templateKeyFor } from "../src/pdf/petition/templates.ts";
import { officialValues } from "./helpers/official-pdf.ts";
import { pageGeometry, pdftotext, widgets } from "./helpers/pdf.ts";

const root = resolve(import.meta.dirname, "..");
const official = JSON.parse(readFileSync(join(root, "templates/petition/official/index.json"), "utf8")) as OfficialTemplateIndex;
const old = JSON.parse(readFileSync(join(root, "templates/petition/index.json"), "utf8")) as PetitionTemplateIndex;
const app = loadPetitionApp();
const states = official["misdemeanor"]!.widgets.find((w) => w.name === "P.Def.Address.State")!.options!;
const fixture = (name: string) => (JSON.parse(readFileSync(join(root, "tests/fixtures/petition-official", name), "utf8")) as { path: Path }).path;

const resolveForm = (key: string, globals: Answers, item: Answers | null) =>
  resolveOfficialFromAnswers(OFFICIAL_MAPPINGS[key]!, official[key]!, { globals, item }, app.content.shortcuts);
const textOfValue = (v: unknown) => (v as { text?: string } | undefined)?.text;

// ---- charge order -------------------------------------------------------------------------------------------------------

describe("charges go down the left column, then down the right (M-7)", () => {
  const grids: [string, string, readonly string[], Answers][] = [
    ["felony", "P", F.CHARGES, {}],
    ["felony", "O", F.CHARGES, {}],
    ["felony", "P", F.LOWER_CT_CHARGES, { ___ivn_44: "F Lower Court Yes" }],
    ["felony", "O", F.LOWER_CT_CHARGES, { ___ivn_44: "F Lower Court Yes" }],
    ["misdemeanor", "P", M.CHARGES, {}],
    ["misdemeanor", "O", M.CHARGES, {}],
    ["non-conviction", "P", NC.CHARGES, {}],
    ["non-conviction", "O", NC.CHARGES, {}],
  ];
  it.each(grids)("%s %s %#: by the widget rectangles", (key, form, vars, extra) => {
    const item: Answers = { ...extra };
    vars.forEach((v, i) => (item[v] = `charge number ${i + 1}`));
    const { values } = resolveForm(key, {}, item);
    const rects = vars.map((_v, i) => {
      const names = Object.keys(values).filter((n) => n.startsWith(`${form}.`) && textOfValue(values[n]) === `charge number ${i + 1}`);
      expect(names, `charge ${i + 1}`).toHaveLength(1);
      return official[key]!.widgets.find((w) => w.name === names[0])!.rect;
    });
    for (let row = 0; row < 3; row++) {
      const left = rects[row]!;
      const right = rects[row + 3]!;
      expect(Math.abs(left[1] - right[1]), `row ${row + 1} level`).toBeLessThan(2);
      expect(left[2], "left of the right column").toBeLessThan(right[0]);
      expect(Math.abs(left[0] - rects[0]![0])).toBeLessThan(2);
      expect(Math.abs(right[0] - rects[3]![0])).toBeLessThan(2);
      if (row > 0) expect(left[1], "below the previous row").toBeLessThan(rects[row - 1]![1] - 5);
    }
  });
});

// ---- City / State / Zip ---------------------------------------------------------------------------------------------------

describe("City, State Zip without a comma (M-5)", () => {
  it.each([
    ["Louisville KY 40202", "Louisville", "KY", "40202"],
    ["louisville ky 40202", "louisville", "ky", "40202"],
    ["  Louisville    KY    40202  ", "Louisville", "KY", "40202"],
    ["Louisville KY 40202.", "Louisville", "KY", "40202"],
    ["Louisville Ky. 40202", "Louisville", "Ky.", "40202"],
    ["Louisville KY, 40202", "Louisville", "KY", "40202"],
    ["Louisville, Kentucky 40202-1234", "Louisville", "Kentucky", "40202"],
    ["Bowling Green Kentucky 42101-1234", "Bowling Green", "Kentucky", "42101"],
    ["Las Cruces New Mexico 88001", "Las Cruces", "New Mexico", "88001"],
    ["Charleston West Virginia 25301", "Charleston", "West Virginia", "25301"],
    ["Washington Court House, OH 43160", "Washington Court House", "OH", "43160"],
    ["Washington Court House OH 43160", "Washington Court House", "OH", "43160"],
    ["Kansas City, MO 64101", "Kansas City", "MO", "64101"],
    ["Kansas City Missouri 64101", "Kansas City", "Missouri", "64101"],
    ["New York, NY 10001", "New York", "NY", "10001"],
    ["New York New York 10001", "New York", "New York", "10001"],
    ["Washington DC 20001", "Washington", "DC", "20001"],
    ["Boston Massachusetts 02108", "Boston", "Massachusetts", "02108"],
  ])("%j", (text, city, state, zip) => {
    expect(parseCityStateZip(text, states)).toEqual({ city, state, zip });
  });

  it.each([
    "Louisville Kentucky",
    "Louisville KY",
    "Louisville 40202",
    "Louisville ZZ 40202",
    "Louisville Kentuckee 40202",
    "KY 40202",
    "New York 10001",
    "West Virginia 25301",
    "123 Main St Louisville KY 40202",
    "Apt 4, Louisville KY 40202",
    "Louisville KY 4020",
    "",
  ])("%j is not split", (text) => {
    expect(parseCityStateZip(text, states)).toBeNull();
    expect(partOf("city", text, states)).toEqual({ text: text.trim(), parsed: false });
    expect(partOf("zip", text, states)).toEqual({ text: "", parsed: false });
  });

  it("without the list of states nothing is split that has no comma", () => {
    expect(parseCityStateZip("Louisville KY 40202")).toBeNull();
  });

  it("the misdemeanor petition and order get city, listed state and ZIP from a comma-less answer", () => {
    const { values, notes } = resolveForm("misdemeanor", { ___ivn_6: "Las Cruces New Mexico 88001" }, null);
    for (const p of ["P", "O"]) {
      expect(textOfValue(values[`${p}.Def.Address.City`])).toBe("Las Cruces");
      expect(values[`${p}.Def.Address.State`]).toEqual({ kind: "choice", export: "NM", display: "New Mexico" });
      expect(textOfValue(values[`${p}.Def.Address.Zip`])).toBe("88001");
    }
    expect(notes).toEqual([]);
  });
});

// ---- installment plan ----------------------------------------------------------------------------------------------------

describe("installment plan request (F-1)", () => {
  const plan = (extra: Answers) => resolveForm("felony", {}, { x_installment_plan: true, ...extra }).values;
  const only = (values: ReturnType<typeof plan>) => Object.fromEntries(Object.entries(values).filter(([k]) => /^[PO]\.(57|58|59|60)$/.test(k) && k.startsWith("P.")));

  it.each([
    ["weekly", "1", "weekly"],
    ["every_other_week", "2", "every other week"],
    ["twice_per_month", "3", "twice per month"],
    ["monthly", "4 ", "monthly"],
    ["other", "5", "other"],
  ])("%s selects on-state %j, the box just before the word %j", async (frequency, state, label) => {
    const values = plan({ x_installment_amount: "25", x_installment_frequency: frequency, x_installment_other: "every payday" });
    expect(values["P.57"]).toEqual({ kind: "check", on: true });
    expect(values["P.59"]).toEqual({ kind: "state", state });
    expect(textOfValue(values["P.58"])).toBe("25");
    expect(textOfValue(values["P.60"])).toBe(frequency === "other" ? "every payday" : undefined);

    // by geometry: the first printed word right of the chosen widget, on its line, starts the label
    const entry = official["felony"]!;
    const w = entry.widgets.find((x) => x.name === "P.59" && x.onState === state)!;
    const blank = new Uint8Array(readFileSync(join(root, "templates/petition/official", entry.file)));
    const height = entry.pageSizes[w.page]!.height;
    const words = pageWords(blank, w.page)
      .filter((word) => word.x >= w.rect[2] - 1 && Math.abs(height - word.y - (w.rect[1] + w.rect[3]) / 2) < 7)
      .sort((a, b) => a.x - b.x);
    expect(words.slice(0, label.split(" ").length).map((x) => x.text.toLowerCase().replace(/[^a-z]/g, "")).join(" ")).toBe(label);
  });

  it.each(["25", "$25", " $ 25.00 "])("amount %j is printed without the form's own dollar sign", (amount) => {
    expect(textOfValue(plan({ x_installment_amount: amount })["P.58"])).toBe(amount.includes(".") ? "25.00" : "25");
  });

  it("plan No or unanswered: all four stay blank, whatever stale answers say", () => {
    for (const plan of [false, undefined]) {
      const item: Answers = { x_installment_amount: "25", x_installment_frequency: "other", x_installment_other: "x" };
      if (plan !== undefined) item["x_installment_plan"] = plan;
      expect(only(resolveForm("felony", {}, item).values)).toEqual({});
    }
  });

  it("the order's installment section stays blank", () => {
    const { values } = resolveForm("felony", {}, { x_installment_plan: true, x_installment_amount: "25", x_installment_frequency: "monthly" });
    expect(Object.keys(values).filter((k) => /^O\.(49|5\d|6\d|7[012])$/.test(k))).toEqual([]);
  });
});

function pageWords(bytes: Uint8Array, page: number): { x: number; y: number; text: string }[] {
  const out = pdftotextBbox(bytes, page);
  return [...out.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="[\d.]+" yMax="([\d.]+)">(.*?)<\/word>/g)].map((m) => ({ x: Number(m[1]), y: (Number(m[2]) + Number(m[3])) / 2, text: m[4]! }));
}
function pdftotextBbox(bytes: Uint8Array, page: number): string {
  return execFileSync("pdftotext", ["-bbox", "-f", String(page + 1), "-l", String(page + 1), "-", "-"], { input: bytes, encoding: "utf8" });
}

// ---- fee waiver caption ----------------------------------------------------------------------------------------------------

describe("fee waiver caption (IFP-1)", () => {
  const entry = official["in-forma-pauperis"]!;
  const items: Record<string, Answers> = {
    Felony: { ___ivn_16: "Felony", [F.CASE_NUMBER]: "20-CR-001", [F.COURT]: "CIRCUIT", [F.COUNTY]: "jefferson county", [F.DIVISION]: "4" },
    Misdemeanor: { ___ivn_16: "Misdemeanor", [M.CASE_NUMBER]: "20-M-002", [M.COURT]: "DISTRICT", [M.COUNTY]: "Jeffersn", [M.DIVISION]: "2" },
    "Non Conviction": { ___ivn_16: "Non Conviction", [NC.CASE_NO]: "20-F-003", [NC.COURT]: "DISTRICT", [NC.COUNTY]: "Fayette", [NC.DIVISION]: "1" },
  };
  const session = (list: Answers[]): State => ({ screen: "S73", globals: {}, items: list, draftItem: null, history: [], ended: false });
  const caption = (list: Answers[]) => {
    const { values } = resolveOfficialValues(app, session(list), "in-forma-pauperis", entry);
    return ["F.Case Number", "F.Court", "F.County Dropdown", "F.Division"].map((f) => values[f]);
  };

  it("one felony, misdemeanor or non-conviction petition fills all four boxes", () => {
    const t = (text: string) => ({ kind: "text", text });
    expect(caption([items["Felony"]!])).toEqual([t("20-CR-001"), t("CIRCUIT"), { kind: "choice", export: "Jefferson", display: "Jefferson" }, t("4")]);
    expect(caption([items["Misdemeanor"]!])).toEqual([t("20-M-002"), t("DISTRICT"), { kind: "freeChoice", text: "Jeffersn" }, t("2")]);
    expect(caption([items["Non Conviction"]!])).toEqual([t("20-F-003"), t("DISTRICT"), { kind: "choice", export: "Fayette", display: "Fayette" }, t("1")]);
  });

  it("none, or two or more: left blank for the user", () => {
    expect(caption([])).toEqual([undefined, undefined, undefined, undefined]);
    expect(caption([items["Felony"]!, items["Misdemeanor"]!])).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("a recorded one-petition session: the caption is on pages 1 and 3", () => {
    const state = replayPath(app, fixture("realistic-ifp.json"));
    const { values } = resolveOfficialValues(app, state, "in-forma-pauperis", entry);
    expect(textOfValue(values["F.Case Number"])).toBe("20-CR-001234");
    expect(entry.widgets.filter((w) => w.name === "F.Case Number").map((w) => w.page)).toEqual([0, 2]);
  });
});

// ---- sample petition -------------------------------------------------------------------------------------------------------

describe("sample petition on the official form (X-6)", () => {
  const manifest = JSON.parse(readFileSync(join(root, "docs/04-petition-app/generated-samples/manifest.json"), "utf8")) as Record<string, { path: Path }>;

  it("is the official misdemeanor petition and order: personal information only, no watermark, not fillable", async () => {
    const state = replayPath(app, manifest["10"]!.path);
    const offered = attachments(app, state).find((a) => a.globalTemplateId === "10")!;
    expect(offered.filename).toBeTruthy();
    expect(templateKeyFor("10")).toBe("sample-petition");
    expect(SAMPLE_FORM["sample-petition"]).toBe("misdemeanor");
    const entry = official["misdemeanor"]!;
    const { values } = resolveOfficialValues(app, state, "misdemeanor", entry, { item: null });
    expect(Object.keys(values).every((k) => /^[PO]\.Def\./.test(k))).toBe(true);
    const bytes = new Uint8Array(readFileSync(join(root, "templates/petition/official", entry.file)));
    const out = await flattenOfficialPreview(bytes, entry, values);
    expect((await pageGeometry(out.bytes)).length).toBe(4);
    expect(await widgets(out.bytes)).toEqual([]);
    expect((await officialValues(out.bytes)).size).toBe(0);
    const text = pdftotext(out.bytes);
    for (const v of ["[V4]", "[V5]", "[V8]", "[V9]"]) expect(text).toContain(v);
    expect(text).not.toContain("SAMPLE");
    expect(old["sample-petition"]).toBeUndefined();
  });
});

// ---- re-docket form ----------------------------------------------------------------------------------------------------------

describe("re-docket form (X-1, X-3)", () => {
  const entry = old["redocket"]!;
  const state = replayPath(app, fixture("redocket-session.json"));
  const values = () => resolveDocumentValues(app, state, { globalTemplateId: "4*writable" }, { states }).values;

  it("the session ends on the screen offering it; City and Zip are split", () => {
    expect(attachments(app, state).map((a) => a.globalTemplateId)).toEqual(["4*writable"]);
    expect(values()["City__State__Zip_Code"]).toBe("Bowling Green, Kentucky");
    expect(values()["Zip"]).toBe("42101");
  });

  it("an address that cannot be split stays whole on the City line", () => {
    const s = { ...state, globals: { ...state.globals, ___ivn_6: "Louisville Kentucky" } };
    const v = resolveDocumentValues(app, s, { globalTemplateId: "4*writable" }, { states }).values;
    expect(v["City__State__Zip_Code"]).toBe("Louisville Kentucky");
    expect(v["Zip"]).toBe("");
  });

  it("no question marks; the label and the lawyer's answer are whole, a long answer on two readable lines", async () => {
    const v = values();
    expect(v["AttorneyB"]).toBe(constants.final["AttorneyB"].replaceAll("?", ""));
    const bytes = await fillPetitionDocument(new Uint8Array(readFileSync(join(root, "templates/petition", entry.file))), entry, v);
    const text = pdftotext(bytes);
    expect(text).not.toContain("?");
    expect(text).toContain("ATTORNEY:");
    const lawyer = v["Attorney_Name_Address_Phone"] as string;
    for (const w of await widgets(bytes)) {
      if (!w.v) continue;
      // the drawn appearance holds the whole value; only the lawyer's answer (over 100 characters here) takes a second line
      const shown = [...w.ap!.matchAll(/\(((?:[^()\\]|\\.)*)\)Tj/g)].map((m) => m[1]!.replace(/\\(.)/g, "$1"));
      expect(shown.join(" "), w.name).toBe(w.v);
      expect(shown.length, w.name).toBe(w.v === lawyer ? 2 : 1);
      if (w.v === lawyer) expect(Number(/\/Helv ([\d.]+) Tf/.exec(w.ap!)![1])).toBeGreaterThanOrEqual(9);
    }
  });

  it("without a lawyer no lawyer text prints", () => {
    const s = { ...state, globals: { ...state.globals, ___ivn_82: false } };
    delete (s.globals as Record<string, unknown>)["___ivn_196"]; // the screen hides it then, so it is never stored
    const v = resolveDocumentValues(app, s, { globalTemplateId: "4*writable" }, { states }).values;
    expect(Object.entries(v).filter(([k]) => /Attorney|SeeBelow/.test(k)).map(([, x]) => x)).toEqual(["", "", "", "", ""]);
  });
});
