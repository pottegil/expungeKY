// Layout corrections of the misdemeanor addenda (scripts/petition-template-overrides.ts): on a realistic fill the drawn answer text must
// not touch the printed rule or label it used to hit in the captured forms. Words and boxes come from `pdftotext -bbox`
// (tests/helpers/addenda-layout.ts: final as poppler regenerates it, final from the stored appearances, flattened preview).
import { beforeAll, describe, expect, it } from "vitest";
import type { FieldValues } from "../src/pdf/petition/fill.ts";
import { AGENCIES, CHARGES, PERSON, answer, cases, expectBetween, hits, inner, index, modesOf, render, rule } from "./helpers/addenda-layout.ts";
import type { Mode } from "./helpers/addenda-layout.ts";
import { requirePdftotext } from "./helpers/pdf.ts";

beforeAll(() => {
  requirePdftotext("tests/petition-addenda-layout-misdemeanor.test.ts");
});
const draw = (key: string, mode: Mode) => render(key, mode, FILLS[key]!);

const FILLS: Record<string, FieldValues> = {
  "misdemeanor-addendum": {
    ...PERSON, "M_Related_Case _Label*t*182736": "RELATED CASE NO-", M_Court: "CIRCUIT", M_Case_Number: "21-M-004321", M_County: "Jefferson", M_Division: "Div. 7", M_Other_Ct_No: "20-M-000321",
    ...Object.fromEntries(CHARGES.map((c, i) => [`M_Other_Ct_Chg_${i + 1}`, c])),
  },
  "misdemeanor-agencies-addendum": {
    ...PERSON, M_Court: "CIRCUIT", M_Case_Number: "21-M-004321", M_County: "Jefferson", M_Division: "Div. 7", "M_Related_Case _Label": "RELATED CASE NO-", "M_Other_Ct_No*t*182737": "20-M-000321", "M_Agencies*t*182696": AGENCIES,
  },
};

// Header rules of the misdemeanor forms (identical on both addenda).
const MH = { case: rule(463.2, 574.5, 697.0), court: rule(463.2, 574.2, 679.0), county: rule(463.2, 574.2, 661.0), division: rule(463.2, 574.2, 643.0) };

describe("misdemeanor addendum: the City/State/Zip line", () => {
  it("the second Street_Address widget is renamed and the form prints the street once and the city on the line below it", async () => {
    const e = index["misdemeanor-addendum"]!;
    expect(e.fields.filter((f) => f.name === "Street_Address")).toHaveLength(1);
    expect(e.fields[7]!.name).toBe("City__State__Zip_Code");
    for (const mode of modesOf("misdemeanor-addendum")) {
      const { words, blank } = await draw("misdemeanor-addendum", mode);
      const street = rule(40.2, 307.2, 541.75);
      const city = rule(40.2, 307.2, 518.75);
      expect(words.filter((w) => w.text === "Example").length - blank.filter((w) => w.text === "Example").length, mode).toBe(1);
      const louisville = answer(words, blank, "Louisville,");
      expectBetween(louisville, city, street, `${mode}: city`);
    }
  });
});

describe.each(cases(["misdemeanor-addendum", "misdemeanor-agencies-addendum"]))("%s (%s): header answers sit above their rules", (key, mode) => {
  it("court, county, division (and case number) clear the underline and the one above", async () => {
    const { words, blank } = await draw(key, mode);
    expectBetween(answer(words, blank, "CIRCUIT"), MH.court, MH.case, "court");
    expectBetween(answer(words, blank, "Jefferson"), MH.county, MH.court, "county");
    expectBetween(answer(words, blank, "Div."), MH.division, MH.county, "division");
    expectBetween(answer(words, blank, "21-M-004321"), MH.case, null, "case number");
  });
});

describe.each(cases(["misdemeanor-agencies-addendum"]))("%s (%s): birthdate and phone", (key, mode) => {
  it("clear their rules; the birthdate starts after the printed label (ends at x 139.4)", async () => {
    const { words, blank } = await draw(key, mode);
    const dob = answer(words, blank, "01/15/1985");
    expectBetween(dob, rule(139.0, 222.8, 472.75), null, "birthdate");
    expect(dob.x1).toBeGreaterThanOrEqual(139.4);
    expectBetween(answer(words, blank, "555-0142"), rule(40.2, 224.0, 493.75), rule(40.2, 307.2, 518.75), "phone");
  });
});

describe.each(cases(["misdemeanor-addendum"]))("%s (%s): related-case label", (key, mode) => {
  it("does not touch the subtitle \"(ATTACH TO PETITION AND ORDER)\" and sits level with its number", async () => {
    const { words, blank } = await draw(key, mode);
    const subtitle = blank.filter((w) => ["(ATTACH", "TO", "PETITION", "AND", "ORDER)"].includes(w.text) && w.y1 > 740);
    expect(subtitle.length).toBe(5);
    for (const t of ["RELATED", "CASE"]) {
      const w = answer(words, blank, t);
      for (const s of subtitle) expect(hits({ ...w, y2: w.y2 - 0.5 }, s), `${t} against ${s.text}`).toBe(false);
    }
    const number = answer(words, blank, "20-M-000321");
    expect(Math.abs(number.y1 - answer(words, blank, "RELATED").y1)).toBeLessThan(3.5);
  });
});
