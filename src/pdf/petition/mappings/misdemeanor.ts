// Official-form mapping, misdemeanor flow: AOC-496.2 petition (prefix P.) + AOC-496 order (prefix O.), template
// templates/petition/official/misdemeanor.pdf. Implements docs/04-petition-app/official-mapping/misdemeanor.md (pattern:
// non-conviction.ts). Table row numbers are restarted on the order (second run 1-36).
// Rules marked `ownerQuestion: "M-n"` implement owner question n (section 4 of the doc), decided 2026-12-30:
//   M-1 order findings boxes left blank for the judge; M-2 agencies: "SEE ADDENDUM" at 250+ characters on both forms;
//   M-4 phone printed as typed; M-5 address that cannot be split: whole answer in the city box; M-6 county not in the list:
//   typed text kept as free text (resolver rule); M-7 charges down the left column, then the right; M-8 conditional discharge: same item 6 box.
// Field NAMES are misleading: `Case.Division` is the COURT box, the DIVISION box is `Court Division` (P.) / `Text1` (O.).
// Print/Reset buttons are not in the built template, so they have no rule. The read-only labels are never written.
import { M, OVERFLOW, P, all, is, yes } from "./vars.ts";
import { V } from "../../../engine/apps/petition.ts";
import { answer, blank, blanks, capturedConstant, check, choice, global, item, part } from "./builders.ts";
import type { OfficialRule } from "./types.ts";

const notOverflow = { op: "not", of: OVERFLOW.misdemeanor } as const;

const VS275 = all(yes(V.M_VOID_SEAL), is(V.M_VS_STATUTE, "275"));
const VS276 = all(yes(V.M_VOID_SEAL), is(V.M_VS_STATUTE, "276"));
const FIVE = yes(V.M_FINIS_SENT_5YRS);

const CHARGE_FIELDS = ["Charge1", "Charge2", "Charge3", "Charge4", "Charge5", "Charge6"] as const;
/** The form numbers its boxes across the rows (Charge1 left, Charge2 right); charges 1-3 go down the left column, 4-6 the right (M-7). */
const CHARGE_VARS = [M.CHARGES[0], M.CHARGES[3], M.CHARGES[1], M.CHARGES[4], M.CHARGES[2], M.CHARGES[5]] as const;

/** Header (except the division field, whose name differs), defendant block and charges; same names on both forms. */
function block(p: "P" | "O"): OfficialRule[] {
  const f = (name: string) => `${p}.${name}`;
  return [
    answer(f("Case.Division"), M.COURT, "item"),
    choice(f("Case.County"), M.COUNTY, "item", "county", { ownerQuestion: "M-6" }),
    item(f("Case.CaseNum"), M.CASE_NUMBER),
    global(f("Def.Name.Company"), P.FULL_NAME),
    global(f("Def.Address.Line1"), P.STREET),
    part(f("Def.Address.City"), P.CITY, "global", "city", { ownerQuestion: "M-5" }),
    part(f("Def.Address.State"), P.CITY, "global", "stateCode", { ownerQuestion: "M-5" }),
    part(f("Def.Address.Zip"), P.CITY, "global", "zip", { ownerQuestion: "M-5" }),
    global(f("Def.PhoneNo"), P.PHONE, { ownerQuestion: "M-4" }),
    item(f("Def.Info.JailId"), M.JAIL_ID),
    global(f("Def.VitalStats.DOB"), P.DOB),
    global(f("Def.VitalStats.SSN"), P.SSN),
    item(f("Charge.violation.date"), M.ARREST_DATE),
    ...CHARGE_FIELDS.map((c, i) => item(f(c), CHARGE_VARS[i]!, { ownerQuestion: "M-7" })),
  ];
}

const agencies = (field: string): OfficialRule[] => [
  answer(field, M.AGENCIES, "item", notOverflow, { ownerQuestion: "M-2" }),
  capturedConstant(field, field.startsWith("P.") ? "See_Addendum*t*182676" : "See_Addendum*t*182723", OVERFLOW.misdemeanor, { ownerQuestion: "M-2" }),
];

export const misdemeanor: OfficialRule[] = [
  // ---- AOC-496.2 petition ----
  ...block("P"),
  item("P.Court Division", M.DIVISION),
  item("P.Victims.List", M.VICTIMS),
  item("P.PWRI.List", M.RELEVANT_INFO),
  ...blanks(["P.Text11", "P.Text12", "P.Text1"], "notAsked"),
  ...agencies("P.Agencies"),
  // Item 6 (same logic as the old petition; M-8: a conditional discharge ticks the same first box, no extra wording).
  check("P.Check Box19", FIVE, { ownerQuestion: "M-8" }),
  check("P.Check Box20", VS275),
  check("P.Check Box21", VS276),

  // ---- AOC-496 order ----
  ...block("O"),
  item("O.Text1", M.DIVISION),
  // Findings 2-6 (#23-29) and 7, and the decision: blank for the judge (M-1).
  ...blanks(["O.Check Box2", "O.Check Box3", "O.Check Box4", "O.Check Box5", "O.Check Box6", "O.Check Box7", "O.Check Box8"], "court", { ownerQuestion: "M-1" }),
  blank("O.Other", "court"),
  blank("O.Text12", "notAsked"),
  // Two widgets of one name (denied / granted): the judge's decision.
  blank("O.Check Box9", "court"),
  ...agencies("O.Agencies"),
];
