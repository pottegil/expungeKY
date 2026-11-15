// Layout corrections of the non-conviction addenda (scripts/petition-template-overrides.ts): on a realistic fill the drawn answer text must
// not touch the printed rule or label it used to hit in the captured forms. Words and boxes come from `pdftotext -bbox`
// (tests/helpers/addenda-layout.ts: final as poppler regenerates it, final from the stored appearances, flattened preview).
import { beforeAll, describe, expect, it } from "vitest";
import type { FieldValues } from "../src/pdf/petition/fill.ts";
import { AGENCIES, CHARGES, PERSON, answer, cases, expectBetween, hits, inner, index, modesOf, render, rule } from "./helpers/addenda-layout.ts";
import type { Mode } from "./helpers/addenda-layout.ts";
import { requirePdftotext } from "./helpers/pdf.ts";

beforeAll(() => {
  requirePdftotext("tests/petition-addenda-layout-non-conviction.test.ts");
});
const draw = (key: string, mode: Mode) => render(key, mode, FILLS[key]!);

const FILLS: Record<string, FieldValues> = {
  "non-conviction-addendum": {
    ...PERSON, Personal_Information: "None", NC_Related_Case_Label: "Related Case No.  ", NC_Court: "DISTRICT", NC_Case_No: "22-D-000777", NC_County: "Jefferson", NC_Division: "Div. 2", NC_other_Ct_Case_No: "19-M-000411",
    ...Object.fromEntries(CHARGES.map((c, i) => [`NC_Other_Chg_${i + 1}`, c])),
  },
  "non-conviction-agencies-addendum": {
    ...PERSON, Personal_Information: "None", NC_Related_Case_Label: "Related Case No.  ", NC_Court: "DISTRICT", NC_Case_No: "22-D-000777", NC_County: "Jefferson", NC_Division: "Div. 2", NC_other_Ct_Case_No: "19-M-000411", "NC_Agencies*t*182706": AGENCIES,
  },
};

// Left-column rules of the non-conviction addenda (identical on both).
const NH = {
  name: rule(40.2, 307.2, 573.5), street: rule(40.2, 307.2, 555.5), city: rule(40.2, 307.2, 537.5), phone: rule(40.2, 223.8, 519.5), dob: rule(141.8, 219.5, 496.0), ssn: rule(315.5, 421.0, 496.0),
};

describe.each(cases(["non-conviction-addendum", "non-conviction-agencies-addendum"]))("%s (%s): non-conviction header block", (key, mode) => {
  it("every left-column answer clears its rule and the rule above; the birthdate starts after its label (x 139.1); the phone after the printed \"( )\" (x 72.7)", async () => {
    const { words, blank } = await draw(key, mode);
    expectBetween(answer(words, blank, "Jordan"), NH.name, null, "name");
    expectBetween(answer(words, blank, "Example"), NH.street, NH.name, "street");
    expectBetween(answer(words, blank, "Louisville,"), NH.city, NH.street, "city");
    const phone = answer(words, blank, "(502)");
    expectBetween(phone, NH.phone, NH.city, "phone");
    expect(phone.x1, "phone starts after the printed )").toBeGreaterThanOrEqual(72.7);
    const dob = answer(words, blank, "01/15/1985");
    expectBetween(dob, NH.dob, NH.phone, "birthdate");
    expect(dob.x1, "birthdate starts after \"Birthdate:\"").toBeGreaterThanOrEqual(139.1);
    expectBetween(answer(words, blank, "123-45-6789"), NH.ssn, NH.phone, "SSN");
  });
});

describe.each(cases(["non-conviction-addendum"]))("%s (%s): related-case label and number", (key, mode) => {
  it("sit in clear space right of the title word PROCEEDINGS, label above number", async () => {
    const { words, blank } = await draw(key, mode);
    const title = blank.find((w) => w.text === "PROCEEDINGS")!;
    const label = ["Related", "Case", "No."].map((t) => answer(words, blank, t));
    const number = answer(words, blank, "19-M-000411");
    for (const w of [...label, number]) {
      expect(hits(w, title), `${w.text} against PROCEEDINGS`).toBe(false);
      for (const b of blank) expect(hits({ ...w, x1: w.x1 + 0.2, x2: w.x2 - 0.2, y1: w.y1 + 0.2, y2: w.y2 - 0.2 }, b), `${w.text} against printed ${b.text}`).toBe(false);
      expect(w.x2, `${w.text} inside the page`).toBeLessThanOrEqual(612);
    }
    expect(label[0]!.x1).toBeGreaterThan(title.x2);
    expect(number.y2).toBeLessThanOrEqual(label[0]!.y1 + 3);
    expect(Math.abs(number.x1 - label[0]!.x1)).toBeLessThan(2);
  });
});

describe.each(cases(["non-conviction-agencies-addendum"]))("%s (%s): related-case label and number", (key, mode) => {
  it("end before the printed word PLAINTIFF and stay on one line, number right after the label", async () => {
    const { words, blank } = await draw(key, mode);
    const plaintiff = blank.find((w) => w.text === "PLAINTIFF")!;
    const kentucky = blank.find((w) => w.text === "KENTUCKY" && w.y1 > 600 && w.y1 < 630)!;
    const label = ["Related", "Case", "No."].map((t) => answer(words, blank, t));
    const number = answer(words, blank, "19-M-000411");
    for (const w of [...label, number]) {
      expect(hits(w, plaintiff), `${w.text} against PLAINTIFF`).toBe(false);
      expect(hits(w, kentucky), `${w.text} against KENTUCKY`).toBe(false);
      expect(w.x2).toBeLessThan(plaintiff.x1);
    }
    expect(number.x1 - label[2]!.x2).toBeLessThan(15);
    expect(Math.abs(number.y1 - label[2]!.y1)).toBeLessThan(1);
  });
});
