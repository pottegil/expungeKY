// Official-form mapping, fee waiver: AOC-026 Rev. 10-22 (prefix F.), template templates/petition/official/in-forma-pauperis.pdf.
// Implements docs/04-petition-app/official-mapping/in-forma-pauperis.md; the row number of that table is given as `#`.
// The document is session-level (generated once, after the petition loop): every rule is "global", none reads the petition item.
//   IFP-1 header (Case No., Court, County, Division) left blank; IFP-2 plaintiff line / defendant line;
//   IFP-3 phone split (whole answer in the number box when it cannot be split); IFP-4 the four totals;
//   IFP-5 Affiant's name filled with the full name; IFP-6 lawyer has no place on the form (no rule).
// The Print/Reset buttons (#110, #111) are not in the built template, so they have no rule.
import { P } from "./vars.ts";
import { blank, blanks, global, part } from "./builders.ts";
import type { OfficialRule } from "./types.ts";

const f = (...n: string[]) => n.map((x) => `F.${x}`);
const tf = (...n: number[]) => n.map((x) => `F.Text Field ${x}`);
const seq = (prefix: string, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `F.${prefix} ${from + i}`);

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
  ...blanks(f("Case Number", "Court", "Division", "County Dropdown"), "notAsked", { ownerQuestion: "IFP-1" }),
  // #120 IFP-2: the plaintiff line is "COMMONWEALTH OF KENTUCKY" in the table, but that wording is not in constants.json
  // (searched every key and value, case-insensitive: no "COMMONWEALTH"), so it is left blank rather than typed by hand.
  blank("F.Plaintiff", "notAsked", { ownerQuestion: "IFP-2", note: 'Table wants the wording "COMMONWEALTH OF KENTUCKY"; not available from constants.json, left blank pending a captured source' }),
  global("F.Defendant", P.FULL_NAME, { ownerQuestion: "IFP-2" }),

  // ---- page 3: the order, for the court (#124-#128) ----
  ...blanks(f("Granted/Denied", "Granted 1", "Text Field 1011"), "court"),
];
