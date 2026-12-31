// AOC-497.2 (petition, pages 1-2) and AOC-497 (order, pages 3-4).
import { above, all, belowLabel, consecutiveLines, onRuleUnder, rightOfLabel, type Expectation } from "../../helpers/placement-oracle.ts";
import { NON_CONVICTION, agenciesOr, caption, charges, defendant } from "./common.ts";

export const nonConviction: Expectation[] = [
  ...[1, 3].flatMap((page) => [...caption(page, NON_CONVICTION), ...defendant(page, NON_CONVICTION), ...charges(page, NON_CONVICTION.charges)]),
  // The agencies areas of this form have no rules: the text starts right under the printed request.
  { what: "agencies", page: 1, q: NON_CONVICTION.agencies, as: agenciesOr(1), at: all(belowLabel("facilities or arresting agencies.)", 30), consecutiveLines(16)) },
  { what: "case number", page: 2, q: NON_CONVICTION.caseNo, at: all(rightOfLabel({ text: "Case No.", column: "right" }), onRuleUnder()) },
  { what: "agencies", page: 4, q: NON_CONVICTION.agencies, as: agenciesOr(1), at: all(belowLabel("required expunging action has been completed:", 24), above("Judge"), consecutiveLines(16)) },
];

/** The statement on the petition that must be ticked for each way a case can end. */
export const ENDINGS: Record<string, string> = {
  "non-conviction-acquittal": "At least sixty (60) days prior to filing this Petition, the Defendant was acquitted",
  "non-conviction-with-prejudice": "At least sixty (60) days prior to filing this Petition, the above-listed charge(s) was/were dismissed with prejudice",
  "non-conviction-without-prejudice-felony": "For felony charges, at least three (3) years prior",
  "non-conviction-without-prejudice-misdemeanor": "For misdemeanor charges, at least one (1) year prior",
  "non-conviction-not-indicted": "The above-listed felony charge(s) originally filed in District Court has/have not resulted in an indictment",
};
