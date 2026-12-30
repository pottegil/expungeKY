// Scenarios of the placement suite: recorded answer paths (scripts/lib/petition-samples.ts) with every text answer replaced
// by a short, unique, obviously fake value. Used by tests/placement/*.test.ts and scripts/render-all-documents.ts.
import type { Answers, App, State } from "../../src/engine/index.ts";
import { attachments } from "../../src/engine/index.ts";
import { loadPathSamples, loadPetitionApp, replayPath, type Path } from "../../scripts/lib/petition-samples.ts";
import { buildDocument, type Built, type Offered } from "./placement.ts";

export const app: App = loadPetitionApp();
export const hasInstallmentScreen = app.content.screens.some((s) => s.id === "S79");
type Screen = App["content"]["screens"][number];
type Field = Screen["fields"][number];
const samples = new Map(loadPathSamples().map((s) => [s.name, s.path]));
const pathOf = (name: string): Path => {
  const p = samples.get(name);
  if (!p) throw new Error(`no recorded path ${name}`);
  return p;
};
const byBlock = new Map(app.content.screens.map((s) => [s.blockId, s]));
const isText = (f: Field) => f.datatype === "text" || f.datatype === "area";
const plain = (s: string | null | undefined) => (s ?? "").replace(/\*\*/g, "");

// ---- questions ---------------------------------------------------------------------------------------------------------

/** A question of the interview: screen, a distinctive part of its label, and which match when the wording repeats. */
export interface Question {
  screen: string;
  label: string;
  nth?: number;
}

/** The question it names; throws when the interview has no such question, or when the wording is ambiguous. */
export function questionField(q: Question): Field {
  const screen = app.content.screens.find((s) => s.id === q.screen);
  if (!screen) throw new Error(`no screen ${q.screen}`);
  const hits = screen.fields.filter((f) => f.datatype !== "note" && plain(f.label).includes(q.label));
  if (q.nth === undefined && hits.length > 1) throw new Error(`${q.screen}: "${q.label}" matches ${hits.length} questions`);
  const f = hits[(q.nth ?? 1) - 1];
  if (!f) throw new Error(`${q.screen}: no question ${q.nth ?? 1} matching "${q.label}"`);
  return f;
}

// ---- sentinel answers --------------------------------------------------------------------------------------------------

export type Answerer = (screen: Screen, field: Field, position: number) => string;

/** Values with a shape (by question wording); every other text answer is ZQ<screen><letter>. `n` = which petition (1, 2). */
const shaped = (field: Field, n: number): string | undefined => {
  const label = plain(field.label);
  if (/^Your City, State/.test(label)) return "Zqcity, KY 40299";
  if (/^Your Phone Number/.test(label)) return "(502) 555-0142";
  if (/^Your Date of Birth/.test(label)) return "11/22/1933";
  if (/^Your Social Security/.test(label)) return "000-00-4321";
  if (/What County was/.test(label)) return n === 1 ? "Jefferson" : "Fayette";
  if (/arrest.*date/i.test(label)) return n === 1 ? "02/03/2004" : "05/06/2007";
  return undefined;
};

/** Short unique tokens for the n-th petition of a session. */
export const sentinel = (n = 1): Answerer => (screen, field, i) => shaped(field, n) ?? `ZQ${screen.id}${String.fromCharCode(65 + i)}${n > 1 ? n : ""}`;

/** Unique text of exactly `length` characters: words numbered with the prefix. */
export function longText(prefix: string, length: number): string {
  let s = "";
  for (let i = 1; s.length < length + 12; i++) s += `${prefix}${i} `;
  s = s.slice(0, length);
  return s.endsWith(" ") ? `${s.slice(0, -1)}Z` : s;
}

const SHAPED_MAX: [RegExp, string][] = [
  [/^Your City, State/, "Zqsaintmarylebonetow, KY 40299-1234"],
  [/^Your Phone Number/, "+1 502 555 0142"],
  [/^Your Date of Birth/, "Nov 22, 1933"],
  [/^Your Social Security/, "SSN 000-00-4321"],
  [/What County was/, "Zqcountyname Co Zqex"],
];

/** Every answer as long as the question allows. */
export const longest: Answerer = (screen, field, i) => {
  const s = SHAPED_MAX.find(([re]) => re.test(plain(field.label)));
  const max = field.max ?? 50;
  return s ? s[1].slice(0, max) : longText(`Zq${screen.id.slice(1)}${String.fromCharCode(97 + i)}`, max);
};

/** The agencies answer long enough to go to the addendum (250 or more characters), and one just short of it. */
export const AGENCIES_LONG = longText("Zqagency", 290);
export const AGENCIES_FITTING = longText("Zqagency", 249);
const AGENCIES_SCREENS = new Set(["S32", "S46", "S64"]);

export interface Change {
  answers?: Answerer;
  /** Text answers left empty, by question. */
  blank?: Question[];
  /** Text answers set to a given value. */
  set?: [Question, string][];
  /** The agencies answer, whichever kind of petition asks for it. */
  agencies?: string;
  lawyer?: boolean;
}

export const LAWYER: Question = { screen: "S03", label: "What is your lawyer's name" };

/** The recorded path with every text answer replaced. */
export function withAnswers(path: Path, change: Change = {}, n = 1): Path {
  const answers = change.answers ?? sentinel(n);
  const id = (q: Question) => `${q.screen}|${questionField(q).var}`;
  const blank = new Set((change.blank ?? []).map(id));
  const set = new Map((change.set ?? []).map(([q, v]) => [id(q), v]));
  return path.map(([block, recorded]) => {
    const screen = byBlock.get(block.split(" ")[0]!);
    if (!screen || recorded === null) return [block, recorded];
    const out: Answers = { ...recorded };
    if (screen.id === "S03" && change.lawyer !== undefined) {
      out[questionField({ screen: "S03", label: "Do you have a lawyer?" }).var] = change.lawyer;
      const name = questionField(LAWYER).var;
      delete out[name];
      if (change.lawyer) out[name] = "";
    }
    let i = -1;
    for (const f of screen.fields) {
      if (!isText(f)) continue;
      i++;
      if (f.showIf && !(f.var in out)) continue;
      const key = `${screen.id}|${f.var}`;
      if (blank.has(key)) delete out[f.var];
      else out[f.var] = set.get(key) ?? (AGENCIES_SCREENS.has(screen.id) ? change.agencies : undefined) ?? answers(screen, f, i);
    }
    return [block, out];
  });
}

// ---- scenarios ---------------------------------------------------------------------------------------------------------

export interface Scenario {
  name: string;
  path: Path;
  /** What the answers stand for, for the contact sheet. */
  note: string;
}

const PATHS = {
  felonySingle: "variant_Felony_listed_single",
  felonySeries: "variant_Felony_listed_multiple_series",
  felonyPardon: "block1571076__Felony_Conviction_petition__6-23_",
  felonyClassD: "variant_Felony_no_pardon_classD",
  felonyClassDMultiple: "variant_Felony_classD_multiple",
  felonyListedSeparate: "variant_Felony_listed_multiple_separate",
  felonyNoLowerCourt: "variant_Felony_no_lower_court",
  misdFiveYears: "variant_Misd_notVoided_CDno",
  misdFiveYearsDischarged: "variant_Misd_notVoided_CDyes",
  misd275: "variant_Misd_VS275___Misdemeanor__Conviction",
  misd276: "variant_Misd_VS276",
  misdOtherCourt: "variant_Misd_other_court__Addendum-Lower_court-Misdemeaor-Conviction",
  ncAcquittal: "block1571126__Non_Conviction_Petition",
  ncDwp: "variant_NC_DWP",
  ncDwopFelony: "variant_NC_DWOP_Felony",
  ncDwopMisdemeanor: "variant_NC_DWOP_Misdemeanor",
  ncNotIndicted: "variant_NC_Ref_GJ",
  ncOtherCourt: "variant_NC_other_court__Addendum_-Lower_CT-Non_Conviction",
  sample: "block1571030__Sample_Petition",
} as const;
export type PathKey = keyof typeof PATHS;

export const petition = (key: PathKey, change: Change = {}, n = 1): Path => withAnswers(pathOf(PATHS[key]), change, n);

type Kind = "felony" | "misdemeanor" | "nonConviction";
const kindOf = (key: PathKey): Kind => (key.startsWith("felony") ? "felony" : key.startsWith("misd") ? "misdemeanor" : "nonConviction");
const FINISH: Record<Kind, [string, Answers]> = {
  felony: ["1571076", { ___ivn_189: true }],
  misdemeanor: ["1571097", { ___ivn_28: true }],
  nonConviction: ["1571126", { ___ivn_30: true }],
};

/** One petition finished, a second one added after it (its own answers, `n` = 2), left on the second one's download screen. */
export function twoPetitions(first: PathKey, second: PathKey, change: Change = {}): Path {
  const next = petition(second, change, 2);
  return [...petition(first, change), FINISH[kindOf(first)], ["REPEAT_LOOP", null], ...next.slice(next.findIndex(([b]) => b === "1571043"))];
}
/** On to the re-docket form after `path`, whose last petition is of the kind of `last`. */
export const toRedocket = (path: Path, last: PathKey): Path => [...path, FINISH[kindOf(last)], ["TERMINATE_LOOP", null], ["1571034", { ___ivn_201: true }]];
/** On to the fee waiver. */
export const toFeeWaiver = (path: Path, last: PathKey): Path => [...toRedocket(path, last), ["1571037", { ___ivn_206: true }], ["1571038", { ___ivn_406: true }]];

/** The answers of the installment screen S79 (block x-installment), which stands before the final felony petition. */
export const withInstallment = (path: Path, answers: Answers): Path => [...path, ["x-installment", answers]];

const qs = (screen: string, ...labels: (string | [string, number])[]): Question[] =>
  labels.flatMap((l): Question[] => (typeof l === "string" ? [{ screen, label: l }] : Array.from({ length: l[1] }, (_, i) => ({ screen, label: l[0], nth: i + 1 }))));

/** Everything a user may skip: birth date, SSN, extra information, division, jail ID, arrest date, charges 3 to 6, victims, section 7. */
export const SKIPPED: Question[] = [
  ...qs("S02", "Your Date of Birth", "Your Social Security Number", "Any additional Information"),
  ...qs("S09", "What Division", "Jail ID", "arrest or violation date", "additional Information"),
  ...qs("S10", "What Division", "Jail ID", "arrest/violation Date", "any other information"),
  ...qs("S11", "What Division", "jail ID", "arrest or violation date", "Any additional Information"),
  ...qs("S13", "List other Charges", ["List additional Charges", 3], "all victims"),
  ...qs("S14", ["Additional charges, if any", 4]),
  ...qs("S16", ["Other Charges, if any", 4]),
  ...qs("S25", ["Other Charges, if any", 5]),
  ...qs("S50", "any victims", "relevant information"),
  ...qs("S65", "in prison", "Since your release", "How have you changed", "Give examples", "What impact", "make a difference", "anything else"),
];
const EMPTY: Change = { blank: SKIPPED, lawyer: false };
const LONG: Change = { answers: longest, agencies: AGENCIES_FITTING, lawyer: true };
const OVERFLOW: Change = { agencies: AGENCIES_LONG };

const S = (name: string, path: Path, note: string): Scenario => ({ name, path, note });

export const SCENARIOS: Scenario[] = [
  S("felony-single", petition("felonySingle"), "single listed felony"),
  S("felony-series", petition("felonySeries"), "series from a single incident"),
  S("felony-pardon", petition("felonyPardon"), "pardon"),
  S("felony-class-d", petition("felonyClassD"), "single class D, (1)(d)"),
  S("felony-class-d-multiple", petition("felonyClassDMultiple"), "multiple class D, (1)(d); section 7"),
  S("felony-listed-separate", petition("felonyListedSeparate"), "several listed felonies, separate incidents"),
  S("felony-no-lower-court", petition("felonyNoLowerCourt", { lawyer: false }), "no lower court, no lawyer"),
  S("felony-blank", petition("felonyClassDMultiple", EMPTY), "optional answers left empty"),
  S("felony-longest", petition("felonyClassDMultiple", LONG), "every answer at its maximum length"),
  S("felony-agencies-overflow", petition("felonyNoLowerCourt", OVERFLOW), "agencies on the addendum"),
  S("felony-agencies-overflow-lower-court", petition("felonyClassDMultiple", OVERFLOW), "agencies on the addendum, lower court"),
  S("felony-agencies-longest", petition("felonyClassDMultiple", { answers: longest }), "longest answers, agencies on the addendum"),
  S("misdemeanor-five-years", petition("misdFiveYears"), "five years since the sentence"),
  S("misdemeanor-five-years-discharged", petition("misdFiveYearsDischarged"), "five years, conditional discharge"),
  S("misdemeanor-218A-275", petition("misd275"), "void and seal, KRS 218A.275"),
  S("misdemeanor-218A-276", petition("misd276"), "void and seal, KRS 218A.276"),
  S("misdemeanor-other-court", petition("misdOtherCourt"), "related proceedings addendum"),
  S("misdemeanor-city-without-comma", petition("misd275", { set: [[{ screen: "S02", label: "Your City, State" }, "Louisville KY 40202"]] }), "city line typed without a comma"),
  S("misdemeanor-county-unmatched", petition("misd275", { set: [[{ screen: "S11", label: "What County" }, "Zqcounty"]] }), "a county that is on no list"),
  S("misdemeanor-county-lowercase", petition("misd275", { set: [[{ screen: "S11", label: "What County" }, "fayette county"]] }), "a county typed in lower case"),
  S("misdemeanor-blank", petition("misd275", EMPTY), "optional answers left empty"),
  S("misdemeanor-longest", petition("misdOtherCourt", LONG), "every answer at its maximum length"),
  S("misdemeanor-agencies-overflow", petition("misd275", OVERFLOW), "agencies on the addendum"),
  S("misdemeanor-agencies-overflow-other-court", petition("misdOtherCourt", OVERFLOW), "both addenda"),
  S("misdemeanor-agencies-longest", petition("misdOtherCourt", { answers: longest }), "longest answers, both addenda"),
  S("non-conviction-acquittal", petition("ncAcquittal"), "acquittal"),
  S("non-conviction-with-prejudice", petition("ncDwp"), "dismissed with prejudice"),
  S("non-conviction-without-prejudice-felony", petition("ncDwopFelony"), "dismissed without prejudice, felony"),
  S("non-conviction-without-prejudice-misdemeanor", petition("ncDwopMisdemeanor"), "dismissed without prejudice, misdemeanor"),
  S("non-conviction-not-indicted", petition("ncNotIndicted"), "not indicted"),
  S("non-conviction-other-court", petition("ncOtherCourt"), "related proceedings addendum"),
  S("non-conviction-blank", petition("ncAcquittal", EMPTY), "optional answers left empty"),
  S("non-conviction-longest", petition("ncOtherCourt", LONG), "every answer at its maximum length"),
  S("non-conviction-agencies-overflow", petition("ncAcquittal", OVERFLOW), "agencies on the addendum"),
  S("non-conviction-agencies-overflow-other-court", petition("ncOtherCourt", OVERFLOW), "both addenda"),
  S("non-conviction-agencies-longest", petition("ncOtherCourt", { answers: longest }), "longest answers, both addenda"),
  S("sample-lawyer", petition("sample", { lawyer: true }), "sample petition with a lawyer"),
  S("sample-no-lawyer", petition("sample", { lawyer: false }), "sample petition without a lawyer"),
  S("sample-blank", petition("sample", EMPTY), "sample petition, optional answers left empty"),
  S("sample-longest", petition("sample", LONG), "sample petition, longest answers"),
  S("redocket-lawyer", toRedocket(petition("ncAcquittal", { lawyer: true }), "ncAcquittal"), "re-docket form with a lawyer"),
  S("redocket-no-lawyer", toRedocket(petition("ncAcquittal", { lawyer: false }), "ncAcquittal"), "re-docket form without a lawyer"),
  S("redocket-blank", toRedocket(petition("ncAcquittal", EMPTY), "ncAcquittal"), "re-docket form, optional answers left empty"),
  S("redocket-longest", toRedocket(petition("ncAcquittal", LONG), "ncAcquittal"), "re-docket form, longest answers"),
  S("fee-waiver-felony", toFeeWaiver(petition("felonySingle"), "felonySingle"), "one felony petition"),
  S("fee-waiver-misdemeanor", toFeeWaiver(petition("misd275"), "misd275"), "one misdemeanor petition"),
  S("fee-waiver-non-conviction", toFeeWaiver(petition("ncAcquittal"), "ncAcquittal"), "one non-conviction petition"),
  S("fee-waiver-blank", toFeeWaiver(petition("misd275", EMPTY), "misd275"), "optional answers left empty"),
  S("fee-waiver-longest", toFeeWaiver(petition("misd275", LONG), "misd275"), "longest answers"),
  S("fee-waiver-two-petitions", toFeeWaiver(twoPetitions("ncAcquittal", "misd275"), "misd275"), "two petitions"),
  S("two-petitions-felony-then-misdemeanor", twoPetitions("felonyClassDMultiple", "misdOtherCourt"), "second petition of the session"),
  S("two-petitions-misdemeanor-then-non-conviction", twoPetitions("misdOtherCourt", "ncOtherCourt"), "second petition of the session"),
  S("two-petitions-non-conviction-then-felony", twoPetitions("ncOtherCourt", "felonySingle"), "second petition of the session"),
  ...(hasInstallmentScreen
    ? ["weekly", "every_other_week", "twice_per_month", "monthly", "other"].map((f) =>
        S(
          `felony-installment-${f.replace(/_/g, "-")}`,
          withInstallment(petition("felonySingle"), {
            x_installment_plan: true,
            x_installment_amount: f === "monthly" ? "$25" : "25",
            x_installment_frequency: f,
            ...(f === "other" ? { x_installment_other: "ZQEVERYTENDAYS" } : {}),
          }),
          `installment plan, ${f}`,
        ),
      )
    : []),
];

export const scenario = (name: string): Scenario => {
  const s = SCENARIOS.find((x) => x.name === name);
  if (!s) throw new Error(`no scenario ${name}`);
  return s;
};

// ---- running -----------------------------------------------------------------------------------------------------------

export interface Session {
  state: State;
  offered: Offered[];
}
export function run(path: Path): Session {
  const state = replayPath(app, path);
  return { state, offered: attachments(app, state) };
}

/** What the user typed for a question: in the petition in progress, or in committed petition `item`, else in the shared answers. */
export function answerTo(state: State, q: Question, item?: number): string | undefined {
  const v = questionField(q).var;
  const a = (item !== undefined ? state.items[item] : state.draftItem?.answers)?.[v] ?? state.globals[v];
  return typeof a === "string" && a !== "" ? a : undefined;
}

export async function buildAll(s: Scenario, writable?: boolean): Promise<Built[]> {
  const { state, offered } = run(s.path);
  return Promise.all(offered.map((o) => buildDocument(app, state, o, writable)));
}
