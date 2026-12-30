// AOC-496.3 (application, pages 1-3) and AOC-496.4 (order, pages 4-7).
import { above, all, belowLabel, consecutiveLines, onRuleUnder, rightOfLabel, type Expectation, type Label } from "../../helpers/placement-oracle.ts";
import { FELONY, agenciesOr, caption, charges, defendant, q } from "./common.ts";

export const LOWER_COURT = {
  caseNo: q("S25", "What was the case Number"),
  charges: [q("S25", "List all charges in the District Court"), ...[1, 2, 3, 4, 5].map((n) => q("S25", "Other Charges, if any", n))],
};

const lines = (first: ReturnType<typeof all>, until: Label) => all(first, above(until), onRuleUnder(), consecutiveLines(24));

const SECTION_7: [string, string, ReturnType<typeof all>, Label][] = [
  ["7a programs in prison", "Did you complete any rehabilitative activities/programs in prison?", rightOfLabel("classes, work programs)"), "Since you have been released,"],
  ["7b programs since release", "Since your release have you participated", rightOfLabel("participated in any rehabilitative activities/programs?"), "How have you changed"],
  ["7c how you changed", "How have you changed since being convicted", rightOfLabel("convicted or released (if incarcerated)?"), "Give examples of how"],
  ["7d law-abiding life", "Give examples of how you have been living", rightOfLabel("life since being convicted/released."), "What impact has a felony"],
  ["7e impact", "What impact has a felony conviction had", rightOfLabel("felony conviction had on your life?"), "If expungement is granted, how"],
  ["7f difference", "how will this make a difference in your life", rightOfLabel("make a difference in your life?"), "Is there anything else you would"],
  ["7g anything else", "Is there anything else you would like the Court to know", belowLabel("whether to grant or deny this Application?", 24), "The Defendant moves that this Application"],
];

export const felony: Expectation[] = [
  ...[1, 4].flatMap((page) => [
    ...caption(page, FELONY),
    ...defendant(page, FELONY),
    ...charges(page, FELONY.charges),
    { what: "lower court case number", page, q: LOWER_COURT.caseNo, at: all(rightOfLabel("CASE NO.:"), onRuleUnder()) },
    ...charges(page, LOWER_COURT.charges, 2),
  ]),
  { what: "victims", page: 2, q: q("S13", "List the names and addresses of all victims"), at: lines(rightOfLabel("Victims:"), "(Complete this section only") },
  ...SECTION_7.map(([what, label, at, until]) => ({ what, page: 2, q: q("S65", label), at: lines(at, until) })),
  { what: "agencies", page: 2, q: FELONY.agencies, as: agenciesOr(4), at: all(belowLabel("facilities or arresting agencies.)", 24), onRuleUnder(), consecutiveLines(24)) },
  ...[5, 6, 7].map((page) => ({ what: "case number", page, q: FELONY.caseNo, at: all(rightOfLabel({ text: "Case No.", column: "right" }), onRuleUnder()) })),
  { what: "agencies", page: 7, q: FELONY.agencies, as: agenciesOr(5), at: lines(belowLabel("required Expungement has been completed:", 24), "Judge") },
];

/** Words of the application's item 2 and of the order's item B beside the box that belongs to each ground. */
export const GROUNDS: Record<string, { application: string; order: string }> = {
  "felony-single": { application: "the offense is one of the eligible offenses listed in KRS 431.073(1)(a).", order: "The above-listed offense is one of the eligible offenses listed in KRS 431.073(1)(a)." },
  "felony-series": { application: "the offenses are a series of eligible offenses listed in KRS 431.073(1)(a)", order: "The above-listed offenses are a series of eligible offenses listed in KRS 431.073(1)(a)" },
  "felony-pardon": { application: "a full pardon has been granted by the Governor", order: "A full pardon has been granted by the Governor." },
  "felony-class-d": { application: "the offense is an eligible offense under KRS 431.073(1)(d).", order: "The above-listed offense is an eligible offense pursuant to KRS 431.073(1)(d)." },
  "felony-class-d-multiple": { application: "the offenses are multiple eligible offenses under KRS 431.073(1)(d).", order: "The above-listed offenses are multiple eligible offenses pursuant to KRS 431.073(1)(d)." },
  "felony-listed-separate": { application: "the offenses are multiple eligible offenses under KRS 431.073(1)(d).", order: "The above-listed offenses are multiple eligible offenses pursuant to KRS 431.073(1)(d)." },
};

// ---- installment plan (page 3; the interview asks it on screen S79) ----------------------------------------------------

export const INSTALLMENT_REQUEST = "The Defendant requests that the Court establish an installment plan";
/** The printed word beside the box of each frequency. */
export const INSTALLMENT_FREQUENCY: Record<string, string> = {
  weekly: "weekly",
  every_other_week: "every other week",
  twice_per_month: "twice per month",
  monthly: "monthly",
  other: "other",
};
const PLAN = "REQUEST FOR INSTALLMENT PAYMENT PLAN";
/** Amount and description of the plan; nothing when the screen was not answered. */
export function installment(answers: Record<string, unknown> | undefined): Expectation[] {
  const text = (v: string) => (typeof answers?.[v] === "string" ? (answers[v] as string) : undefined);
  return [
    { what: "installment amount", page: 3, value: text("x_installment_amount")?.replace(/^\s*\$\s*/, ""), at: all(rightOfLabel("Defendant requests to pay $"), onRuleUnder()) },
    { what: "other frequency", page: 3, value: text("x_installment_other"), at: all(rightOfLabel({ text: "other", under: PLAN, column: "left", nth: 2 }), onRuleUnder()) },
  ];
}
