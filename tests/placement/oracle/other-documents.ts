// The fee waiver (AOC-026), the Jefferson re-docket form, the addenda and the sample petition.
import { above, aboveLabel, all, areaCodeInParentheses, belowLabel, consecutiveLines, insideBox, leftOfLabel, near, onRuleUnder, rightOfLabel, type Expectation, type Relation } from "../../helpers/placement-oracle.ts";
import { LOWER_COURT } from "./felony.ts";
import { FELONY, MISDEMEANOR, NON_CONVICTION, YOU, asTyped, caption, cityAndState, defendant, phoneSplit, q, zipOnly, type CaseQuestions } from "./common.ts";
import { misdemeanor } from "./misdemeanor.ts";

// ---- fee waiver --------------------------------------------------------------------------------------------------------

/** `only`: the case questions of the session's one petition; null when there are several (the caption stays blank). */
export const feeWaiver = (only: CaseQuestions | null): Expectation[] => [
  ...[1, 3].flatMap((page) => [
    ...(only ? caption(page, only, { item: 0 }) : []),
    { what: "plaintiff", page, fixed: "COMMONWEALTH OF KENTUCKY", at: all(leftOfLabel("PLAINTIFF/PETITIONER"), onRuleUnder()) },
    { what: "defendant", page, q: YOU.name, at: all(leftOfLabel("DEFENDANT/RESPONDENT"), onRuleUnder()) },
  ]),
  { what: "name", page: 1, q: YOU.name, at: all(rightOfLabel("NAME:"), onRuleUnder()) },
  { what: "street", page: 1, q: YOU.street, at: all(rightOfLabel("ADDRESS:"), onRuleUnder()) },
  { what: "city, state, zip", page: 1, q: YOU.city, at: all(belowLabel("ADDRESS:", 22), above("DOB:"), onRuleUnder()) },
  { what: "date of birth", page: 1, q: YOU.dob, at: all(rightOfLabel("DOB:"), onRuleUnder()) },
  { what: "phone", page: 1, q: YOU.phone, as: phoneSplit, at: all(rightOfLabel("Telephone:"), areaCodeInParentheses("Telephone:"), onRuleUnder()) },
  { what: "affiant's name", page: 2, q: YOU.name, at: all(aboveLabel("Affiant's Name (print or type)", 24), onRuleUnder()) },
];

// ---- re-docket form ----------------------------------------------------------------------------------------------------

export const redocket = (lawyer: boolean): Expectation[] => [
  { what: "name", page: 1, q: YOU.name, at: all(aboveLabel("Petitioner Name", 26), onRuleUnder(14)) },
  { what: "date of birth", page: 1, q: YOU.dob, at: all(aboveLabel("Date of Birth", 26), onRuleUnder(14)) },
  { what: "SSN", page: 1, q: YOU.ssn, at: aboveLabel("SSN", 26, 7) },
  { what: "phone", page: 1, q: YOU.phone, at: aboveNoRule("Phone #", 26) },
  { what: "street", page: 1, q: YOU.street, at: aboveLabel("Address", 26, 6, 10) },
  { what: "city and state", page: 1, q: YOU.city, as: cityAndState, at: aboveLabel("City", 26, 22) },
  { what: "zip", page: 1, q: YOU.city, as: zipOnly, at: aboveLabel("Zip", 26, 22) },
  ...(lawyer
    ? [
        { what: "printed name of attorney", page: 1, fixed: "SEE BELOW", at: all(aboveLabel("Printed name of Attorney", 30), onRuleUnder(20)) },
        { what: "attorney address", page: 1, fixed: "SEE BELOW", at: all(rightOfLabel("Attorney Address:", { up: 9, down: 9, gap: 90 }), insideBox()) },
        { what: "attorney phone", page: 1, fixed: "SEE BELOW", at: all(rightOfLabel("Attorney Phone #", { up: 9, down: 9, gap: 90 }), insideBox()) },
        // The label and the answer are one line, in the clear space between the attorney box and "Deputy Clerk:".
        { what: "ATTORNEY label", page: 1, fixed: "ATTORNEY:", at: all(belowLabel("Attorney Address:", 50), above("Deputy Clerk:")) },
        { what: "lawyer", page: 1, q: YOU.lawyer, at: all(belowLabel("Attorney Address:", 50), above("Deputy Clerk:"), near("Deputy Clerk:", [40, 140], [-38, -10])) },
      ]
    : []),
];
function aboveNoRule(label: string, within: number): Relation {
  // The phone number starts left of its short rule; the caption stands under its end.
  return all((p, hit) => aboveLabel(label, within)({ ...p, rules: [] }, hit), belowLabel("Case Number:", 200), onRuleOverlap);
}
const onRuleOverlap: Relation = (p, hit) => {
  const a = hit.words[0]!;
  const b = hit.words.at(-1)!;
  return p.rules.some((r) => r.y > a.y0 && r.y < a.y1 + 12 && Math.min(r.x1, b.x1) - Math.max(r.x0, a.x0) > 0.5 * (b.x1 - a.x0)) ? null : "is not over a rule";
};

// ---- addenda -----------------------------------------------------------------------------------------------------------

/** Caption and defendant block of an addendum (older layout: answers stand higher over their rules). */
const block = (c: CaseQuestions, phone: "typed" | "split" = "typed"): Expectation[] => [
  ...asTyped(caption(1, c, { tol: { up: 11 }, rule: 14, left: 16 })),
  ...defendant(1, null, { phone, tol: { up: 11 }, rule: 14 }),
];
const freeText = (c: string, text: string): Expectation => ({ what: "additional information", page: 1, q: q(c, text), at: near("NAME", [-10, 60], [-24, 4]) });

const RELATED = {
  misdemeanor: { caseNo: q("S29", "What was the case number in that court"), charges: [q("S29", "What was the first charge"), ...[1, 2, 3, 4, 5].map((n) => q("S29", "List additional charges, if any", n))] },
  nonConviction: { caseNo: q("S28", "What was the case number"), charges: [q("S28", "What was your first charge"), ...[1, 2, 3, 4, 5].map((n) => q("S28", "List any additional charges", n))] },
};

const proceedings = (r: { caseNo: ReturnType<typeof q>; charges: ReturnType<typeof q>[] }, caseLabel: string): Expectation[] => [
  { what: "case number in the other court", page: 1, q: r.caseNo, at: all(rightOfLabel(caseLabel, { up: 14 }), onRuleUnder(16)) },
  ...r.charges.map((question, i) => ({ what: `charge ${i + 1} in the other court`, page: 1, q: question, at: all(rightOfLabel({ text: "CHARGE:", nth: i + 1 }, { up: 16 }), onRuleUnder(18)) })),
];

export const misdemeanorAddendum: Expectation[] = [
  ...block(MISDEMEANOR),
  { what: "related case number", page: 1, q: RELATED.misdemeanor.caseNo, as: (t) => `RELATED CASE NO- ${t}`, gap: 30, at: all(belowLabel("(ATTACH TO PETITION AND ORDER)", 24), above("Case No.")) },
  ...proceedings(RELATED.misdemeanor, "CASE NUMBER:"),
];
export const nonConvictionAddendum: Expectation[] = [
  ...block(NON_CONVICTION, "split"),
  freeText("S02", "Any additional Information"),
  { what: "related case number", page: 1, q: RELATED.nonConviction.caseNo, as: (t) => `Related Case No. ${t}`, at: all(near("PROCEEDINGS", [60, 200], [-8, 12]), above("Case No.")) },
  ...proceedings(RELATED.nonConviction, "CASE NUMBER"),
];

const agencies = (question: ReturnType<typeof q>, heading = "LIBRARIES AND ARCHIVES"): Expectation => ({
  what: "full agencies list",
  page: 1,
  q: question,
  at: all(belowLabel(heading, 36), consecutiveLines(16)),
});
/** On the line of COMMONWEALTH OF KENTUCKY, before PLAINTIFF. */
const besideCaption = rightOfLabel("COMMONWEALTH OF KENTUCKY", { up: 6, down: 8, gap: 60 });

export const felonyAgencies: Expectation[] = [
  ...block(FELONY),
  freeText("S02", "Any additional Information"),
  { what: "additional case information", page: 1, q: q("S09", "List any additional Information"), at: near("ADDRESS", [30, 90], [-4, 16]) },
  { what: "lower court case number", page: 1, q: LOWER_COURT.caseNo, as: (t) => `LOWER CT CASE NO. ${t}`, at: besideCaption },
  agencies(FELONY.agencies, "LIBRARIES AND ARCHIVES,"),
];
export const misdemeanorAgencies: Expectation[] = [
  ...block(MISDEMEANOR),
  { what: "related case number", page: 1, q: RELATED.misdemeanor.caseNo, as: (t) => `RELATED CASE NO- ${t}`, gap: 30, at: all(belowLabel("(ATTACH TO PETITION AND ORDER)", 26), above("Case No.")) },
  agencies(MISDEMEANOR.agencies),
];
export const nonConvictionAgencies: Expectation[] = [
  ...block(NON_CONVICTION, "split"),
  freeText("S02", "Any additional Information"),
  { what: "related case number", page: 1, q: RELATED.nonConviction.caseNo, as: (t) => `Related Case No. ${t}`, at: besideCaption },
  agencies(NON_CONVICTION.agencies),
];

// ---- sample petition ---------------------------------------------------------------------------------------------------

/** The official misdemeanor petition and order with the personal information only: no case has been entered yet. */
export const samplePetition: Expectation[] = misdemeanor;
