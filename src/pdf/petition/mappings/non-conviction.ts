// Official-form mapping, non-conviction flow: AOC-497.2 petition (prefix P.) + AOC-497 order (prefix O.), template
// templates/petition/official/non-conviction.pdf. Implements docs/04-petition-app/official-mapping/non-conviction.md; the row
// number of that table is given as `#` in the comments. This file is the reference pattern for the other flows.
//
// Pattern: per-field builders from ./builders.ts, shared variable ids and conditions from ./vars.ts, one `OfficialRule[]`.
// Rules marked `ownerQuestion: "NC-n"` implement the table's assumed default for open owner question n (section 4 of the doc):
//   NC-1 order findings boxes left blank for the judge; NC-2 agencies: "SEE ADDENDUM" at 250+ characters on both forms;
//   NC-3 phone that cannot be split: whole answer in the number box; NC-5 county not in the list: typed text kept as free text
//   (the table assumed "left empty"; the coordinator's rule model writes the typed text instead).
//   NC-4 (answers with no place on the forms) has no rule: those answers are simply not printed.
// The Print/Reset buttons (#27, #28, O #28, #29) are not in the built template (removed), so they have no rule.
import { NC, NC_COND, OVERFLOW, P } from "./vars.ts";
import { answer, blank, blanks, capturedConstant, check, choice, global, item, part } from "./builders.ts";
import type { OfficialRule } from "./types.ts";

const notOverflow = { op: "not", of: OVERFLOW.nonConviction } as const;

/** Charges 1-3 fill the left column and 4-6 the right, as the old template did (doc: "Order of the six charges"). */
const CHARGE_VARS = [NC.CHARGES[0], NC.CHARGES[3], NC.CHARGES[1], NC.CHARGES[4], NC.CHARGES[2], NC.CHARGES[5]] as const;
const CHARGE_FIELDS = ["CHARGE", "CHARGE_2", "CHARGE_3", "CHARGE_4", "CHARGE_5", "CHARGE_6"] as const;

/** Header, defendant block and charges, identical on the petition and the order except for the field names. */
function block(p: "P" | "O", n: Record<"court" | "county" | "division" | "name" | "address" | "address2" | "area" | "phone" | "jail" | "dob" | "ssn" | "arrest", string>): OfficialRule[] {
  const f = (name: string) => `${p}.${name}`;
  return [
    answer(f(n.court), NC.COURT, "item"),
    choice(f(n.county), NC.COUNTY, "item", "county", { ownerQuestion: "NC-5" }),
    item(f(n.division), NC.DIVISION),
    global(f(n.name), P.FULL_NAME),
    global(f(n.address), P.STREET),
    global(f(n.address2), P.CITY),
    part(f(n.area), P.PHONE, "global", "areaCode", { ownerQuestion: "NC-3" }),
    part(f(n.phone), P.PHONE, "global", "phoneRest", { ownerQuestion: "NC-3" }),
    item(f(n.jail), NC.JAIL_ID),
    global(f(n.dob), P.DOB),
    global(f(n.ssn), P.SSN),
    item(f(n.arrest), NC.ARREST_DATE),
    ...CHARGE_FIELDS.map((c, i) => item(f(c), CHARGE_VARS[i]!)),
  ];
}

const agencies = (field: string): OfficialRule[] => [
  answer(field, NC.AGENCIES, "item", notOverflow, { ownerQuestion: "NC-2" }),
  capturedConstant(field, "See_Addendum*t*182698", OVERFLOW.nonConviction, { ownerQuestion: "NC-2" }),
];

export const nonConviction: OfficialRule[] = [
  // ---- AOC-497.2 petition, page 1 ----
  ...block("P", { court: "Court", county: "County", division: "Division", name: "NAME", address: "ADDRESS", address2: "address2", area: "area", phone: "phone number", jail: "Jail ID Number", dob: "Defendants Birthdate", ssn: "Defendants SSN", arrest: "ViolationArrest Date" }),
  // Grounds (#19-23). The widget names are misleading; mapped by position and printed text (doc, position check).
  check("P.check acquitted charges", NC_COND.ACQ),
  check("P.check chgs dismissed", NC_COND.DWP),
  check("P.check dismissed without", NC_COND.DWOP_F),
  check("P.check felony chg", NC_COND.DWOP_M),
  check("P.check no current chg", NC_COND.GJ),
  ...agencies("P.multiple agencies"),
  // #25, #26: one field name, one widget per page.
  item("P.Case  No", NC.CASE_NO),
  blank("P.signature date", "user"),
  blank("P.signature year", "user"),

  // ---- AOC-497 order ----
  item("O.Case No", NC.CASE_NO),
  ...block("O", { court: "Court", county: "County dropdown", division: "Division", name: "NAME", address: "ADDRESS", address2: "address2", area: "area code", phone: "phone number", jail: "Jail ID Number", dob: "Defendants Birthdate", ssn: "ssn", arrest: "ViolationArrest Date" }),
  // The Court's findings (#14-16, 23, 24, 30, 33) and its decision (#26, 27, 31, 32): blank for the judge (NC-1).
  ...blanks(["O.check sixty days", "O.check sixty  before filing", "O.check five years", "O.check offenses listed", "O.check felony chg", "O.check not current charges", "O.other charges"], "court", { ownerQuestion: "NC-1" }),
  ...agencies("O.requiring expungement"),
  ...blanks(["O.2_2", "O.undefined_2"], "court"),
  // #31, #32: one radio-style group (on-states Yes = denied, No = granted), the judge's decision.
  blank("O.check denied", "court"),
];
