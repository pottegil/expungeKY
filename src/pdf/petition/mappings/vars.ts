// Variable ids and shared conditions of the petition app, used by BOTH mapping layers: the captured-template rules in
// ../mapping.ts and the official-form rules in ./*.ts. Author's variable names from docs/04-petition-app/variables.md.
// Conditions use the engine's Expr DSL (src/engine/types.ts); `shortcut` evaluates a named condition from the content.
import type { Expr } from "../../../engine/types.ts";
import { V } from "../../../engine/apps/petition.ts";


export const P = {
  FULL_NAME: "___ivn_4",
  STREET: "___ivn_5",
  CITY: "___ivn_6",
  PHONE: "___ivn_7",
  DOB: "___ivn_8",
  SSN: "___ivn_9",
  PERSONAL_INFO: "___ivn_12",
  ATTORNEY_NAME: "___ivn_196",
} as const;

export const F = {
  CASE_NUMBER: "___ivn_22",
  COUNTY: "___ivn_33",
  DIVISION: "___ivn_34",
  JAIL_ID: "___ivn_35",
  ARREST_DATE: "___ivn_36",
  LOWER_CT_CASE_NO: "___ivn_48",
  LOWER_CT_CHARGES: ["___ivn_49", "___ivn_50", "___ivn_51", "___ivn_52", "___ivn_53", "___ivn_54"],
  REHAB_IN_PRISON: "___ivn_68",
  REHAB_OUT: "___ivn_69",
  YOU_HAVE_CHANGED: "___ivn_70",
  LAW_ABIDING: "___ivn_71",
  IMPACT: "___ivn_72",
  DIFFERENCE: "___ivn_73",
  ADD_INFO_FOR_JUDGE: "___ivn_74",
  ADDL_INFO_CASE: "___ivn_78",
  AGENCIES: "___ivn_187",
  COURT: "___ivn_476",
  CHARGES: ["___ivn_506", "___ivn_507", "___ivn_508", "___ivn_509", "___ivn_510", "___ivn_511"],
  VICTIMS: "___ivn_512",
  /** F_Multiple_(1)(d) is true: (NOT F_Single_Incident) OR ((NOT F_Seven_Exclusions) AND F_multiple_not_seven_excl). */
  MULTIPLE_1D: "___ivn_3232bacad48e4527ad8ed6f3a40e7517",
  /** F_Single_(1)(d) (variable assignment): (NOT F_Seven_Exclusions) AND (NOT F_multiple_not_seven_excl). */
  SINGLE_1D: "___ivn_dfac70735eed47c0aebba440c59fb7e4",
  SEL_LOWER_CT_LABEL: "___ivn_48f27ac9576245d6abb08e7e955148c2",
  SEL_COND_DISCHARGE: "___ivn_361",
  /** Installment plan request (screen S79, felony loop): yes/no, amount text, frequency radio, "other" description. */
  INSTALLMENT_PLAN: "x_installment_plan",
  INSTALLMENT_AMOUNT: "x_installment_amount",
  INSTALLMENT_FREQUENCY: "x_installment_frequency",
  INSTALLMENT_OTHER: "x_installment_other",
} as const;

export const M = {
  CASE_NUMBER: "___ivn_87",
  COUNTY: "___ivn_89",
  DIVISION: "___ivn_90",
  JAIL_ID: "___ivn_91",
  ARREST_DATE: "___ivn_92",
  VICTIMS: "___ivn_158",
  RELEVANT_INFO: "___ivn_159",
  AGENCIES: "___ivn_168",
  ADDL_CASE_INFO: "___ivn_404",
  COURT: "___ivn_479",
  CHARGES: ["___ivn_514", "___ivn_515", "___ivn_516", "___ivn_517", "___ivn_518", "___ivn_519"],
  OTHER_CT_NO: "___ivn_006448ae648a46bdbc5f773d7cdaea7f",
  OTHER_CT_CHARGES: [
    "___ivn_c911ee02232d47759a98590e30994495",
    "___ivn_3272eae1d952489caf2eabf8c9008992",
    "___ivn_83782672a3354be78ffa464078640b24",
    "___ivn_f01d63376f934432993741d460d1926f",
    "___ivn_10096f8cd4a04163a6ae9026e79a895f",
    "___ivn_3cff06ec0ef54b43a1fc8675055f96de",
  ],
  SEL_RELATED_CASE_LABEL: "___ivn_199fb86d105a4dbea7a7e1286dc7f00d",
  SEL_COND_DISCHARGE: "___ivn_380",
} as const;

export const NC = {
  CASE_NO: "___ivn_121",
  COUNTY: "___ivn_123",
  DIVISION: "___ivn_124",
  ADDITION_INFO: "___ivn_131",
  JAIL_ID: "___ivn_138",
  ARREST_DATE: "___ivn_139",
  AGENCIES: "___ivn_170",
  COURT: "___ivn_485",
  CHARGES: ["___ivn_521", "___ivn_522", "___ivn_523", "___ivn_524", "___ivn_525", "___ivn_526"],
  OTHER_CT_CASE_NO: "___ivn_f4799555b27345bab116f370d633f583",
  OTHER_CHARGES: [
    "___ivn_1d5b6d05b44740bb837be4cef48f6491",
    "___ivn_cec33f8f3cb149c4a9f2501bcd7a5c45",
    "___ivn_01f2aded016f46e18f229ce85b85b8b3",
    "___ivn_a6a45f1cff7f46368ec98a4837378b7b",
    "___ivn_25b47dcf5a454101adf6e2df0b223b87",
    "___ivn_7adeeddbc8534344adddf1da3b83bbb8",
  ],
  /** NC_A_60D_T is true: (NC_A_After_7_14? == "No") OR (NC_A_After_Stop? == "No"). */
  A_60D_T: "___ivn_0b134cdb348b47b194385e3b3788b940",
  /** (NC_DWP_AFTER_7_17 == "No") OR (NC_DWP_60D == "Yes"). */
  DWP_60D_T: "___ivn_e1c428cf59354fa98923d6b0141429ba",
  SEL_RELATED_CASE_LABEL: "___ivn_667ab8db22ce4f758d2b89eb42e5c759",
} as const;

export const SEL_ATTORNEY_LABEL = "___ivn_233";
export const SEL_REDOCKET_SEE_BELOW = "___ivn_239";


// ---- Expr builders ----
export const yes = (v: string): Expr => ({ op: "truthy", var: v });
export const no = (v: string): Expr => ({ op: "no", var: v });
export const is = (v: string, value: string): Expr => ({ op: "eq", var: v, value });
export const all = (...of: Expr[]): Expr => ({ op: "all", of });
export const shortcut = (name: string): Expr => ({ op: "shortcut", name });
export const any = (...of: Expr[]): Expr => ({ op: "any", of });

/** Agencies "overflow" (string_length >= 250): the app's own variables, also the agencies addenda's attach conditions. */
export const OVERFLOW = {
  felony: shortcut("___ivn_4b31c9195fd84cb8919ad38d0c7768a1"),
  misdemeanor: shortcut("___ivn_b939362f13f54e159d1bc6e04f98afcb"),
  nonConviction: shortcut("___ivn_aa66626cbe8940e4bb24be3dc15133be"),
};

/**
 * Non-conviction grounds (KRS 431.076), one per resolution type. The type test is part of each condition so that a stale
 * answer from a path the user left cannot tick a box. Exclusive in the interview: one resolution type per petition.
 */
export const NC_COND = {
  /** Acquittal on/before 14 July 2020, or after it and the user chose to proceed at S45. */
  ACQ: all(is(V.NC_TYPE_OF_RESOLUTION, "Acquittal"), shortcut(NC.A_60D_T)),
  DWP: all(is(V.NC_TYPE_OF_RESOLUTION, "DWP"), shortcut(NC.DWP_60D_T)),
  DWOP_F: all(is(V.NC_TYPE_OF_RESOLUTION, "DWOP"), is(V.NC_DWOP_F_OR_M, "Felony"), yes(V.NC_DWOP_F_3_YR)),
  DWOP_M: all(is(V.NC_TYPE_OF_RESOLUTION, "DWOP"), is(V.NC_DWOP_F_OR_M, "Misdemeanor"), yes(V.NC_DWOP_M_1)),
  GJ: all(is(V.NC_TYPE_OF_RESOLUTION, "Ref_GJ"), yes(V.NC_GJ_6_MO_AGO)),
};
