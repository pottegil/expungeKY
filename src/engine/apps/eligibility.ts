// Eligibility app: loop configuration and the declarative routing table.
//
// The rules express the legal flow described in docs/03-eligibility-app/README.md ("How the app works"), not a lookup of
// recorded paths. Every rule reads answers that the README names as deciding the route. Screens whose answers all lead to
// the same place (S14, S21, S25, S28, S32-S34, S36-S39) have only a default.
//
// The capture has no routing rules, only observed transitions; the cases it never recorded are listed by the
// coverage report in tests/flow-eligibility.test.ts.

import type { AppDefinition, Expr, Route } from "../types.ts";

/** Author's readable variable names -> platform variable ids (docs/03-eligibility-app/variables.md). */
export const V = {
  INTRO: "___ivn_68",
  F_M_NC: "___ivn_122",
  F_PARDON: "___ivn_110",
  M_VOID: "___ivn_147",
  NC_TYPE: "___ivn_149",
  F_FIN_SENT_5YRS: "___ivn_88",
  F_EXCLUDED: "___ivn_118",
  M_FIVE_YR: "___ivn_136",
  M_FIN_SENT_5YRS: "___ivn_145",
  NC_A_AFTER_7_14: "___ivn_181",
  NC_A_STOP_APP: "___ivn_220",
  NC_DWP_AFTER_7_14: "___ivn_184",
  NC_DWP_AFTER_STOP: "___ivn_222",
  NC_DWOP_FURTHER: "___ivn_61",
  NC_GJ_FURTHER: "___ivn_51",
  NC_OTHER: "___ivn_70",
  F_CLEAN_FIVE_YR: "___ivn_72",
  M_PENDING: "___ivn_158",
  NC_A_OVER: "___ivn_20",
  NC_DWP_FURTHER: "___ivn_39",
  NC_DWOP_DEAL: "___ivn_54",
  NC_GJ_6MO: "___ivn_64",
  F_PENDING: "___ivn_155",
  F_PRINTOUT: "___ivn_ce1402f53a4446068c75d0c17833bffe",
  F_PRINTOUT_LABEL: "___ivn_37ccfd9fb7e449c4a3d9f9590e5f7ca7",
  NC_FEEDBACK: "___ivn_127",
  USER_FEEDBACK: "___ivn_130",
  USER_EMAIL: "___ivn_131",
  M_IS_ENHANC: "___ivn_101",
  NC_A_60_DAYS: "___ivn_22",
  NC_DWP_DEAL: "___ivn_48",
  NC_DWOP_F_M: "___ivn_201",
  M_ENHANC_EXPIRED: "___ivn_97",
  M_SEX_OFF: "___ivn_84",
  M_CHILD: "___ivn_85",
  M_WANT_PRINTOUT: "___ivn_225",
  M_PRINTOUT_CASE_ID: "___ivn_227",
  NC_DWP_60_DAYS: "___ivn_42",
  NC_DWOP_3YEARS: "___ivn_57",
  NC_DWOP_M_1YR: "___ivn_193",
  F_GET_PRINTOUT_PARDON: "___ivn_233",
} as const;

const names: Record<string, string> = Object.fromEntries(Object.entries(V).map(([name, id]) => [id, name]));

const yes = (v: string): Expr => ({ op: "truthy", var: v });
/** Explicit "No" only: an unanswered question is not "No". */
const no = (v: string): Expr => ({ op: "no", var: v });
const is = (v: string, value: string): Expr => ({ op: "eq", var: v, value });
const ticked = (v: string, key: string): Expr => ({ op: "ticked", var: v, key });
const all = (...of: Expr[]): Expr => ({ op: "all", of });

const REVIEW = "S16";

/** Question + optional "stop" box (shown only after answering Yes to the question): ticked -> review, else `next`. */
const yesNoStop = (q: string, box: string, key: string, next: string): Route => ({
  rules: [
    { when: all(yes(q), ticked(box, key)), to: REVIEW },
    { when: no(q), to: next },
    { when: yes(q), to: next },
  ],
  otherwise: REVIEW,
});

/** Always the same next screen. */
const always = (to: string): Route => ({ rules: [], otherwise: to });
/**
 * Explicit Yes -> `ifYes`, explicit No -> `ifNo`; anything else (the question left unanswered) falls through to the end of
 * the loop, the review screen. Live check 2026-11-13 (docs/08-live-checks/unanswered-routes.md) observed this for all 11
 * optional yes/no and radio questions (S02, S03, S04, S06, S07, S08, S09, S15, S24, S25, S30). The other question screens'
 * main questions are required, so validation stops an unanswered submit before routing; the same rule is applied to them
 * for consistency (unobserved, unreachable).
 */
const yesNo = (v: string, ifYes: string, ifNo: string): Route => ({
  rules: [
    { when: yes(v), to: ifYes },
    { when: no(v), to: ifNo },
  ],
  otherwise: REVIEW,
});


export const eligibilityDef: AppDefinition = {
  key: "eligibility",
  start: "S01",
  end: "S35",
  names,
  // S23: tick "YES" (NC_FEEDBACK), then a text area (USER_FEEDBACK) and an optional email (USER_EMAIL).
  feedback: { screen: "S23", message: V.USER_FEEDBACK, email: V.USER_EMAIL, optIn: { var: V.NC_FEEDBACK, key: "YES" } },
  loop: {
    variable: "___ivn_1",
    first: "S02",
    review: REVIEW,
    // Intro, feedback, thank-you and session end are asked once, outside the loop.
    outside: ["S01", "S23", "S29", "S35"],
  },
  routing: {
    S01: always("S02"),

    // What kind of record? Unanswered goes to the review screen (nothing to evaluate); the README does not say.
    S02: {
      rules: [
        { when: is(V.F_M_NC, "F_Guilty"), to: "S03" }, // felony conviction -> pardon?
        { when: is(V.F_M_NC, "M_Guilty"), to: "S04" }, // misdemeanor / violation / traffic -> voided and sealed?
        { when: is(V.F_M_NC, "NC"), to: "S05" }, // ended without a conviction -> how did it end?
      ],
      otherwise: REVIEW,
    },

    // ---- felony conviction ----
    S03: yesNo(V.F_PARDON, "S06", "S07"), // pardoned -> skip the excluded-offense question
    S07: yesNo(V.F_EXCLUDED, REVIEW, "S06"), // excluded offense -> not entitled
    S06: yesNo(V.F_FIN_SENT_5YRS, "S15", REVIEW), // finished sentence > 5 years ago?
    S15: yesNo(V.F_CLEAN_FIVE_YR, REVIEW, "S22"), // convicted in the past 5 years -> not eligible
    // pending charges: Yes -> not eligible; No -> entitled, and the optional printout box leads to S28
    S22: {
      // F_PENDING and the box group are required, so only the label is optional (empty label still goes to S28).
      rules: [{ when: all(is(V.F_PENDING, "No"), ticked(V.F_PRINTOUT, "f_Wants")), to: "S28" }],
      otherwise: REVIEW,
    },
    S28: always(REVIEW), // felony printout (Pardon or No_Pardon template, by attach condition)

    // ---- misdemeanor / violation / traffic conviction ----
    S04: yesNo(V.M_VOID, "S08", "S09"), // voided and sealed -> skip the 5-year sentence question
    S09: yesNo(V.M_FIN_SENT_5YRS, "S08", REVIEW),
    S08: yesNo(V.M_FIVE_YR, REVIEW, "S17"),
    S17: { rules: [{ when: is(V.M_PENDING, "Yes"), to: REVIEW }, { when: is(V.M_PENDING, "No"), to: "S24" }], otherwise: REVIEW }, // required radio
    S24: yesNo(V.M_IS_ENHANC, "S30", "S31"), // could the conviction enhance a later offense?
    S30: yesNo(V.M_ENHANC_EXPIRED, "S31", REVIEW), // enhancement period must have expired
    // sex offense or crime against a child -> not eligible. Both No: eligible; printout box -> one of four screens
    // by voided x enhanceable.
    S31: {
      rules: [
        { when: { op: "any", of: [yes(V.M_SEX_OFF), yes(V.M_CHILD)] }, to: REVIEW },
        { when: all(no(V.M_SEX_OFF), no(V.M_CHILD), ticked(V.M_WANT_PRINTOUT, "Yes"), yes(V.M_VOID), yes(V.M_IS_ENHANC)), to: "S36" },
        { when: all(no(V.M_SEX_OFF), no(V.M_CHILD), ticked(V.M_WANT_PRINTOUT, "Yes"), yes(V.M_VOID), no(V.M_IS_ENHANC)), to: "S37" },
        { when: all(no(V.M_SEX_OFF), no(V.M_CHILD), ticked(V.M_WANT_PRINTOUT, "Yes"), no(V.M_VOID), yes(V.M_IS_ENHANC)), to: "S38" },
        { when: all(no(V.M_SEX_OFF), no(V.M_CHILD), ticked(V.M_WANT_PRINTOUT, "Yes"), no(V.M_VOID), no(V.M_IS_ENHANC)), to: "S39" },
      ],
      otherwise: REVIEW,
    },
    S36: always(REVIEW),
    S37: always(REVIEW),
    S38: always(REVIEW),
    S39: always(REVIEW),

    // ---- case ended without a conviction ----
    S05: {
      rules: [
        { when: is(V.NC_TYPE, "NC_A"), to: "S10" }, // acquitted
        { when: is(V.NC_TYPE, "NC_DWP"), to: "S11" }, // dismissed with prejudice
        { when: is(V.NC_TYPE, "NC_DWOP"), to: "S12" }, // dismissed without prejudice
        { when: is(V.NC_TYPE, "NC_GJ"), to: "S13" }, // referred to the Grand Jury, no indictment
        { when: is(V.NC_TYPE, "NC_Other"), to: "S14" },
      ],
      otherwise: REVIEW,
    },
    S14: always(REVIEW),

    // acquittal: [stop box] -> further proceedings? -> over 60 days?
    // stop box: ticked or (unticked = absent) -> S18; S10's yes/no is required
    S10: yesNoStop(V.NC_A_AFTER_7_14, V.NC_A_STOP_APP, "Yes", "S18"),
    S18: yesNo(V.NC_A_OVER, REVIEW, "S25"),
    S25: always(REVIEW),

    // dismissed with prejudice: [stop box] -> further proceedings? -> plea deal? -> over 60 days?
    S11: yesNoStop(V.NC_DWP_AFTER_7_14, V.NC_DWP_AFTER_STOP, "Yes_Stop_App", "S19"),
    S19: yesNo(V.NC_DWP_FURTHER, REVIEW, "S26"),
    S26: yesNo(V.NC_DWP_DEAL, REVIEW, "S32"),
    S32: always(REVIEW),

    // dismissed without prejudice: further proceedings? -> plea deal? -> felony or misdemeanor? -> 3 years / 1 year
    S12: yesNo(V.NC_DWOP_FURTHER, REVIEW, "S20"),
    S20: yesNo(V.NC_DWOP_DEAL, REVIEW, "S27"),
    S27: {
      rules: [
        { when: is(V.NC_DWOP_F_M, "NC_DWOP_F"), to: "S33" },
        { when: is(V.NC_DWOP_F_M, "NC_DWOP_M"), to: "S34" },
      ],
      otherwise: REVIEW,
    },
    S33: always(REVIEW),
    S34: always(REVIEW),

    // Grand Jury: further proceedings? -> over 6 months?
    S13: yesNo(V.NC_GJ_FURTHER, REVIEW, "S21"),
    S21: always(REVIEW),

    // ---- after the loop ----
    S16: always("S23"), // Continue from the review screen -> feedback
    S23: always("S29"), // the feedback is delivered by the platform/host, not by the engine
    S29: always("S35"),
  },
};
