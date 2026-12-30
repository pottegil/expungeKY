// Rule model of the OFFICIAL-form mappings (one file per flow in this folder; registry in index.ts). A rule says what fills
// a field of templates/petition/official/<flow>.pdf, named by its FULL field name ("P.27", "O.Case.County", "F.Text Field 6").
// Evidence for each rule is the table in docs/04-petition-app/official-mapping/<flow>.md. The resolver is ../resolve-official.ts.
//
// Rules are data: answers are copied as typed, never retyped. Wording that is not an answer (`constant`) names its source.
// Conditions are engine Exprs, evaluated over the globals merged with the petition-in-progress item answers.
//
// One field may have several rules ONLY when every one of them has a `when` (e.g. the agencies list when the answer is short,
// the constant "SEE ADDENDUM" when it is long); the first rule whose `when` holds is used. Otherwise exactly one rule.
// A `lines` rule fills several fields: it is listed once, under its first field, and `fields` names all of them.
import type { Expr } from "../../../engine/types.ts";

/** "global" = asked once before the petition loop (personal information); "item" = asked inside it (the current petition). */
export type Scope = "global" | "item";

/**
 * Pieces of a free-text answer. cityStateZip: "City, State Zip" (strict, see parse.ts) -> city / stateCode / zip.
 * phone: ten digits (a leading 1 dropped) -> areaCode / phoneRest ("555-1234"). When the answer cannot be split, the whole
 * answer goes to the group's fallback part (city; phoneRest) and the others stay empty, and the resolver notes it.
 */
export type PartKind = "city" | "stateCode" | "zip" | "areaCode" | "phoneRest";

/** Why a field is left blank. user: the filer completes it by hand; court: for the judge or clerk; notAsked: the interview does
 *  not ask it (or it is a printed label); readOnly: a read-only label field of the form. */
export type BlankWhy = "user" | "court" | "notAsked" | "readOnly";

interface Base {
  /** Full field name in the template. */
  field: string;
  /** Owner question number ("NC-3") whose assumed default this rule implements (docs/07, owner-approvals). */
  ownerQuestion?: string;
  /** Free note for reviewers. */
  note?: string;
}

export type OfficialRule = Base &
  (
    /** `dropDollar`: a leading "$" (and the spaces around it) is not printed; the form has its own. */
    | { kind: "answer"; var: string; scope: Scope; when?: Expr; dropDollar?: boolean }
    | { kind: "part"; var: string; scope: Scope; part: PartKind; when?: Expr }
    /** Combo from a free-text answer: matched to the template's options (list says how); no match = freeChoice with the typed text. */
    | { kind: "choice"; var: string; scope: Scope; list: "county" | "state"; when?: Expr }
    /** An option-less combo (AOC-026 county): the typed text as a free choice. */
    | { kind: "freeText"; var: string; scope: Scope; when?: Expr }
    /** One answer over several single-line fields (`fields`, first = `field`), laid out by measured width; overflow noted. */
    | { kind: "lines"; var: string; scope: Scope; fields: string[]; when?: Expr }
    /** Fixed wording. `source` says where it comes from (a captured constant, a form's own text); never typed from memory. */
    | { kind: "constant"; text: string; source: string; when: Expr }
    /** Single-state checkbox: ticked when `when` holds. */
    | { kind: "check"; when: Expr }
    /** Radio-style group: the first case whose `when` holds selects its on-state; none holds = all off. */
    | { kind: "state"; cases: { on: string; when: Expr }[] }
    | { kind: "blank"; why: BlankWhy }
  );

export type OfficialRuleKind = OfficialRule["kind"];

/** What the resolver tells the caller (codes only; never answer text). */
export interface ResolveNote {
  field: string;
  issue:
    | "part-unparsed" // the answer could not be split; whole answer in the fallback part, others empty
    | "choice-unmatched" // typed county/state not in the list; written as free text
    | "lines-overflow" // the answer did not fit the fields; the rest is not printed
    | "answer-not-text"; // an answer that should be text is not (ignored)
}
