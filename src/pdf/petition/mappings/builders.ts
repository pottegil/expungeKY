// Rule builders shared by the per-flow official mappings (see types.ts for the model, non-conviction.ts for the pattern).
import type { Expr } from "../../../engine/types.ts";
import constants from "../constants.json" with { type: "json" };
import officialConstants from "../official-constants.json" with { type: "json" };
import type { BlankWhy, OfficialRule, PartKind, Scope } from "./types.ts";

type R<K extends OfficialRule["kind"]> = Extract<OfficialRule, { kind: K }>;
type Extra = { ownerQuestion?: string; note?: string };
type AnswerExtra = Extra & { dropDollar?: boolean };

/** The answer to `v` as typed; `scope` is "global" (personal information) or "item" (the petition in progress). */
export const answer = (field: string, v: string, scope: Scope, when?: Expr, extra: AnswerExtra = {}): OfficialRule => ({ field, kind: "answer", var: v, scope, ...(when ? { when } : {}), ...extra });
export const global = (field: string, v: string, extra: Extra = {}): OfficialRule => answer(field, v, "global", undefined, extra);
export const item = (field: string, v: string, extra: Extra = {}): OfficialRule => answer(field, v, "item", undefined, extra);
export const part = (field: string, v: string, scope: Scope, p: PartKind, extra: Extra = {}): OfficialRule => ({ field, kind: "part", var: v, scope, part: p, ...extra });
export const choice = (field: string, v: string, scope: Scope, list: R<"choice">["list"], extra: Extra = {}): OfficialRule => ({ field, kind: "choice", var: v, scope, list, ...extra });
export const freeText = (field: string, v: string, scope: Scope, extra: Extra = {}): OfficialRule => ({ field, kind: "freeText", var: v, scope, ...extra });
export const lines = (fields: string[], v: string, scope: Scope, when?: Expr, extra: Extra = {}): OfficialRule => ({ field: fields[0]!, kind: "lines", var: v, scope, fields, ...(when ? { when } : {}), ...extra });
export const check = (field: string, when: Expr, extra: Extra = {}): OfficialRule => ({ field, kind: "check", when, ...extra });
export const state = (field: string, cases: R<"state">["cases"], extra: Extra = {}): OfficialRule => ({ field, kind: "state", cases, ...extra });
export const blank = (field: string, why: BlankWhy, extra: Extra = {}): OfficialRule => ({ field, kind: "blank", why, ...extra });
export const blanks = (fields: string[], why: BlankWhy, extra: Extra = {}): OfficialRule[] => fields.map((f) => blank(f, why, extra));

/** A constant whose wording is read from constants.json (extracted from the captures), never typed here. */
export function capturedConstant(field: string, name: string, when: Expr, extra: Extra = {}): OfficialRule {
  const text = (constants.final as Record<string, string>)[name];
  if (text === undefined) throw new Error(`constants.json has no ${name}`);
  return { field, kind: "constant", text, source: `constants.json final["${name}"]`, when, ...extra };
}

/** Wording the old template printed as static page text, read from the captured sample by scripts/extract-official-constants.ts. */
export function extractedConstant(template: keyof Omit<typeof officialConstants, "note">, field: string, when: Expr, extra: Extra = {}): OfficialRule {
  const c = (officialConstants[template] as Record<string, { text: string; source: string }>)[field];
  if (!c) throw new Error(`official-constants.json has no ${template} ${field}`);
  return { field, kind: "constant", text: c.text, source: `official-constants.json ${template} ${field} (${c.source})`, when, ...extra };
}
