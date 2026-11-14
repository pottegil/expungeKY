// Evaluates the platform's named conditions ("shortcuts") and field show-if conditions.
//
// Inferred semantics (the capture records definitions, not the evaluator):
//  * An operand is a variable (answer lookup), a shortcut (evaluated recursively) or a constant. When a definition carries
//    no syntactic type, a name starting `___ivn_` / `___shortcut_` or present in the shortcut map is a variable, anything
//    else a constant (JSON literal such as "F_Guilty" or the number 250).
//  * Truthy: true, a non-empty string, a non-zero number, a non-empty array, an object with at least one truthy value
//    (a checkbox group with a ticked box). Unset (undefined/null) is falsy.
//  * Null disposition (content `app.nullDisposition`, default "strong"), one rule for show-if, attachments and shortcuts:
//      - "strong": any operator applied to an UNSET operand yields unset (falsy when finally tested): boolean_not,
//        string_equal, has_truthy/has_falsy_value_at_key, string_length, number_greater_or_equal. boolean_and / boolean_or
//        use three-valued (SQL-like) logic: false AND unset = false, true AND unset = unset, true OR unset = true,
//        false OR unset = unset. So "not F_EXCLUDED" with F_EXCLUDED never answered is NOT true; this is why S06's
//        "not eligible" note is hidden before answering and why S28 offers only the Pardon template when Pardon = Yes.
//      - "weak": unset is simply false, so boolean_not(unset) = true and has_falsy_value_at_key(unset) = true.
//    A rendered checkbox group holds an object (initialDraft makes it all-false), so has_falsy on it is true; only a group
//    never shown/answered is unset.
//  * Multi-expression definitions combine left to right. Expression 1 supplies the first value. For expression i >= 2 the
//    `linkingOperatorIdentifier` on that expression joins the running result to the value of expression i
//    (boolean_or / boolean_and / number_greater_or_equal). With no linking operator the later value replaces the running one.
//  * An operator "" returns its left operand's value unchanged (a bare variable or a constant).
//  * mode "conditional" is a text selector: the first branch (by order) whose `condition` is truthy yields its `value`
//    (a variable's answer, or a literal for a constant); otherwise `fallback`.

import type { Answers, Field, ShortcutDefinition, ShortcutExpression, Shortcuts } from "./types.ts";

export interface EvalOptions {
  /** From the app content (`app.nullDisposition`). Default "strong". */
  nullDisposition?: string | null;
}

const isStrong = (opts: EvalOptions): boolean => opts.nullDisposition !== "weak";

type Value = unknown;

export function isUnset(v: Value): boolean {
  return v === undefined || v === null;
}

export function isTruthy(v: Value): boolean {
  if (isUnset(v)) return false;
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "object") return Object.values(v as Record<string, unknown>).some(isTruthy);
  return false;
}

function looksLikeVariable(name: string, shortcuts: Shortcuts): boolean {
  return name.startsWith("___ivn_") || name.startsWith("___shortcut_") || name in shortcuts;
}

function parseLiteral(raw: string): Value {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/** Resolve an operand string according to its syntactic type (or by shape when the type is absent). */
function operand(raw: string | undefined, type: string | null | undefined, answers: Answers, shortcuts: Shortcuts, opts: EvalOptions, depth: number): Value {
  if (raw === undefined || raw === "") return undefined;
  const isVar = type ? type === "variable" : looksLikeVariable(raw, shortcuts);
  return isVar ? resolveName(raw, answers, shortcuts, opts, depth + 1) : parseLiteral(raw);
}

function applyOperator(op: string, left: Value, right: Value, opts: EvalOptions): Value {
  if (op === "") return left;
  const strong = isStrong(opts);
  if (op === "boolean_and" || op === "boolean_or") {
    const lu = isUnset(left);
    const ru = isUnset(right);
    if (!strong) return op === "boolean_and" ? isTruthy(left) && isTruthy(right) : isTruthy(left) || isTruthy(right);
    const l = lu ? undefined : isTruthy(left);
    const r = ru ? undefined : isTruthy(right);
    if (op === "boolean_and") return l === false || r === false ? false : l === undefined || r === undefined ? undefined : true;
    return l === true || r === true ? true : l === undefined || r === undefined ? undefined : false;
  }
  if (strong && isUnset(left)) return undefined;
  switch (op) {
    case "boolean_not":
      return !isTruthy(left);
    case "string_equal":
      return !isUnset(left) && String(left) === String(right);
    case "has_truthy_value_at_key": {
      const obj = left as Record<string, unknown> | null | undefined;
      return !!obj && typeof obj === "object" && isTruthy(obj[String(right)]);
    }
    case "has_falsy_value_at_key": {
      const obj = left as Record<string, unknown> | null | undefined;
      return !(obj && typeof obj === "object" && isTruthy(obj[String(right)]));
    }
    case "string_length":
      return isUnset(left) ? 0 : String(left).length;
    case "number_greater_or_equal":
      return Number(left) >= Number(right);
    default:
      throw new Error(`Unsupported condition operator: ${op}`);
  }
}

function evalExpressions(exprs: ShortcutExpression[], answers: Answers, shortcuts: Shortcuts, opts: EvalOptions, depth: number): Value {
  const ordered = [...exprs].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  let acc: Value = undefined;
  ordered.forEach((e, i) => {
    const left = operand(e.leftHandValue, e.leftHandSyntacticType, answers, shortcuts, opts, depth);
    const right = operand(e.rightHandValue, e.rightHandSyntacticType, answers, shortcuts, opts, depth);
    const value = applyOperator(e.operatorIdentifier ?? "", left, right, opts);
    const link = e.linkingOperatorIdentifier ?? "";
    acc = i === 0 || !link ? value : applyOperator(link, acc, value, opts);
  });
  return acc;
}

function evalConditional(def: ShortcutDefinition, answers: Answers, shortcuts: Shortcuts, opts: EvalOptions, depth: number): Value {
  const branches = [...(def.conditions ?? [])].sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  for (const b of branches) {
    if (b.condition && isTruthy(resolveName(b.condition, answers, shortcuts, opts, depth + 1))) {
      const v = b.value ?? "";
      const isVar = b.valueSyntacticType ? b.valueSyntacticType === "variable" : looksLikeVariable(v, shortcuts);
      const out = isVar ? resolveName(v, answers, shortcuts, opts, depth + 1) : v;
      return isUnset(out) ? "" : out;
    }
  }
  return def.fallback ?? "";
}

/** Value of a variable or shortcut name. */
export function resolveName(name: string, answers: Answers, shortcuts: Shortcuts, opts: EvalOptions = {}, depth = 0): Value {
  if (depth > 20) throw new Error(`Condition nesting too deep at ${name}`);
  const def = shortcuts[name];
  if (def) {
    return def.mode === "conditional"
      ? evalConditional(def, answers, shortcuts, opts, depth)
      : evalExpressions(def.expressions ?? [], answers, shortcuts, opts, depth);
  }
  return answers[name];
}

/** True when the variable or shortcut `name` is truthy for these answers. Unset = falsy. */
export function evalCondition(name: string, answers: Answers, shortcuts: Shortcuts, opts: EvalOptions = {}): boolean {
  return isTruthy(resolveName(name, answers, shortcuts, opts));
}

/** Evaluate a `mode: "conditional"` shortcut (or any name) to a string. */
export function evalText(name: string, answers: Answers, shortcuts: Shortcuts, opts: EvalOptions = {}): string {
  const v = resolveName(name, answers, shortcuts, opts);
  return isUnset(v) ? "" : typeof v === "string" ? v : String(v);
}

/** Show-if of a field: `showIf` alone, or `showIf <showIfOperator> showIfRight`. No showIf = always visible. */
export function isFieldShown(field: Pick<Field, "showIf" | "showIfOperator" | "showIfRight">, answers: Answers, shortcuts: Shortcuts, opts: EvalOptions = {}): boolean {
  if (!field.showIf) return true;
  if (field.showIfOperator) {
    const left = resolveName(field.showIf, answers, shortcuts, opts);
    const right = field.showIfRight ? operand(field.showIfRight, null, answers, shortcuts, opts, 0) : undefined;
    return isTruthy(applyOperator(field.showIfOperator, left, right, opts));
  }
  return evalCondition(field.showIf, answers, shortcuts, opts);
}
