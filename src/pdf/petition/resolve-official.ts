// Resolves the answers of a petition session into the values of an official template (fill-official.ts input), by the rules
// in mappings/ (OFFICIAL_MAPPINGS). The counterpart of resolveDocumentValues in fill.ts and used the same way:
//
//   resolveOfficialValues(app, state, templateKey, entry, { item? }) -> { values, notes }
//
// `globals` are answers asked once before the petition loop; `item` is the petition in progress (documentScope in fill.ts decides,
// dropping stale loop answers). Pass `item` to build a document for another committed petition. Pure; no clock, no Node APIs.
//
// `notes` say what could not be done exactly, by field name and issue code only; they never carry answer text:
//   part-unparsed, choice-unmatched, lines-overflow, answer-not-text (see ResolveNote).
import { evalExpr } from "../../engine/index.ts";
import type { Answers, App, State } from "../../engine/index.ts";
import type { Expr, Shortcuts } from "../../engine/types.ts";
import { documentScope } from "./fill.ts";
import { MIN_FONT_SIZE, wrapAcrossFields } from "./fill-official.ts";
import type { OfficialValue, OfficialValues } from "./fill-official.ts";
import { OFFICIAL_MAPPINGS } from "./mappings/index.ts";
import { matchOption, partOf } from "./mappings/parse.ts";
import type { OfficialRule, ResolveNote } from "./mappings/types.ts";
import type { OfficialTemplateEntry } from "./official-templates.ts";

export interface ResolvedOfficial {
  values: OfficialValues;
  notes: ResolveNote[];
}

export interface OfficialScope {
  globals: Answers;
  /** The petition in progress; null outside the loop. */
  item: Answers | null;
}

/** Rules -> values, from explicit answers. `resolveOfficialValues` wraps this for an engine session. */
export function resolveOfficialFromAnswers(
  rules: OfficialRule[],
  entry: OfficialTemplateEntry,
  scope: OfficialScope,
  shortcuts: Shortcuts,
): ResolvedOfficial {
  const merged: Answers = { ...scope.globals, ...(scope.item ?? {}) };
  const holds = (e: Expr) => evalExpr(e, merged, shortcuts);
  const values: OfficialValues = {};
  const notes: ResolveNote[] = [];
  const note = (field: string, issue: ResolveNote["issue"]) => {
    if (!notes.some((n) => n.field === field && n.issue === issue)) notes.push({ field, issue });
  };
  const widgetsOf = (name: string) => entry.widgets.filter((w) => w.name === name);
  const put = (field: string, v: OfficialValue) => {
    if (!(field in values)) values[field] = v;
  };

  /** The answer text of a rule's variable; null when unanswered, empty or not text (noted). */
  const text = (field: string, v: string, s: "global" | "item"): string | null => {
    const a = (s === "global" ? scope.globals : (scope.item ?? {}))[v];
    if (a === undefined || a === null || a === "") return null;
    if (typeof a !== "string") {
      note(field, "answer-not-text");
      return null;
    }
    return a.trim() === "" ? null : a;
  };

  const asChoice = (field: string, list: "county" | "state", typed: string): OfficialValue => {
    const options = widgetsOf(field)[0]?.options ?? [];
    const m = matchOption(list, typed, options);
    if (m) return { kind: "choice", export: m[0], display: m[1] };
    note(field, "choice-unmatched");
    return { kind: "freeChoice", text: typed.trim() };
  };

  /** The options of the state box the same answer is split into: a comma-less address is split only for a listed state. */
  const statesFor = (v: string) => {
    const r = rules.find((x) => x.kind === "part" && x.part === "stateCode" && x.var === v);
    return r ? (widgetsOf(r.field)[0]?.options ?? undefined) : undefined;
  };

  for (const rule of rules) {
    if ("when" in rule && rule.when && !holds(rule.when)) continue;
    switch (rule.kind) {
      case "blank":
        break;
      case "answer": {
        let t = text(rule.field, rule.var, rule.scope);
        // The form prints its own "$" before the box, so a typed one is dropped (F-1).
        if (t !== null && rule.dropDollar) t = t.trim().replace(/^\$\s*/, "") || null;
        if (t !== null) put(rule.field, { kind: "text", text: t });
        break;
      }
      case "part": {
        const a = text(rule.field, rule.var, rule.scope);
        if (a === null) break;
        const p = partOf(rule.part, a, statesFor(rule.var));
        if (!p.parsed) note(rule.field, "part-unparsed");
        if (p.text === "") break;
        const target = widgetsOf(rule.field)[0];
        put(rule.field, target?.type === "combo" ? asChoice(rule.field, "state", p.text) : { kind: "text", text: p.text });
        break;
      }
      case "choice": {
        const t = text(rule.field, rule.var, rule.scope);
        if (t !== null) put(rule.field, asChoice(rule.field, rule.list, t));
        break;
      }
      case "freeText": {
        const t = text(rule.field, rule.var, rule.scope);
        if (t !== null) put(rule.field, { kind: "freeChoice", text: t });
        break;
      }
      case "lines": {
        const t = text(rule.field, rule.var, rule.scope);
        if (t === null) break;
        const boxes = rule.fields.map((name) => {
          const w = widgetsOf(name)[0];
          if (!w) throw new Error(`${entry.key}: no field named ${JSON.stringify(name)}`);
          return { name, width: w.rect[2] - w.rect[0], fontSize: w.fontSize };
        });
        // The whole answer is always printed: when it does not fit at the normal size, all lines are set smaller (down to the
        // filler's minimum, in whole points) until it fits (mapping table F-3).
        const natural = Math.max(...boxes.map((b) => (b.fontSize > 0 ? b.fontSize : 10)));
        let size = natural;
        let laid = wrapAcrossFields(t, boxes, { maxSize: size });
        while (laid.overflowText !== "" && size > MIN_FONT_SIZE) {
          size = Math.max(MIN_FONT_SIZE, size - 1);
          laid = wrapAcrossFields(t, boxes, { maxSize: size });
        }
        for (const [name, line] of Object.entries(laid.perField)) if (line !== "") put(name, size < natural ? { kind: "text", text: line, size } : { kind: "text", text: line });
        if (laid.overflowText !== "") note(rule.field, "lines-overflow");
        break;
      }
      case "constant":
        put(rule.field, { kind: "text", text: rule.text });
        break;
      case "check":
        put(rule.field, { kind: "check", on: true });
        break;
      case "state": {
        const c = rule.cases.find((k) => holds(k.when));
        if (c) put(rule.field, { kind: "state", state: c.on });
        break;
      }
    }
  }
  return { values, notes };
}

/** Values and notes for one official template from a petition session (see the header). */
export function resolveOfficialValues(
  app: App,
  state: State,
  templateKey: string,
  entry: OfficialTemplateEntry,
  options: { item?: Answers | null } = {},
): ResolvedOfficial {
  const rules = OFFICIAL_MAPPINGS[templateKey];
  if (!rules) throw new Error(`No official mapping for ${templateKey}`);
  const s = documentScope(app, state);
  let item = options.item !== undefined ? options.item : s.item;
  // The fee waiver is made once per session, after the petition loop. Its caption (case number, court, county, division) is
  // filled only when there is exactly one petition to take it from (IFP-1, decided 2026-12-30); otherwise it stays blank.
  if (templateKey === "in-forma-pauperis" && options.item === undefined) item = !state.draftItem && state.items.length === 1 ? state.items[0]! : null;
  return resolveOfficialFromAnswers(rules, entry, { globals: s.globals, item }, app.content.shortcuts);
}
