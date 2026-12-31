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
//   cityZip    the personal-information "City, State Zip" answer: "City, State" or the ZIP (re-docket form, X-3).
//   phone      the area code, or the rest, of the phone answer (non-conviction addenda, which print "(   )").
//   never      always left empty / unticked.
// Unnamed widgets ("") are never filled and are not listed.
import type { Expr } from "../../engine/types.ts";
import { V } from "../../engine/apps/petition.ts";
import { F, M, NC, OVERFLOW, P, SEL_ATTORNEY_LABEL, SEL_REDOCKET_SEE_BELOW, all, is, no, shortcut, yes } from "./mappings/vars.ts";

export type Scope = "global" | "item";

export type Fill =
  | { kind: "answer"; var: string; scope: Scope; when?: Expr }
  | { kind: "length"; var: string; scope: Scope; when?: Expr }
  | { kind: "constant"; when: Expr }
  | { kind: "selector"; selector: string }
  /** The "City, State Zip" answer split over two lines (mappings/parse.ts); unsplittable: whole on the city line, zip empty. */
  | { kind: "cityZip"; var: string; part: "cityState" | "zip" }
  /** A ten-digit phone split around a printed "(   )"; any other answer whole after it (mappings/parse.ts parsePhone). */
  | { kind: "phone"; var: string; part: "area" | "rest" }
  | { kind: "check"; when: Expr }
  | { kind: "never"; why: string };

export interface FieldRule {
  /** Field name (all widgets of that name; the samples never treat two widgets of one name differently). */
  field: string;
  fill: Fill;
  /** Set when part of the rule is not proven by a captured sample: what is unproven (see UNSAMPLED.md). */
  unsampled?: string;
}

// ---- rule builders ----------------------------------------------------------------------------------------------------

const g = (field: string, v: string, unsampled?: string): FieldRule => ({ field, fill: { kind: "answer", var: v, scope: "global" }, ...(unsampled ? { unsampled } : {}) });
const it = (field: string, v: string, unsampled?: string): FieldRule => ({ field, fill: { kind: "answer", var: v, scope: "item" }, ...(unsampled ? { unsampled } : {}) });
const sel = (field: string, selector: string, unsampled?: string): FieldRule => ({ field, fill: { kind: "selector", selector }, ...(unsampled ? { unsampled } : {}) });
const check = (field: string, when: Expr, unsampled?: string): FieldRule => ({ field, fill: { kind: "check", when }, ...(unsampled ? { unsampled } : {}) });
const never = (field: string, why: string, unsampled?: string): FieldRule => ({ field, fill: { kind: "never", why }, ...(unsampled ? { unsampled } : {}) });

const UNSAMPLED_NO_ATTORNEY_HERE = "attorney = No captured on the misdemeanor, felony and non-conviction finals, not on this form";
const UNSAMPLED_TRANSFORM =
  "the field name's *t* suffix suggests an Afterpattern inline transformation; with the digit-only sample tokens an upper-case/capitalise transformation would be invisible. Implemented: the answer exactly as typed";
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
  // The captured addendum named the widget on its City/State/Zip line Street_Address too (and printed the street twice);
  // the template builder renames it (scripts/petition-template-overrides.ts), so it gets the city like every other form.
  personal.street,
  personal.city,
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

/** The phone line of the non-conviction addenda prints "(   )": the area code goes inside it ("Phone_Area" is added by the build). */
const splitPhone: FieldRule[] = [
  { field: "Phone_Area", fill: { kind: "phone", var: P.PHONE, part: "area" } },
  { field: "Phone_Number", fill: { kind: "phone", var: P.PHONE, part: "rest" } },
];

const nonConvictionAddendum: FieldRule[] = [
  personal.fullName,
  personal.street,
  personal.city,
  ...splitPhone,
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
  // The form has its own City and Zip lines (X-3, decided 2026-12-30). "Zip" is a field added by the template build.
  { field: "City__State__Zip_Code", fill: { kind: "cityZip", var: P.CITY, part: "cityState" } },
  { field: "Zip", fill: { kind: "cityZip", var: P.CITY, part: "zip" } },
  personal.phone,
  personal.dob,
  personal.ssn,
  { ...personal.attorneyName, unsampled: UNSAMPLED_NO_ATTORNEY_HERE },
  { ...personal.attorneyLabel, unsampled: UNSAMPLED_NO_ATTORNEY_HERE },
  // The "SEE BELOW" selector's condition in the app definition is "Attorney is true" (___ivn_82), not anything about the case.
  ...["Redocket_SeeBelowB*t*182733", "Redocket_SeeBelowB*t*182734", "Redocket_SeeBelowB*t*182735"].map((f) => sel(f, SEL_REDOCKET_SEE_BELOW, `${UNSAMPLED_NO_ATTORNEY_HERE} (D3, after two petitions, had a lawyer)`)),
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
  ...splitPhone,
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
  "felony-agencies-addendum": felonyAgenciesAddendum,
  "misdemeanor-agencies-addendum": misdemeanorAgenciesAddendum,
  "non-conviction-agencies-addendum": nonConvictionAgenciesAddendum,
};
