// Declarative field mapping for the petition-app documents: for every named form field of every template, what fills it.
//
// Evidence: docs/04-petition-app/generated-samples (FIELD-MAP.md, the 31 captured PDFs and their recorded answer paths),
// variables.md / content shortcuts for the conditions. tests/documents-petition.test.ts proves that, applied to each
// sample's recorded answers, these rules reproduce every widget's value and on/off state exactly. Anything the samples
// cannot prove carries `unsampled` (also listed in UNSAMPLED.md).
//
// Rule kinds
//   answer     the answer to `var` as typed. scope "global" = asked once before the loop (personal information, lawyer);
//              "item" = asked inside the petition loop (the current petition).
//   length     the number of characters (Unicode code points) of the answer to `var` (see M_Agencies*t*182678).
//              answer / length may carry `when`: filled only when it holds (the agencies fields empty on overflow).
//   constant   a constant text (extracted from the captures into constants.json under the field's name) when `when` holds.
//   selector   a constant text under a condition: `selector` names one of the app's "conditional" text selectors
//              (content shortcuts, mode "conditional"). Its CONDITION comes from that definition; its TEXT (whose variable
//              no screen defines) is the constant extracted from the samples into constants.json under the field's name.
//   check      the checkbox is ticked when `when` holds (routing expression DSL of the engine; `shortcut` evaluates a named
//              condition from the content with the engine's strong-null rule: an unanswered question is not "Yes", not "No").
//   never      always left empty / unticked.
// Unnamed widgets ("") are never filled and are not listed.
import type { Expr } from "../../engine/types.ts";
import { V } from "../../engine/apps/petition.ts";

export type Scope = "global" | "item";

export type Fill =
  | { kind: "answer"; var: string; scope: Scope; when?: Expr }
  | { kind: "length"; var: string; scope: Scope; when?: Expr }
  | { kind: "constant"; when: Expr }
  | { kind: "selector"; selector: string }
  | { kind: "check"; when: Expr }
  | { kind: "never"; why: string };

export interface FieldRule {
  /** Field name (all widgets of that name; the samples never treat two widgets of one name differently). */
  field: string;
  fill: Fill;
  /** Set when part of the rule is not proven by a captured sample: what is unproven (see UNSAMPLED.md). */
  unsampled?: string;
}

// ---- variables used below (author's names from variables.md) -------------------------------------------------------

const P = {
  FULL_NAME: "___ivn_4",
  STREET: "___ivn_5",
  CITY: "___ivn_6",
  PHONE: "___ivn_7",
  DOB: "___ivn_8",
  SSN: "___ivn_9",
  PERSONAL_INFO: "___ivn_12",
  ATTORNEY_NAME: "___ivn_196",
} as const;

const F = {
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
} as const;

const M = {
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

const NC = {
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

const SEL_ATTORNEY_LABEL = "___ivn_233";
const SEL_REDOCKET_SEE_BELOW = "___ivn_239";

// ---- rule builders ----------------------------------------------------------------------------------------------------

const g = (field: string, v: string, unsampled?: string): FieldRule => ({ field, fill: { kind: "answer", var: v, scope: "global" }, ...(unsampled ? { unsampled } : {}) });
const it = (field: string, v: string, unsampled?: string): FieldRule => ({ field, fill: { kind: "answer", var: v, scope: "item" }, ...(unsampled ? { unsampled } : {}) });
const sel = (field: string, selector: string, unsampled?: string): FieldRule => ({ field, fill: { kind: "selector", selector }, ...(unsampled ? { unsampled } : {}) });
const check = (field: string, when: Expr, unsampled?: string): FieldRule => ({ field, fill: { kind: "check", when }, ...(unsampled ? { unsampled } : {}) });
const never = (field: string, why: string, unsampled?: string): FieldRule => ({ field, fill: { kind: "never", why }, ...(unsampled ? { unsampled } : {}) });

const yes = (v: string): Expr => ({ op: "truthy", var: v });
const no = (v: string): Expr => ({ op: "no", var: v });
const is = (v: string, value: string): Expr => ({ op: "eq", var: v, value });
const all = (...of: Expr[]): Expr => ({ op: "all", of });
const shortcut = (name: string): Expr => ({ op: "shortcut", name });

const UNSAMPLED_NO_ATTORNEY_HERE = "attorney = No captured on the misdemeanor, felony and non-conviction finals and Sample_Petition, not on this form";
const UNSAMPLED_TRANSFORM =
  "the field name's *t* suffix suggests an Afterpattern inline transformation; with the digit-only sample tokens an upper-case/capitalise transformation would be invisible. Implemented: the answer exactly as typed";
/** Agencies "overflow" (string_length >= 250): the app's own variables, also the agencies addenda's attach conditions. */
const OVERFLOW = {
  felony: shortcut("___ivn_4b31c9195fd84cb8919ad38d0c7768a1"),
  misdemeanor: shortcut("___ivn_b939362f13f54e159d1bc6e04f98afcb"),
  nonConviction: shortcut("___ivn_aa66626cbe8940e4bb24be3dc15133be"),
};
const UNSAMPLED_THRESHOLD = "overflow captured with 260 characters only; the 250 threshold is the served definition, 249/250 not probed";
const shortAnswer = (field: string, v: string, overflow: Expr): FieldRule => ({
  field,
  fill: { kind: "answer", var: v, scope: "item", when: { op: "not", of: overflow } },
  unsampled: `${UNSAMPLED_THRESHOLD}; ${UNSAMPLED_TRANSFORM}`,
});
const onOverflow = (field: string, overflow: Expr): FieldRule => ({ field, fill: { kind: "constant", when: overflow }, unsampled: UNSAMPLED_THRESHOLD });

/** Personal information and lawyer: same on every form that has them. */
const personal = {
  fullName: g("Full_Name", P.FULL_NAME),
  street: g("Street_Address", P.STREET),
  city: g("City__State__Zip_Code", P.CITY),
  phone: g("Phone_Number", P.PHONE),
  dob: g("DOB", P.DOB),
  ssn: g("SSN", P.SSN),
  info: g("Personal_Information", P.PERSONAL_INFO),
  attorneyName: g("Attorney_Name_Address_Phone", P.ATTORNEY_NAME),
  attorneyLabel: sel("AttorneyB", SEL_ATTORNEY_LABEL),
};

// ---- the templates ----------------------------------------------------------------------------------------------------

const felony: FieldRule[] = [
  personal.fullName,
  g("Full_Name*t*182738", P.FULL_NAME, UNSAMPLED_TRANSFORM),
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  personal.info,
  personal.attorneyName,
  personal.attorneyLabel,
  it("F_Court", F.COURT),
  it("F_Case_Number", F.CASE_NUMBER),
  it("F_County", F.COUNTY),
  it("F_Division", F.DIVISION),
  it("F_Jail_ID", F.JAIL_ID),
  it("F_Arrest_Date", F.ARREST_DATE),
  it("F_Addl_Info_case", F.ADDL_INFO_CASE),
  ...F.CHARGES.map((v, i) => it(`F_Charge_${i + 1}`, v)),
  it("F_Victims", F.VICTIMS),
  sel("F_Lower_Ct_Label", F.SEL_LOWER_CT_LABEL),
  it("F_Lower_Ct_Case_No", F.LOWER_CT_CASE_NO),
  ...F.LOWER_CT_CHARGES.map((v, i) => it(`F_Lower_CT_Charge_${i + 1}`, v)),
  it("F_Rehab_in_Prison", F.REHAB_IN_PRISON),
  it("F_Rehab_Out", F.REHAB_OUT),
  it("F_You_Have_Changed", F.YOU_HAVE_CHANGED),
  it("F_Law_Abiding", F.LAW_ABIDING),
  it("F_Impact", F.IMPACT),
  it("F_difference", F.DIFFERENCE),
  it("F_Add_Info_for_Judge", F.ADD_INFO_FOR_JUDGE),
  shortAnswer("F_Agencies*t*182709", F.AGENCIES, OVERFLOW.felony),
  shortAnswer("F_Agencies*t*182710", F.AGENCIES, OVERFLOW.felony),
  sel("F_Cond_Discharge", F.SEL_COND_DISCHARGE, "F_Cond_Disc = No never captured (every felony sample answered Yes)"),
  sel("F_Cond_Discharge*t*182708", F.SEL_COND_DISCHARGE, "F_Cond_Disc = No never captured (every felony sample answered Yes)"),
  // KRS 431.073(1) grounds. Page 1 (application) and page 4 (order) each have one box per ground.
  check("F_Pardon is true", yes(V.F_PARDON)),
  check("F_Pardon is true*t*182745", yes(V.F_PARDON)),
  // (b) a single felony on the list: On_List = Yes and "more than one felony?" = No.
  check("F_Multiple_List_Felonies is false*t*182739", all(yes(V.F_ON_LIST), no(V.F_MULTIPLE_LIST_FELONIES))),
  check("F_On_List is true*t*182719", all(yes(V.F_ON_LIST), no(V.F_MULTIPLE_LIST_FELONIES))),
  // (c) listed felonies, more than one, a series from a single incident.
  check("F_Single_Incident is true*t*182740", all(yes(V.F_ON_LIST), yes(V.F_MULTIPLE_LIST_FELONIES), yes(V.F_SINGLE_INCIDENT))),
  check("F_On_List is true*t*182720", all(yes(V.F_ON_LIST), yes(V.F_MULTIPLE_LIST_FELONIES), yes(V.F_SINGLE_INCIDENT))),
  // (d) Class D single / multiple: the app's own computed variables.
  check("F_Single_(1)(d) is true*t*182722", shortcut(F.SINGLE_1D)),
  check("F_Single_(1)(d) is true*t*182741", shortcut(F.SINGLE_1D)),
  check("F_Multiple_(1)(d) is true*t*182977", shortcut(F.MULTIPLE_1D)),
  check("F_Multiple_(1)(d) is true*t*186652", shortcut(F.MULTIPLE_1D)),
  // Long agencies list: "SEE ADDENDUM" / "INTENTIONALLY LEFT BLANK" instead of the list (live capture H2).
  ...["See_Addendum*t*182713", "See_Addendum*t*182714", "See_Addendum*t*182717", "See_Addendum*t*182718", "Left_Blank*t*182711", "Left_Blank*t*182712", "Left_Blank*t*182715", "Left_Blank*t*182716"].map((f) =>
    onOverflow(f, OVERFLOW.felony),
  ),
];

const misdemeanor: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  personal.info,
  personal.attorneyName,
  personal.attorneyLabel,
  it("M_Court", M.COURT),
  it("M_Case_Number", M.CASE_NUMBER),
  it("M_County", M.COUNTY),
  it("M_Division", M.DIVISION),
  it("M_Jail_ID", M.JAIL_ID),
  it("M_Arrest_Date", M.ARREST_DATE),
  it("M_Addl_Case_Info", M.ADDL_CASE_INFO),
  ...M.CHARGES.map((v, i) => it(`M_Charge_${i + 1}`, v)),
  it("M_Victims", M.VICTIMS),
  it("M_Relevant_Information", M.RELEVANT_INFO),
  it("M_Other_Ct_No", M.OTHER_CT_NO),
  sel("M_Related_Case _Label", M.SEL_RELATED_CASE_LABEL),
  sel("M_Cond_Discharge", M.SEL_COND_DISCHARGE),
  sel("M_Cond_Discharge*t*182684", M.SEL_COND_DISCHARGE),
  shortAnswer("M_Agencies*t*182674", M.AGENCIES, OVERFLOW.misdemeanor),
  {
    // The character count of the agencies answer (samples "6" for [V168]; live D2 "7" for [V168b]; empty on overflow, E2).
    // Almost certainly an authoring error on the live form (a number where the list belongs): owner decision.
    field: "M_Agencies*t*182678",
    fill: { kind: "length", var: M.AGENCIES, scope: "item", when: { op: "not", of: OVERFLOW.misdemeanor } },
    unsampled: `${UNSAMPLED_THRESHOLD}; empty agencies answer never captured (implemented: empty)`,
  },
  // Voided and sealed under KRS 218A.275(8) / 218A.276(8) (page 1).
  check("M_Void&Sael is true*t*182682", all(yes(V.M_VOID_SEAL), is(V.M_VS_STATUTE, "275"))),
  check("M_Void&Sael is true*t*182683", all(yes(V.M_VOID_SEAL), is(V.M_VS_STATUTE, "276"))),
  // Sentence finished 5+ years ago (page 1).
  check("M_Finis_Sent_5Yrs is true*t*182681", yes(V.M_FINIS_SENT_5YRS)),
  // Order page (page 3) boxes: never ticked in any sample, although every misdemeanor sample answered Sex_Off = No, 5yr = No,
  // Pend_Chg = No, Enhanc = Yes and Enhanc_Pass = Yes.
  never("M_Sex_Off is false*t*182686", "unticked in every sample although M_Sex_Off = No in all of them"),
  never("M_5yr is false*t*182687", "unticked in every sample although M_5yr = No in all of them"),
  never("M_Pend_Chg is false*t*182688", "unticked in every sample although M_Pend_Chg = No in all of them"),
  never("M_Enhanc_Pass is true*t*182689", "unticked in every sample although M_Enhanc_Pass = Yes in all of them"),
  never("M_Enhanc is false*t*182685", "unticked in every sample (all answered M_Enhanc = Yes)", "M_Enhanc = No never captured: the box's name says it would be ticked then"),
  never("*t*182725", "unticked in every sample; the name has no variable"),
  never("*t*182726", "unticked in every sample; the name has no variable"),
  never("*t*182727", "unticked in every sample; the name has no variable"),
  // Long agencies list (live capture E2).
  ...["See_Addendum*t*182676", "See_Addendum*t*182677", "See_Addendum*t*182723", "See_Addendum*t*182724", "Left_Blank*t*182672", "Left_Blank*t*182673", "Left_Blank*t*182675"].map((f) =>
    onOverflow(f, OVERFLOW.misdemeanor),
  ),
];

const misdemeanorAddendum: FieldRule[] = [
  personal.fullName,
  // The addendum has two Street_Address widgets (one where the city line would be) and no City field: both get the street.
  personal.street,
  personal.phone,
  personal.dob,
  personal.ssn,
  sel("M_Related_Case _Label*t*182736", M.SEL_RELATED_CASE_LABEL),
  it("M_Court", M.COURT),
  it("M_Case_Number", M.CASE_NUMBER),
  it("M_County", M.COUNTY),
  it("M_Division", M.DIVISION),
  it("M_Other_Ct_No", M.OTHER_CT_NO),
  ...M.OTHER_CT_CHARGES.map((v, i) => it(`M_Other_Ct_Chg_${i + 1}`, v)),
];

const nonConviction: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  personal.info,
  personal.attorneyName,
  personal.attorneyLabel,
  it("NC_Court", NC.COURT),
  it("NC_Case_No", NC.CASE_NO),
  it("NC_County", NC.COUNTY),
  it("NC_Division", NC.DIVISION),
  it("NC_jail_ID", NC.JAIL_ID),
  it("NC_Arrest_Date", NC.ARREST_DATE),
  it("NC_Addition_Info", NC.ADDITION_INFO),
  ...NC.CHARGES.map((v, i) => it(`NC_Charge_${i + 1}`, v)),
  it("NC_other_Ct_Case_No", NC.OTHER_CT_CASE_NO),
  sel("NC_Related_Case_Label", NC.SEL_RELATED_CASE_LABEL),
  shortAnswer("NC_Agencies*t*182700", NC.AGENCIES, OVERFLOW.nonConviction),
  shortAnswer("NC_Agencies*t*182701", NC.AGENCIES, OVERFLOW.nonConviction),
  // KRS 431.076 grounds on the petition (page 1); each box has two widgets there.
  check("NC_A_60D_T is true*t*182690", shortcut(NC.A_60D_T), "acquittal with 'after July 14, 2020?' = No never captured (definition ticks it)"),
  check("NC_A_60D_T is true*t*182748", shortcut(NC.A_60D_T), "acquittal with 'after July 14, 2020?' = No never captured (definition ticks it)"),
  check("NC_DWP_60D_T is true", shortcut(NC.DWP_60D_T), "DWP with 'after July 14, 2020?' = No never captured (definition ticks it)"),
  check("NC_DWP_60D_T is true*t*182747", shortcut(NC.DWP_60D_T), "DWP with 'after July 14, 2020?' = No never captured (definition ticks it)"),
  check("NC_DWOP_F_3_Yr? is true", yes(V.NC_DWOP_F_3_YR)),
  check("NC_DWOP_M_1 is true", yes(V.NC_DWOP_M_1)),
  check("NC_GJ_6_Mo_Ago? is true", yes(V.NC_GJ_6_MO_AGO)),
  // Order page (page 3) duplicates: unticked in every sample, including those where the matching page-1 box is ticked.
  ...[
    "NC_A_60D_T is true*t*182695",
    "NC_A_60D_T is true*t*182728",
    "NC_DWP_60D_T is true*t*182694",
    "NC_DWP_60D_T is true*t*182729",
    "NC_DWOP_F_3_Yr? is true*t*182693",
    "NC_DWOP_F_3_Yr? is true*t*182730",
    "NC_DWOP_M_1 is true*t*182692",
    "NC_DWOP_M_1 is true*t*182731",
    "NC_GJ_6_Mo_Ago? is true*t*182691",
    "NC_GJ_6_Mo_Ago? is true*t*182732",
  ].map((f) => never(f, "order-page box: unticked in every sample, also when the matching page-1 box is ticked")),
  // Long agencies list (live capture E1). Only Left_Blank*t*182697 gets text; the page-1 Left_Blank widgets stay empty.
  ...["See_Addendum*t*182698", "See_Addendum*t*182699", "See_Addendum*t*182702", "See_Addendum*t*182703", "Left_Blank*t*182697"].map((f) => onOverflow(f, OVERFLOW.nonConviction)),
  never("Left_Blank*t*182704", "empty in every capture, also with a long agencies list (E1)"),
  never("Left_Blank*t*182705", "empty in every capture, also with a long agencies list (E1)"),
];

const nonConvictionAddendum: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  personal.info,
  sel("NC_Related_Case_Label", NC.SEL_RELATED_CASE_LABEL),
  it("NC_Court", NC.COURT),
  it("NC_Case_No", NC.CASE_NO),
  it("NC_County", NC.COUNTY),
  it("NC_Division", NC.DIVISION),
  it("NC_other_Ct_Case_No", NC.OTHER_CT_CASE_NO),
  ...NC.OTHER_CHARGES.map((v, i) => it(`NC_Other_Chg_${i + 1}`, v)),
];

const inFormaPauperis: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  { ...personal.attorneyName, unsampled: UNSAMPLED_NO_ATTORNEY_HERE },
  { ...personal.attorneyLabel, unsampled: UNSAMPLED_NO_ATTORNEY_HERE },
];

const redocket: FieldRule[] = [
  g("Full_Name*t*182680", P.FULL_NAME, UNSAMPLED_TRANSFORM),
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  { ...personal.attorneyName, unsampled: UNSAMPLED_NO_ATTORNEY_HERE },
  { ...personal.attorneyLabel, unsampled: UNSAMPLED_NO_ATTORNEY_HERE },
  // The "SEE BELOW" selector's condition in the app definition is "Attorney is true" (___ivn_82), not anything about the case.
  ...["Redocket_SeeBelowB*t*182733", "Redocket_SeeBelowB*t*182734", "Redocket_SeeBelowB*t*182735"].map((f) => sel(f, SEL_REDOCKET_SEE_BELOW, `${UNSAMPLED_NO_ATTORNEY_HERE} (D3, after two petitions, had a lawyer)`)),
];

/** Sample_Petition: values drawn at the sample's slots (flat template, no form fields). Only answers known before the loop. */
const samplePetition: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  personal.info,
  personal.attorneyName,
  personal.attorneyLabel,
];

// "Addendum listing agencies to be notified" (attached when the agencies answer has 250+ characters; live E1/E2/H1/H2).
const felonyAgenciesAddendum: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  personal.info,
  it("F_Court", F.COURT),
  it("F_Case_Number", F.CASE_NUMBER),
  it("F_County", F.COUNTY),
  it("F_Division", F.DIVISION),
  it("F_Addl_Info_case", F.ADDL_INFO_CASE),
  sel("F_Lower_Ct_Label", F.SEL_LOWER_CT_LABEL, "lower-court case = Yes with a long agencies list never captured (H1/H2 had none)"),
  it("F_Lower_Ct_Case_No", F.LOWER_CT_CASE_NO, "lower-court case = Yes with a long agencies list never captured (H1/H2 had none)"),
  it("F_Agencies*t*182679", F.AGENCIES, UNSAMPLED_TRANSFORM),
];
const misdemeanorAgenciesAddendum: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  it("M_Court", M.COURT),
  it("M_Case_Number", M.CASE_NUMBER),
  it("M_County", M.COUNTY),
  it("M_Division", M.DIVISION),
  sel("M_Related_Case _Label", M.SEL_RELATED_CASE_LABEL, "other court = Yes with a long agencies list never captured (E2 had none)"),
  it("M_Other_Ct_No*t*182737", M.OTHER_CT_NO, `other court = Yes with a long agencies list never captured (E2 had none); ${UNSAMPLED_TRANSFORM}`),
  it("M_Agencies*t*182696", M.AGENCIES, UNSAMPLED_TRANSFORM),
];
const nonConvictionAgenciesAddendum: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  personal.phone,
  personal.dob,
  personal.ssn,
  personal.info,
  it("NC_Court", NC.COURT),
  it("NC_Case_No", NC.CASE_NO),
  it("NC_County", NC.COUNTY),
  it("NC_Division", NC.DIVISION),
  sel("NC_Related_Case_Label", NC.SEL_RELATED_CASE_LABEL, "other court ticked with a long agencies list never captured (E1 had none)"),
  it("NC_other_Ct_Case_No", NC.OTHER_CT_CASE_NO, "other court ticked with a long agencies list never captured (E1 had none)"),
  it("NC_Agencies*t*182706", NC.AGENCIES, UNSAMPLED_TRANSFORM),
];

export const MAPPINGS: Record<string, FieldRule[]> = {
  felony,
  misdemeanor,
  "misdemeanor-addendum": misdemeanorAddendum,
  "non-conviction": nonConviction,
  "non-conviction-addendum": nonConvictionAddendum,
  "in-forma-pauperis": inFormaPauperis,
  redocket,
  "sample-petition": samplePetition,
  "felony-agencies-addendum": felonyAgenciesAddendum,
  "misdemeanor-agencies-addendum": misdemeanorAgenciesAddendum,
  "non-conviction-agencies-addendum": nonConvictionAgenciesAddendum,
};
