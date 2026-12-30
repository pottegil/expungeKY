// Petition app: loop configuration and the declarative routing table.
//
// The rules express the legal flow in docs/04-petition-app/README.md ("How the app works"), cross-checked against the recorded
// edges. Same principle as the eligibility app: a branch is taken only on an EXPLICIT answer (Yes / No / a named choice /
// a ticked box); a box that is unticked and a box that is absent are the same thing.
//
// UNANSWERED optional questions. The live eligibility app sends them to the end of the loop (the review screen). That has
// NOT been observed in the petition app, so every in-loop optional routing question here falls through to the review screen
// S47 as a default. Live checks (docs/08-live-checks/petition-checks.md) confirmed every such default except S56; confirmed
// routes carry a `verified` note. `provisional` stays available for any future unverified guess.
// Outside the loop only S68 is optional (unanswered -> S74, confirmed).

import type { AppDefinition, Expr, Route } from "../types.ts";

/** Author's readable variable names -> platform variable ids (docs/04-petition-app/variables.md). */
export const V = {
  FULL_NAME: "___ivn_4",
  ATTORNEY: "___ivn_82",
  SEE_SAMPLE: "___ivn_599",
  SKIP_TO_CHARGES: "___ivn_620",
  TYPE_OF_EXPUNGEMENT: "___ivn_16",
  NC_COURT: "___ivn_485",
  NC_PETITION_PROGRESS_CASE: "___ivn_662",
  M_COURT: "___ivn_479",
  M_PETITION_PROGRESS_CT: "___ivn_645",
  F_PETITION_PROGRESS_CHARGES: "___ivn_622",
  NC_PROGRESS_CHARGES: "___ivn_666",
  M_PROGRESS_PETITON_CHARGES: "___ivn_649",
  F_LOWER_COURT: "___ivn_44",
  NC_IN_OTHER_COURT: "___ivn_e99c07d2e8c44e16ba8128c1f0299462",
  M_WAS_IN_OTHER_COURT: "___ivn_03fc832455924db4934045bd6360546c",
  F_PROGRESS_LOWERCT_CHARGES: "___ivn_626",
  F_PARDON: "___ivn_6b93e2174bce45228f9318483dc47f7d",
  NC_TYPE_OF_RESOLUTION: "___ivn_261",
  NC_OTHER_CHG_SEE_PET: "___ivn_44b6b605596c4bd085d0c43044d364ec",
  M_OTHER_CT_PROGRESS: "___ivn_3fa97b591b7b4c78adb46a9279a653b8",
  F_PROGRESS_AGENCIES: "___ivn_634",
  F_ON_LIST: "___ivn_915b42cf0a2c450d966b936d8beb6028",
  NC_A_AFTER_7_14: "___ivn_550",
  NC_DM_PLEA_DEAL: "___ivn_464",
  NC_GJ_6_MO_AGO: "___ivn_292",
  M_VOID_SEAL: "___ivn_84e8094d2a09472282cfddb78b704341",
  M_VS_STATUTE: "___ivn_1254603fb4094071bf8bba6f3cb1d710",
  F_COND_DISC: "___ivn_359",
  F_CONV_LAST_5: "___ivn_243",
  F_PEND_CHG: "___ivn_244",
  F_FINISH_5_AGO: "___ivn_245",
  F_PROGESS_QUESTIONS: "___ivn_638",
  F_MULTIPLE_LIST_FELONIES: "___ivn_f7fcab5351fb47c2afed1d1f06631d55",
  F_CLASS_D: "___ivn_2f92a10573274b3487f1fb2626ff3dd6",
  NC_A_AFTER_STOP: "___ivn_540",
  NC_PROGRESS_AGENCIES: "___ivn_670",
  NC_DWP_AFTER_7_14: "___ivn_532",
  NC_DWOP_F_OR_M: "___ivn_284",
  M_FINIS_SENT_5YRS: "___ivn_2f1a61ebbf144312b1fddd48772e8805",
  F_SINGLE_INCIDENT: "___ivn_90add5f3c252404f9e36ed6f2559b694",
  F_SEVEN_EXCLUSIONS: "___ivn_9c2571ce23034a7496248a6b421c7687",
  NC_A_60_D: "___ivn_274",
  REDOCKET: "___ivn_201",
  NC_DWP_AFTER_STOP: "___ivn_528",
  NC_PEND_CHARGE: "___ivn_548",
  NC_DWOP_F_3_YR: "___ivn_288",
  NC_DWOP_M_1: "___ivn_290",
  M_PETITION_PROGRESS_AGENCIES: "___ivn_653",
  F_PROGRESS_EXTRA_INFO: "___ivn_630",
  IFP: "___ivn_406",
  NC_DWP_60D: "___ivn_298",
  M_SEX_OFF: "___ivn_368",
  M_5YR: "___ivn_369",
  M_ENHANC: "___ivn_370",
  M_ENHANC_PASS: "___ivn_376",
  M_PEND_CHG: "___ivn_372",
  WILL_LEAVE_FEEDBACK: "___ivn_226",
} as const;

const names: Record<string, string> = Object.fromEntries(Object.entries(V).map(([name, id]) => [id, name]));

const yes = (v: string): Expr => ({ op: "truthy", var: v });
/** Explicit "No" only: an unanswered question is not "No". */
const no = (v: string): Expr => ({ op: "no", var: v });
const is = (v: string, value: string): Expr => ({ op: "eq", var: v, value });
const ticked = (v: string, key: string): Expr => ({ op: "ticked", var: v, key });
const all = (...of: Expr[]): Expr => ({ op: "all", of });
const any = (...of: Expr[]): Expr => ({ op: "any", of });

const REVIEW = "S47";

const always = (to: string): Route => ({ rules: [], otherwise: to });
/** Box ticked -> `ifTicked`, unticked/absent -> `otherwise`. */
const box = (v: string, key: string, ifTicked: string, otherwise: string): Route => ({
  rules: [{ when: ticked(v, key), to: ifTicked }],
  otherwise,
});
/** Explicit Yes -> `ifYes`, explicit No -> `ifNo`, unanswered -> review screen (required questions never get there). */
const yesNo = (v: string, ifYes: string, ifNo: string): Route => ({
  rules: [
    { when: yes(v), to: ifYes },
    { when: no(v), to: ifNo },
  ],
  otherwise: REVIEW,
});
/** Same, for an OPTIONAL in-loop question: unanswered -> review screen (verified live). */
const yesNoOptional = (v: string, ifYes: string, ifNo: string): Route => ({
  ...yesNo(v, ifYes, ifNo),
  verified: { vars: [v], evidence: "docs/08-live-checks/petition-checks.md section 1, raw/pet3_C_t6_S63_unanswered" },
});
/** Radio with named choices; an unmatched/unanswered radio goes to the review screen (required radios cannot be unanswered). */
const choice = (v: string, pairs: [string, string][], otherwise = REVIEW): Route => ({
  rules: pairs.map(([value, to]) => ({ when: is(v, value), to })),
  otherwise,
});

// Felony Affirmations (S41): eligible = no conviction in the last 5 years, no pending charges, sentence finished 5+ years ago.
// F_Cond_Disc (conditional discharge) does not change the route (the capture shows identical results for Yes and No).
const felonyEligible: Expr = all(no(V.F_CONV_LAST_5), no(V.F_PEND_CHG), yes(V.F_FINISH_5_AGO));
// Misdemeanor Affirmations (S70): not a sex offense, no conviction in the last 5 years, no pending charges, and the offense is
// either not enhanceable or its enhancement period has passed.
const misdemeanorEligible: Expr = all(
  no(V.M_SEX_OFF),
  no(V.M_5YR),
  no(V.M_PEND_CHG),
  any(no(V.M_ENHANC), all(yes(V.M_ENHANC), yes(V.M_ENHANC_PASS))),
);

export const petitionDef: AppDefinition = {
  key: "petition",
  start: "S01",
  end: "S78",
  names,
  // S76: yes/no WILL_LEAVE_FEEDBACK, then the text area ___ivn_240 (Feedback, max 400) and the optional email ___ivn_241 (User_Email).
  feedback: { screen: "S76", message: "___ivn_240", email: "___ivn_241", optIn: { var: V.WILL_LEAVE_FEEDBACK } },
  loop: {
    variable: "___ivn_14",
    first: "S04",
    review: REVIEW,
    // Welcome, personal information, lawyer + sample preview (and the sample screen) come before the loop; the closing
    // sequence after the review screen is asked once.
    outside: ["S01", "S02", "S03", "S05", "S59", "S67", "S68", "S73", "S74", "S76", "S77", "S78"],
  },
  routing: {
    S01: always("S02"),
    S02: always("S03"),
    S03: box(V.SEE_SAMPLE, "Yes", "S05", "S04"), // optional preview of the user's information on a sample petition
    S05: always("S04"),

    // ---- start of each petition ----
    S04: box(V.SKIP_TO_CHARGES, "Yes", "S07", "S06"), // unticked: three background screens first
    S06: always("S08"),
    S08: always("S12"),
    S12: always("S18"),
    S18: always("S07"),
    // Type of case. Optional radio: unanswered goes to the review screen (verified live).
    S07: {
      rules: [
        { when: is(V.TYPE_OF_EXPUNGEMENT, "Felony"), to: "S09" },
        { when: is(V.TYPE_OF_EXPUNGEMENT, "Misdemeanor"), to: "S11" },
        { when: is(V.TYPE_OF_EXPUNGEMENT, "Non Conviction"), to: "S10" },
      ],
      otherwise: REVIEW,
      verified: { vars: [V.TYPE_OF_EXPUNGEMENT], evidence: "docs/08-live-checks/petition-checks.md section 1, raw/pet3_A_t0_S07_unanswered" },
    },

    // ---- felony conviction ----
    S09: always("S13"),
    S13: box(V.F_PETITION_PROGRESS_CHARGES, "Yes.", "S20", "S19"), // preview, then back to S19
    S20: always("S19"),
    S19: choice(V.F_LOWER_COURT, [
      ["F Lower Court Yes", "S25"],
      ["F Lower Court NO", "S26"],
    ]),
    S25: box(V.F_PROGRESS_LOWERCT_CHARGES, "Yes", "S31", "S26"),
    S31: always("S26"),
    // Pardon: Yes -> agencies. No -> is the felony on the list of eligible felonies?
    S26: yesNo(V.F_PARDON, "S32", "S33"),
    S33: yesNo(V.F_ON_LIST, "S43", "S44"),
    S43: yesNo(V.F_MULTIPLE_LIST_FELONIES, "S54", "S32"), // more than one: series from a single incident?
    S54: yesNo(V.F_SINGLE_INCIDENT, "S32", "S65"), // single incident -> agencies; separate -> rehabilitation questions
    S44: yesNo(V.F_CLASS_D, "S55", REVIEW), // not a class D felony: no petition
    S55: yesNo(V.F_SEVEN_EXCLUSIONS, REVIEW, "S66"), // serious class D features: no petition
    S66: always("S65"), // more than one felony? (both answers lead to the rehabilitation questions)
    S65: box(V.F_PROGRESS_EXTRA_INFO, "Yes", "S72", "S32"),
    S72: always("S32"),
    S32: box(V.F_PROGRESS_AGENCIES, "Yes.", "S42", "S41"),
    S42: always("S41"),
    // Affirmations: the preview box leads to S52 whatever the answers; otherwise eligible -> installment plan question S79
    // (added by the rebuild) and then the final petition S53; else no petition.
    S41: {
      rules: [
        { when: ticked(V.F_PROGESS_QUESTIONS, "Yes"), to: "S52" },
        { when: felonyEligible, to: "S79" },
      ],
      otherwise: REVIEW,
      verified: {
        vars: [V.F_CONV_LAST_5, V.F_PEND_CHG, V.F_FINISH_5_AGO],
        evidence: "docs/08-live-checks/petition-checks.md section 1, raw/pet3_A_t1_S41_243_unanswered, _t2_S41_244_, _t3_S41_245_ (any one unanswered -> S47)",
      },
    },
    S52: { rules: [{ when: felonyEligible, to: "S79" }], otherwise: REVIEW }, // preview: only an eligible set of answers continues to the petition
    S79: always("S53"), // installment payment plan (all optional): every answer, or none, continues to the petition
    S53: always(REVIEW),

    // ---- misdemeanor ----
    S11: box(V.M_PETITION_PROGRESS_CT, "Yes", "S17", "S16"),
    S17: always("S16"),
    S16: box(V.M_PROGRESS_PETITON_CHARGES, "Yes", "S24", "S23"),
    S24: always("S23"),
    S23: yesNo(V.M_WAS_IN_OTHER_COURT, "S29", "S30"),
    S29: box(V.M_OTHER_CT_PROGRESS, "yes", "S39", "S30"),
    S39: always("S30"),
    S30: always("S40"), // conditionally discharged? (both answers lead on)
    S40: yesNo(V.M_VOID_SEAL, "S50", "S51"), // voided and sealed (statute 275/276 asked on the same screen) -> victims
    S51: yesNo(V.M_FINIS_SENT_5YRS, "S50", REVIEW), // not finished 5+ years ago: no petition
    S50: always("S64"),
    S64: box(V.M_PETITION_PROGRESS_AGENCIES, "Yes", "S71", "S70"),
    S71: always("S70"),
    // Affirmations (S70): eligible -> final misdemeanor petition S75, else no petition.
    S70: {
      rules: [{ when: misdemeanorEligible, to: "S75" }],
      otherwise: REVIEW,
      verified: { vars: [V.M_ENHANC_PASS], evidence: "docs/08-live-checks/petition-checks.md section 1, raw/pet3_B_t4_S70_376_unanswered" },
    },
    S75: always(REVIEW),

    // ---- case ended without a conviction ----
    S10: box(V.NC_PETITION_PROGRESS_CASE, "Yes", "S15", "S14"),
    S15: always("S14"),
    S14: box(V.NC_PROGRESS_CHARGES, "Yes", "S22", "S21"),
    S22: always("S21"),
    S21: box(V.NC_IN_OTHER_COURT, "yes", "S28", "S27"), // "other court" box -> other case details
    S28: box(V.NC_OTHER_CHG_SEE_PET, "yes", "S38", "S27"),
    S38: always("S27"),
    S27: choice(V.NC_TYPE_OF_RESOLUTION, [
      ["Acquittal", "S34"],
      ["DWP", "S35"],
      ["DWOP", "S35"],
      ["Ref_GJ", "S36"],
      ["NC_Deferred", "S37"],
    ]),
    S37: always(REVIEW), // deferred prosecution: information only, no petition
    // acquittal
    S34: choice(V.NC_A_AFTER_7_14, [
      ["No", "S46"],
      ["Yes", "S45"], // automatic-expungement offer
    ]),
    S45: choice(V.NC_A_AFTER_STOP, [
      ["Yes", REVIEW], // user stops here
      ["No", "S56"],
    ]),
    // "60 days passed?" is optional; answered Yes, answered No and UNANSWERED all lead to the agencies screen
    // (live check 2026-11-13, raw/pet3_C_t5_S56_unanswered: the earlier guess "review screen" was refuted).
    S56: {
      rules: [],
      otherwise: "S46",
      verified: { vars: [V.NC_A_60_D], evidence: "docs/08-live-checks/petition-checks.md section 1, raw/pet3_C_t5_S56_unanswered" },
    },
    // dismissed with / without prejudice: plea deal? Yes -> no petition
    S35: {
      rules: [
        { when: is(V.NC_DM_PLEA_DEAL, "Yes"), to: REVIEW },
        { when: all(is(V.NC_DM_PLEA_DEAL, "No."), is(V.NC_TYPE_OF_RESOLUTION, "DWP")), to: "S48" },
        { when: all(is(V.NC_DM_PLEA_DEAL, "No."), is(V.NC_TYPE_OF_RESOLUTION, "DWOP")), to: "S49" },
      ],
      otherwise: REVIEW,
    },
    S48: choice(V.NC_DWP_AFTER_7_14, [
      ["No", "S61"],
      ["Yes", "S60"],
    ]),
    S60: choice(V.NC_DWP_AFTER_STOP, [
      ["Yes", REVIEW],
      ["No", "S69"],
    ]),
    S69: {
      // 60 days passed? Both answers go on to S61 (which remembers a "No" here)
      rules: [{ when: any(is(V.NC_DWP_60D, "Yes"), is(V.NC_DWP_60D, "No")), to: "S61" }],
      otherwise: REVIEW,
    },
    S49: choice(V.NC_DWOP_F_OR_M, [
      ["Felony", "S62"],
      ["Misdemeanor", "S63"],
    ]),
    S62: yesNo(V.NC_DWOP_F_3_YR, "S61", REVIEW), // felony: more than 3 years ago?
    S63: yesNoOptional(V.NC_DWOP_M_1, "S61", REVIEW), // misdemeanor: more than 1 year ago?
    // Pending charges or further proceedings? Yes -> no petition. No -> agencies, except when the user came through the
    // "automatic expungement" path and answered No to "60 days passed?" (S69): then no petition.
    S61: {
      rules: [
        { when: yes(V.NC_PEND_CHARGE), to: REVIEW },
        {
          when: all(no(V.NC_PEND_CHARGE), is(V.NC_DWP_AFTER_7_14, "Yes"), is(V.NC_DWP_AFTER_STOP, "No"), is(V.NC_DWP_60D, "No")),
          to: REVIEW,
        },
        { when: no(V.NC_PEND_CHARGE), to: "S46" },
      ],
      otherwise: REVIEW,
    },
    S36: yesNo(V.NC_GJ_6_MO_AGO, "S46", REVIEW), // grand jury: more than 6 months ago?
    S46: box(V.NC_PROGRESS_AGENCIES, "Yes", "S58", "S57"),
    S58: always("S57"),
    S57: always(REVIEW),

    // ---- loop review, then the closing sequence ----
    S47: always("S59"),
    S59: {
      rules: [
        { when: yes(V.REDOCKET), to: "S67" }, // a case in Jefferson County District Court: re-docket form
        { when: no(V.REDOCKET), to: "S68" },
      ],
      otherwise: "S68", // required question; cannot be unanswered
    },
    S67: always("S68"),
    // In Forma Pauperis motion? Optional. Unanswered is treated like No (skip the motion), verified live; outside the loop.
    S68: {
      rules: [{ when: yes(V.IFP), to: "S73" }],
      otherwise: "S74",
      verified: { vars: [V.IFP], evidence: "docs/08-live-checks/petition-checks.md section 1, raw/pet3_C_t7_S68_unanswered" },
    },
    S73: always("S74"),
    S74: always("S76"),
    S76: always("S77"), // feedback yes/no: both answers lead to the thank-you screen
    S77: always("S78"),
  },
};
