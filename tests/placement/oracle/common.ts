// Shared parts of the oracle: the questions every form asks about the defendant, and the blocks that several forms print
// alike (case caption, defendant block, charge grid). Written from the interview's questions and the printed blank forms
// only; no field names, no mapping code.
import constants from "../../../src/pdf/petition/constants.json" with { type: "json" };
import { all, areaCodeInParentheses, above, belowLabel, leftOfLabel, onRuleUnder, rightOfLabel, type Expectation, type Label, type LineTolerance, type Printed } from "../../helpers/placement-oracle.ts";
import type { Question } from "../../helpers/placement-scenarios.ts";

export const q = (screen: string, label: string, nth?: number): Question => ({ screen, label, ...(nth ? { nth } : {}) });

export const YOU = {
  name: q("S02", "Your Full Name"),
  street: q("S02", "Your Street Address"),
  city: q("S02", "Your City, State, Zip Code"),
  phone: q("S02", "Your Phone Number"),
  dob: q("S02", "Your Date of Birth"),
  ssn: q("S02", "Your Social Security Number"),
  extra: q("S02", "Any additional Information"),
  lawyer: q("S03", "What is your lawyer's name"),
};

export interface CaseQuestions {
  court: Question;
  caseNo: Question;
  county: Question;
  division: Question;
  jail: Question;
  arrest: Question;
  /** First to sixth charge. */
  charges: Question[];
  agencies: Question;
}

export const FELONY: CaseQuestions = {
  court: q("S09", "What Court  was your case in"),
  caseNo: q("S09", "What is the Court Case Number"),
  county: q("S09", "What County was the Court in"),
  division: q("S09", "What Division was the Court"),
  jail: q("S09", "What was your Jail ID number"),
  arrest: q("S09", "What was your arrest or violation date"),
  charges: [
    q("S13", "What is the first charge"),
    q("S13", "List additional convictions or charges"),
    q("S13", "List other Charges, if any"),
    q("S13", "List additional Charges, if any", 1),
    q("S13", "List additional Charges, if any", 2),
    q("S13", "List additional Charges, if any", 3),
  ],
  agencies: q("S32", "Agencies"),
};

export const MISDEMEANOR: CaseQuestions = {
  court: q("S11", "What Court was the case in"),
  caseNo: q("S11", "What is the Court Case Number"),
  county: q("S11", "What County was the Court in"),
  division: q("S11", "What Division was the Court"),
  jail: q("S11", "What was your jail ID number"),
  arrest: q("S11", "What was your arrest or violation date"),
  charges: [
    q("S16", "What was the first charge"),
    q("S16", "List additional convictions or charges"),
    ...[1, 2, 3, 4].map((n) => q("S16", "Other Charges, if any", n)),
  ],
  // The agencies screens S64 and S46 ask in the screen's text; their only free-text field has no label.
  agencies: q("S64", "", 1),
};

export const NON_CONVICTION: CaseQuestions = {
  court: q("S10", "What Court was the case in"),
  caseNo: q("S10", "What is the Case Number"),
  county: q("S10", "What County was the Court in"),
  division: q("S10", "What Division of the Court"),
  jail: q("S10", "What was the Defendant's Jail ID number"),
  arrest: q("S10", "What was the Defendant's arrest/violation Date"),
  charges: [
    q("S14", "What was the first charge"),
    q("S14", "If there was more than one charge"),
    ...[1, 2, 3, 4].map((n) => q("S14", "Additional charges, if any", n)),
  ],
  agencies: q("S46", "", 1),
};

// ---- how a typed answer reads on a form --------------------------------------------------------------------------------

/** Digits of a US phone number without the country code. */
const ten = (typed: string) => typed.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
/** Area code and number apart ("(502) 555-0142"); as typed when it is not a ten-digit number. */
export const phoneSplit: Printed = (t) => (ten(t).length === 10 ? `${ten(t).slice(0, 3)} ${ten(t).slice(3, 6)}-${ten(t).slice(6)}` : t);

const CITY = /^(.*?),?\s+(KY|Kentucky)\s+(\d{5})(-\d{4})?$/i;
/** City box, state box, ZIP box: the state may read as the form's list spells it, the ZIP box takes five digits. */
export const cityBoxes: Printed = (t) => {
  const m = CITY.exec(t);
  if (!m) return t;
  return ["KY", "KENTUCKY", "Kentucky"].flatMap((s) => [`${m[1]} ${s} ${m[3]}${m[4] ?? ""}`, `${m[1]} ${s} ${m[3]}`]);
};
export const cityAndState: Printed = (t) => {
  const m = CITY.exec(t);
  return m ? `${m[1]}, ${m[2]}` : t;
};
export const zipOnly: Printed = (t) => {
  const m = CITY.exec(t);
  return m ? [`${m[3]}${m[4] ?? ""}`, m[3]!] : "";
};
/** The county list spells names with a capital and without "County"; a name on no list stays as typed. */
export const countyName: Printed = (t) => {
  const bare = t.replace(/\s+county$/i, "");
  return [t, bare.charAt(0).toUpperCase() + bare.slice(1).toLowerCase()].filter((s, i, a) => a.indexOf(s) === i && (i > 0 || !/\s+county$/i.test(t)));
};

// ---- long agencies answers ---------------------------------------------------------------------------------------------

const words = new Set(Object.values(constants.final));
const wording = (s: string) => {
  if (!words.has(s)) throw new Error(`constants.json has no wording "${s}"`);
  return s;
};
export const ADDENDUM_FROM = 250;
/** The agencies answer, or from 250 characters on the captured SEE ADDENDUM wording (filled up over `lines` lines). */
export const agenciesOr = (lines: number): Printed => (t) =>
  [...t].length < ADDENDUM_FROM ? t : [wording("SEE ADDENDUM"), ...Array.from({ length: lines - 1 }, () => wording("INTENTIONALLY LEFT BLANK"))].join(" ");

// ---- blocks ------------------------------------------------------------------------------------------------------------

const H = (text: string): Label => ({ text, column: "right", nth: 1 });

/** Case No., Court, County and Division at the top right. */
export function caption(page: number, c: Pick<CaseQuestions, "court" | "caseNo" | "county" | "division">, extra: { item?: number; tol?: LineTolerance; rule?: number; left?: number } = {}): Expectation[] {
  const line = (l: Label) => all(rightOfLabel(l, extra.tol), onRuleUnder(extra.rule, extra.left));
  const item = extra.item === undefined ? {} : { item: extra.item };
  return [
    { what: "case number", page, q: c.caseNo, at: line(H("Case No.")), ...item },
    { what: "court", page, q: c.court, at: line(H("Court")), ...item },
    { what: "county", page, q: c.county, as: countyName, at: line(H("County")), ...item },
    { what: "division", page, q: c.division, at: line(H("Division")), ...item },
  ];
}

/** The county spelled as on the addenda, which print it as typed. */
export const asTyped = (es: Expectation[]): Expectation[] => es.map(({ as: _, ...e }) => e);

/** Name, street, city line, phone, birth date, SSN; jail ID and arrest date where the form asks for them. */
export function defendant(
  page: number,
  c: Pick<CaseQuestions, "jail" | "arrest"> | null,
  o: { city?: "line" | "boxes"; phone?: "split" | "typed"; arrestLabel?: string; tol?: LineTolerance; rule?: number } = {},
): Expectation[] {
  const rule = onRuleUnder(o.rule);
  const split = (o.phone ?? "split") === "split";
  return [
    { what: "name", page, q: YOU.name, at: all(leftOfLabel("NAME", o.tol), rule) },
    { what: "street", page, q: YOU.street, at: all(leftOfLabel("ADDRESS", o.tol), rule) },
    {
      what: "city, state, zip",
      page,
      q: YOU.city,
      at: all(belowLabel("ADDRESS", 28), above("PHONE NUMBER"), rule),
      ...(o.city === "boxes" ? { as: cityBoxes, gap: 140 } : {}),
    },
    { what: "phone", page, q: YOU.phone, at: all(leftOfLabel("PHONE NUMBER", o.tol), rule, ...(split ? [areaCodeInParentheses("PHONE NUMBER")] : [])), ...(split ? { as: phoneSplit } : {}) },
    { what: "date of birth", page, q: YOU.dob, at: all(rightOfLabel("Birthdate:", o.tol), rule) },
    { what: "SSN", page, q: YOU.ssn, at: all(rightOfLabel("SSN:", o.tol), rule) },
    ...(c
      ? [
          { what: "jail ID", page, q: c.jail, at: all(rightOfLabel("Jail ID Number", o.tol), rule) },
          { what: "arrest date", page, q: c.arrest, at: all(rightOfLabel(o.arrestLabel ?? "Violation/Arrest Date:", o.tol), rule) },
        ]
      : []),
  ];
}

/** Six charges beside "CHARGE:": 1st to 3rd down the left column, 4th to 6th down the right one. `grid` 2 = the second grid. */
export function charges(page: number, qs: Question[], grid = 1): Expectation[] {
  return qs.map((question, i) => ({
    what: `charge ${i + 1}${grid > 1 ? " (lower court)" : ""}`,
    page,
    q: question,
    at: all(rightOfLabel({ text: "CHARGE:", column: i < 3 ? "left" : "right", nth: (grid - 1) * 3 + (i % 3) + 1 }, { up: 6 }), onRuleUnder()),
  }));
}

/** For comparing statements: no spaces, straight apostrophes, no box glyphs left in the text. */
export const squeezed = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, "");
