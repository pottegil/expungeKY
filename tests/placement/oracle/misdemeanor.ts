// AOC-496.2 (petition, pages 1-2) and AOC-496 (order, pages 3-4).
import { above, all, baseline, belowLabel, consecutiveLines, locate, onRuleUnder, rightOfLabel, type Expectation, type Relation } from "../../helpers/placement-oracle.ts";
import { MISDEMEANOR, agenciesOr, caption, charges, countyName, defendant, q } from "./common.ts";

/** The upper of the two short rules at the top right of the second pages (the court's blank captions it "County"). */
const ruleOverCaseNo: Relation = (p, hit) => {
  const l = locate(p, { text: "Case No.", column: "right" }).words.at(-1)!;
  const d = baseline(l) - baseline(hit.words[0]!);
  return d < 12 || d > 30 || hit.words[0]!.x0 < l.x1 - 2 ? "is not on the rule over the case number" : null;
};

export const misdemeanor: Expectation[] = [
  ...caption(1, MISDEMEANOR),
  ...defendant(1, MISDEMEANOR, { city: "boxes", phone: "typed" }),
  ...charges(1, MISDEMEANOR.charges),
  { what: "victims", page: 1, q: q("S50", "List name and addresses of any victims"), at: all(rightOfLabel("Victims:"), above("Persons with relevant information:"), onRuleUnder(), consecutiveLines(24)) },
  { what: "persons with information", page: 1, q: q("S50", "persons with relevant information"), at: all(belowLabel("Persons with relevant information:", 24), onRuleUnder(), consecutiveLines(24)) },
  { what: "county", page: 2, q: MISDEMEANOR.county, as: countyName, at: all(ruleOverCaseNo, onRuleUnder()) },
  { what: "case number", page: 2, q: MISDEMEANOR.caseNo, at: all(rightOfLabel({ text: "Case No.", column: "right" }), onRuleUnder()) },
  { what: "agencies", page: 2, q: MISDEMEANOR.agencies, as: agenciesOr(1), at: all(belowLabel("regarding these charges:", 24), above("Note: Defendant/Petitioner must sign"), onRuleUnder(), consecutiveLines(24)) },
  ...caption(3, MISDEMEANOR),
  ...defendant(3, MISDEMEANOR, { city: "boxes", phone: "typed", arrestLabel: "Arrest Date:" }),
  ...charges(3, MISDEMEANOR.charges),
  { what: "county", page: 4, q: MISDEMEANOR.county, as: countyName, at: all(ruleOverCaseNo, onRuleUnder()) },
  { what: "case number", page: 4, q: MISDEMEANOR.caseNo, at: all(rightOfLabel({ text: "Case No.", column: "right" }), onRuleUnder()) },
  { what: "agencies", page: 4, q: MISDEMEANOR.agencies, as: agenciesOr(1), at: all(belowLabel("above-named Defendant and offense(s):", 24), above("Judge"), onRuleUnder(), consecutiveLines(24)) },
];

/** Words of item 6 after the box that belongs to each ground. */
export const ITEM_6: Record<string, string> = {
  "misdemeanor-five-years": "is filed no sooner than five (5) years after completion",
  "misdemeanor-five-years-discharged": "is filed no sooner than five (5) years after completion",
  "misdemeanor-218A-275": "involves Defendant's 1st conviction for possession of controlled substances voided under KRS 218A.275(8)",
  "misdemeanor-218A-276": "involves a conviction for possession of marijuana",
};
