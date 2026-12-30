// Official-form mapping, fee waiver: AOC-026 Rev. 10-22 (prefix F.), template templates/petition/official/in-forma-pauperis.pdf.
// Implements docs/04-petition-app/official-mapping/in-forma-pauperis.md; the row number of that table is given as `#`.
// The document is session-level (generated once, after the petition loop): every rule is "global" except the caption.
// Decided 2026-12-30:
//   IFP-1 caption (Case No., Court, County, Division): from the petition when the session has exactly one, else blank (the
//   resolver passes that petition as the item); IFP-2 plaintiff line as captured, defendant = full name;
//   IFP-3 phone split (whole answer in the number box when it cannot be split); IFP-4 the four totals left empty;
//   IFP-5 Affiant's name filled with the full name; IFP-6 lawyer has no place on the form (no rule).
// The Print/Reset buttons (#110, #111) are not in the built template, so they have no rule.
import { V } from "../../../engine/apps/petition.ts";
import { F, M, NC, P, is } from "./vars.ts";
import { answer, blank, blanks, choice, extractedConstant, global, part } from "./builders.ts";
import type { OfficialRule } from "./types.ts";

const f = (...n: string[]) => n.map((x) => `F.${x}`);
const tf = (...n: number[]) => n.map((x) => `F.Text Field ${x}`);
const seq = (prefix: string, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `F.${prefix} ${from + i}`);

/** The petition's case type (screen S07) and where that flow keeps its caption answers. */
const CASE_TYPES = [
  { type: "Felony", vars: F },
  { type: "Misdemeanor", vars: M },
  { type: "Non Conviction", vars: NC },
] as const;
const caption: OfficialRule[] = CASE_TYPES.flatMap(({ type, vars }) => {
  const when = is(V.TYPE_OF_EXPUNGEMENT, type);
  const extra = { ownerQuestion: "IFP-1" };
  return [
    answer("F.Case Number", "CASE_NO" in vars ? vars.CASE_NO : vars.CASE_NUMBER, "item", when, extra),
    answer("F.Court", vars.COURT, "item", when, extra),
    { ...choice("F.County Dropdown", vars.COUNTY, "item", "county", extra), when },
    answer("F.Division", vars.DIVISION, "item", when, extra),
  ];
});

export const inFormaPauperis: OfficialRule[] = [
  // ---- page 1: the movant (#1-#6) ----
  global("F.Text Field 6", P.FULL_NAME),
  global("F.Text Field 7", P.STREET),
  global("F.Text Field 8", P.CITY),
  global("F.Text Field 9", P.DOB),
  part("F.Text Field 10", P.PHONE, "global", "areaCode", { ownerQuestion: "IFP-3" }),
  part("F.Text Field 11", P.PHONE, "global", "phoneRest", { ownerQuestion: "IFP-3" }),

  // ---- the interview asks nothing below (#7-#78, #80-#109): the movant completes the affidavit by hand ----
  ...blanks(tf(12, 13, 14, 15, 16, 17, 18), "notAsked"), // employer, marital status, spouse, dependents (#7-#13)
  ...blanks(f("Employed", "Married"), "notAsked"), // #55-#59: misleading names, never ticked
  ...blanks(tf(19, 41, 42, 20, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60), "user"), // income / expense amounts and labels
  ...blanks(tf(24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 43), "user"),
  ...blanks(f("Check Box 2", "Check Box 3"), "user"), // #60, #61
  // IFP-4: the form's default "0" is not in the built template (the builder clears it), so these stay empty like the rest.
  ...blanks(tf(61, 62), "user", { ownerQuestion: "IFP-4" }),
  blank("F.Debts Total", "user", { ownerQuestion: "IFP-4" }),
  blank("F.Assests Total", "user", { ownerQuestion: "IFP-4" }),

  // ---- page 2: assets, debts, comments ----
  ...blanks(tf(63, 95, 98, 100, 102, 104, 69, 71, 73, 75, 77, 79, 81, 83, 85, 87, 106, 107, 108, 109), "user"),
  ...blanks(seq("Assests", 1, 15), "user"),
  ...blanks(seq("Debts", 1, 10), "user"),
  global("F.Text Field 1010", P.FULL_NAME, { ownerQuestion: "IFP-5" }), // #79 Affiant's Name (print or type)

  // ---- caption, pages 1 and 3 (#112-#123); each name is one rule covering both widgets ----
  ...caption,
  // #120 IFP-2: the plaintiff line, always; the wording is read from the captured old sample (extractedConstant).
  extractedConstant("in-forma-pauperis", "F.Plaintiff", { op: "all", of: [] }, { ownerQuestion: "IFP-2" }),
  global("F.Defendant", P.FULL_NAME, { ownerQuestion: "IFP-2" }),

  // ---- page 3: the order, for the court (#124-#128) ----
  ...blanks(f("Granted/Denied", "Granted 1", "Text Field 1011"), "court"),
];
