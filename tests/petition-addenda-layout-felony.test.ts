// Layout corrections of the felony agencies addendum (scripts/petition-template-overrides.ts): on a realistic fill the drawn answer text must
// not touch the printed rule or label it used to hit in the captured forms. Words and boxes come from `pdftotext -bbox`
// (tests/helpers/addenda-layout.ts: final as poppler regenerates it, final from the stored appearances, flattened preview).
import { beforeAll, describe, expect, it } from "vitest";
import type { FieldValues } from "../src/pdf/petition/fill.ts";
import { AGENCIES, CHARGES, PERSON, answer, cases, expectBetween, hits, inner, index, modesOf, render, rule } from "./helpers/addenda-layout.ts";
import type { Mode } from "./helpers/addenda-layout.ts";
import { requirePdftotext } from "./helpers/pdf.ts";

beforeAll(() => {
  requirePdftotext("tests/petition-addenda-layout-felony.test.ts");
});
const draw = (key: string, mode: Mode) => render(key, mode, FILLS[key]!);

const FILLS: Record<string, FieldValues> = {
  "felony-agencies-addendum": {
    ...PERSON, Personal_Information: "None", F_Court: "CIRCUIT", F_Case_Number: "21-CR-001234", F_County: "Jefferson", F_Division: "Div. 3", F_Lower_Ct_Label: "LOWER CT CASE NO.", F_Lower_Ct_Case_No: "20-F-000555", "F_Agencies*t*182679": AGENCIES,
  },
};

const FH = {
  case: rule(464.5, 575.5, 734.5), court: rule(442.5, 575.8, 714.5), county: rule(451.5, 574.0, 694.5), division: rule(453.5, 575.8, 674.5),
  name: rule(40.5, 307.2, 612.25), street: rule(40.5, 307.2, 594.0), city: rule(40.5, 251.5, 576.0), phone: rule(41.2, 224.8, 558.0), dob: rule(143.2, 221.8, 542.25), ssn: rule(306.0, 384.2, 542.25),
};

describe.each(cases(["felony-agencies-addendum"]))("%s (%s): header block, lower-court label and number", (key, mode) => {
  it("the lower-court label (all four words) and number are in clear space well inside the page", async () => {
    const { words, blank } = await draw(key, mode);
    const label = ["LOWER", "CT", "CASE", "NO."].map((t) => answer(words, blank, t));
    const number = answer(words, blank, "20-F-000555");
    const kentucky = blank.find((w) => w.text === "KENTUCKY" && w.y1 > 640)!;
    const plaintiff = blank.find((w) => w.text === "PLAINTIFF")!;
    const headerRule = { x1: 36, x2: 576, y1: 662, y2: 666 };
    for (const w of [...label, number]) {
      expect(w.y2, `${w.text} well below the top edge`).toBeLessThan(792 - 20);
      for (const b of blank) expect(hits({ ...w, x1: w.x1 + 0.2, x2: w.x2 - 0.2, y1: w.y1 + 0.2, y2: w.y2 - 0.2 }, b), `${w.text} against printed ${b.text}`).toBe(false);
      expect(hits(w, headerRule), `${w.text} against the header rule`).toBe(false);
      expect(w.x1).toBeGreaterThan(kentucky.x2);
      expect(w.x2).toBeLessThan(plaintiff.x1);
    }
    expect(Math.abs(number.x1 - label[0]!.x1), "number under the label").toBeLessThan(3);
    expect(label[0]!.y1 - number.y2, "number close under the label").toBeLessThan(20);
    // The label is one line (it wrapped in the capture and lost "NO.").
    expect(new Set(label.map((w) => w.y1.toFixed(1))).size).toBe(1);
  });
  it("case number, court, county, division and the left column clear their rules", async () => {
    const { words, blank } = await draw(key, mode);
    expectBetween(answer(words, blank, "21-CR-001234"), FH.case, null, "case number");
    expectBetween(answer(words, blank, "CIRCUIT"), FH.court, FH.case, "court");
    expectBetween(answer(words, blank, "Jefferson"), FH.county, FH.court, "county");
    expectBetween(answer(words, blank, "Div."), FH.division, FH.county, "division");
    expectBetween(answer(words, blank, "Jordan"), FH.name, null, "name");
    expectBetween(answer(words, blank, "Example"), FH.street, FH.name, "street");
    expectBetween(answer(words, blank, "Louisville,"), FH.city, FH.street, "city");
    expectBetween(answer(words, blank, "555-0142"), FH.phone, FH.city, "phone");
    const dob = answer(words, blank, "01/15/1985");
    // The birthdate row has 15.75 pt between its rule and the phone rule above: the baseline is 0.75 pt above the rule in poppler.
    expectBetween(dob, FH.dob, FH.phone, "birthdate", true);
    expect(dob.x1).toBeGreaterThanOrEqual(141.0);
    const ssn = answer(words, blank, "123-45-6789");
    expectBetween(ssn, FH.ssn, null, "SSN");
    expect(ssn.x1, "SSN starts after the end of the printed word NUMBER").toBeGreaterThanOrEqual(306.6);
  });
});
