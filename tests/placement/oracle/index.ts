// Which expectations apply to a document of a session.
import type { State } from "../../../src/engine/index.ts";
import type { Expectation } from "../../helpers/placement-oracle.ts";
import { answerTo } from "../../helpers/placement-scenarios.ts";
import { FELONY, MISDEMEANOR, NON_CONVICTION, YOU } from "./common.ts";
import { felony, installment } from "./felony.ts";
import { misdemeanor } from "./misdemeanor.ts";
import { nonConviction } from "./non-conviction.ts";
import { feeWaiver, felonyAgencies, misdemeanorAddendum, misdemeanorAgencies, nonConvictionAddendum, nonConvictionAgencies, redocket, samplePetition } from "./other-documents.ts";

/** Kentucky case kind of a committed petition, by which case-number question was answered. */
function onlyPetition(state: State) {
  if (state.items.length !== 1) return null;
  return [FELONY, MISDEMEANOR, NON_CONVICTION].find((c) => answerTo(state, c.caseNo, 0) !== undefined) ?? null;
}

export function oracleFor(key: string, state: State): Expectation[] {
  switch (key) {
    case "felony":
      return [...felony, ...installment(state.draftItem?.answers)];
    case "misdemeanor":
      return misdemeanor;
    case "non-conviction":
      return nonConviction;
    case "in-forma-pauperis":
      return feeWaiver(onlyPetition(state));
    case "redocket":
      return redocket(answerTo(state, YOU.lawyer) !== undefined);
    case "sample-petition":
      return samplePetition;
    case "misdemeanor-addendum":
      return misdemeanorAddendum;
    case "non-conviction-addendum":
      return nonConvictionAddendum;
    case "felony-agencies-addendum":
      return felonyAgencies;
    case "misdemeanor-agencies-addendum":
      return misdemeanorAgencies;
    case "non-conviction-agencies-addendum":
      return nonConvictionAgencies;
    default:
      throw new Error(`no oracle for ${key}`);
  }
}
