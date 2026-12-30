// Official-form mapping, felony flow: AOC-496.3 application (prefix P.) + AOC-496.4 order (prefix O.), template
// templates/petition/official/felony.pdf. Implements docs/04-petition-app/official-mapping/felony.md.
// Rules marked `ownerQuestion: "F-n"` implement owner question n (section 4 of the doc), decided 2026-12-30:
//   F-1 installment plan request (P page 3) filled from the S79 answers, the order's installment section left to the judge;
//   F-2 order grounds B(1)-(4) pre-ticked like application item 2;
//   F-3 long section 7 answers written in full, font shrinks to fit; F-4 agencies: "SEE ADDENDUM" in the first line and
//   "INTENTIONALLY LEFT BLANK" in the others at 250+ characters, on both forms; F-5 birthdate and SSN printed on the order too;
//   F-6 county matched to the list (no match: typed text kept as free text, see NC-5 in non-conviction.ts); F-7 several listed
//   felonies not from one incident get the "multiple (1)(d)" box (the computed F.MULTIPLE_1D).
// Phone that cannot be split: whole answer in the number box (as the table says for P9).
// The Print/Reset buttons are not in the built template (removed), so they have no rule.
import { V } from "../../../engine/apps/petition.ts";
import { all, any, F, is, no, OVERFLOW, P, shortcut, yes } from "./vars.ts";
import { answer, blank, blanks, capturedConstant, check, choice, global, item, lines, part, state } from "./builders.ts";
import type { OfficialRule } from "./types.ts";
import type { Expr } from "../../../engine/types.ts";

const not = (of: Expr): Expr => ({ op: "not", of });
const notOverflow = not(OVERFLOW.felony);

const PARDON = yes(V.F_PARDON);
const LIST1 = all(yes(V.F_ON_LIST), no(V.F_MULTIPLE_LIST_FELONIES));
const SERIES = all(yes(V.F_ON_LIST), yes(V.F_MULTIPLE_LIST_FELONIES), yes(V.F_SINGLE_INCIDENT));
const SINGLE_1D = shortcut(F.SINGLE_1D);
const MULTIPLE_1D = shortcut(F.MULTIPLE_1D);
const ANY_1D = any(SINGLE_1D, MULTIPLE_1D);
const LOWER_COURT = shortcut("___shortcut_45_choice");
const PLAN = yes(F.INSTALLMENT_PLAN);

/** Boxes of one group are exclusive; precedence PARDON, LIST1, SERIES, single (1)(d), multiple (1)(d). */
const GROUND_CASES: { on: string; when: Expr }[] = [
  { on: "3", when: PARDON },
  { on: "1", when: all(not(PARDON), LIST1) },
  { on: "2", when: all(not(PARDON), not(LIST1), SERIES) },
  { on: "4", when: all(not(PARDON), not(LIST1), not(SERIES), SINGLE_1D) },
  { on: "5", when: all(not(PARDON), not(LIST1), not(SERIES), not(SINGLE_1D), MULTIPLE_1D) },
];

/** Header, defendant block, charges and lower-court case, same on both forms except for the field names. */
function block(p: "P" | "O", n: { court: string; county: string; division: string; name: string; address: string; address2: string; area: string; phone: string; jail: string; dob: string; ssn: string; arrest: string; charges: string[]; lowerNo: string; lowerCharges: string[] }): OfficialRule[] {
  const f = (name: string) => `${p}.${name}`;
  return [
    answer(f(n.court), F.COURT, "item"),
    choice(f(n.county), F.COUNTY, "item", "county", { ownerQuestion: "F-6" }),
    answer(f(n.division), F.DIVISION, "item"),
    global(f(n.name), P.FULL_NAME),
    global(f(n.address), P.STREET),
    global(f(n.address2), P.CITY),
    part(f(n.area), P.PHONE, "global", "areaCode"),
    part(f(n.phone), P.PHONE, "global", "phoneRest"),
    answer(f(n.jail), F.JAIL_ID, "item"),
    global(f(n.dob), P.DOB, p === "O" ? { ownerQuestion: "F-5" } : {}),
    global(f(n.ssn), P.SSN, p === "O" ? { ownerQuestion: "F-5" } : {}),
    answer(f(n.arrest), F.ARREST_DATE, "item"),
    ...n.charges.map((c, i) => answer(f(c), F.CHARGES[i]!, "item")),
    answer(f(n.lowerNo), F.LOWER_CT_CASE_NO, "item", LOWER_COURT),
    ...n.lowerCharges.map((c, i) => answer(f(c), F.LOWER_CT_CHARGES[i]!, "item", LOWER_COURT)),
  ];
}

/** Agencies over several lines: the list when short; "SEE ADDENDUM" in line 1 and "INTENTIONALLY LEFT BLANK" in the rest when long. */
function agencies(fields: string[]): OfficialRule[] {
  return [
    lines(fields, F.AGENCIES, "item", notOverflow, { ownerQuestion: "F-4" }),
    capturedConstant(fields[0]!, "See_Addendum*t*182713", OVERFLOW.felony, { ownerQuestion: "F-4" }),
    ...fields.slice(1).map((f) => capturedConstant(f, "Left_Blank*t*182711", OVERFLOW.felony, { ownerQuestion: "F-4" })),
  ];
}

const rangeNames = (prefix: string, from: number, to: number): string[] => Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`);
const section7 = (v: string, fields: string[]): OfficialRule => lines(fields, v, "item", ANY_1D, { ownerQuestion: "F-3" });

export const felony: OfficialRule[] = [
  // ---- AOC-496.3 application ----
  answer("P.1 Case Number", F.CASE_NUMBER, "item"),
  ...block("P", { court: "2", county: "3 County Dropdown", division: "4", name: "5", address: "6", address2: "7", area: "8", phone: "9", jail: "10", dob: "11", ssn: "12", arrest: "13", charges: rangeNames("", 14, 19), lowerNo: "20", lowerCharges: rangeNames("", 21, 26) }),
  // Item 2 grounds (P27-P31): one radio-style group.
  state("P.27", GROUND_CASES),
  lines(["P.28", "P.29", "P.30"], F.VICTIMS, "item"),
  section7(F.REHAB_IN_PRISON, ["P.31", "P.32", "P.33"]),
  section7(F.REHAB_OUT, ["P.34", "P.35", "P.36"]),
  section7(F.YOU_HAVE_CHANGED, ["P.37", "P.38", "P.39"]),
  section7(F.LAW_ABIDING, ["P.40", "P.41", "P.42"]),
  section7(F.IMPACT, ["P.43", "P.44", "P.45"]),
  section7(F.DIFFERENCE, ["P.46", "P.47", "P.48"]),
  section7(F.ADD_INFO_FOR_JUDGE, ["P.49", "P.50"]),
  ...agencies(["P.51", "P.52", "P.53", "P.54"]),
  ...blanks(["P.55", "P.56"], "user"),
  // Installment plan request (F-1), only when asked for. The P.59 on-states are the printed order of the words (the
  // monthly state is "4 ", with a trailing space, in the court's own form).
  check("P.57", PLAN, { ownerQuestion: "F-1" }),
  answer("P.58", F.INSTALLMENT_AMOUNT, "item", PLAN, { ownerQuestion: "F-1", dropDollar: true }),
  state(
    "P.59",
    ([["1", "weekly"], ["2", "every_other_week"], ["3", "twice_per_month"], ["4 ", "monthly"], ["5", "other"]] as const).map(([on, value]) => ({ on, when: all(PLAN, is(F.INSTALLMENT_FREQUENCY, value)) })),
    { ownerQuestion: "F-1" },
  ),
  answer("P.60", F.INSTALLMENT_OTHER, "item", all(PLAN, is(F.INSTALLMENT_FREQUENCY, "other")), { ownerQuestion: "F-1" }),

  // ---- AOC-496.4 order ----
  answer("O.1 Case Number", F.CASE_NUMBER, "item"),
  ...block("O", { court: "2", county: "3 County Dropdown", division: "4", name: "5", address: "6", address2: "7", area: "8", phone: "9", jail: "10", dob: "11", ssn: "12", arrest: "13", charges: ["14", "15", "16", "17", "18", "18a"], lowerNo: "19", lowerCharges: rangeNames("", 20, 25) }),
  // B(1)-(4): the Court's finding, pre-ticked as on the application (F-2).
  state("O.28", GROUND_CASES, { ownerQuestion: "F-2" }),
  // The judge's findings, decision, installment order and the clerk's certificate.
  ...blanks(["O.26", "O.27", "O.29", "O.30", "O.31", "O.32", "O.33", "O.34", "O.35", "O.36", "O.37", "O.38", "O.39", "O.40", "O.41", "O.42", "O.43", "O.44", "O.45", "O.46", "O.47", "O.49", "O.51", "O.52", "O.53", "O.54", "O.55", "O.60", "O.61", "O.62", "O.63", "O.64", "O.65", "O.66", "O.67", "O.68", "O.70", "O.71", "O.72"], "court"),
  ...agencies(["O.73", "O.74", "O.75", "O.76", "O.77"]),
  ...blanks(["O.78", "O.79"], "court"),
];
