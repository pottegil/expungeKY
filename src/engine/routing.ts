// Evaluates and prints the declarative routing tables.
import { evalCondition, isTruthy } from "./conditions.ts";
import type { Answers, Expr, Route, Shortcuts } from "./types.ts";

export function evalExpr(e: Expr, answers: Answers, shortcuts: Shortcuts): boolean {
  switch (e.op) {
    case "all":
      return e.of.every((x) => evalExpr(x, answers, shortcuts));
    case "any":
      return e.of.some((x) => evalExpr(x, answers, shortcuts));
    case "not":
      return !evalExpr(e.of, answers, shortcuts);
    case "eq":
      return answers[e.var] === e.value;
    case "truthy":
      return isTruthy(answers[e.var]);
    case "no":
      return answers[e.var] === false;
    case "ticked": {
      const g = answers[e.var];
      return typeof g === "object" && g !== null && g[e.key] === true;
    }
    case "shortcut":
      return evalCondition(e.name, answers, shortcuts);
  }
}

export function nextScreenFor(route: Route, answers: Answers, shortcuts: Shortcuts): string {
  for (const r of route.rules) if (evalExpr(r.when, answers, shortcuts)) return r.to;
  return route.otherwise;
}

export function formatExpr(e: Expr, names: Record<string, string>): string {
  const n = (v: string) => names[v] ?? v;
  switch (e.op) {
    case "all":
      return e.of.map((x) => formatExpr(x, names)).join(" AND ");
    case "any":
      return "(" + e.of.map((x) => formatExpr(x, names)).join(" OR ") + ")";
    case "not":
      return "NOT " + (e.of.op === "all" || e.of.op === "any" ? `(${formatExpr(e.of, names)})` : formatExpr(e.of, names));
    case "eq":
      return `${n(e.var)} = "${e.value}"`;
    case "truthy":
      return `${n(e.var)} is Yes/set`;
    case "no":
      return `${n(e.var)} = No (answered)`;
    case "ticked":
      return `${n(e.var)} has "${e.key}" ticked`;
    case "shortcut":
      return `shortcut ${e.name}`;
  }
}

/** Human-readable routing table, one line per rule, for the owner to review. */
export function formatRouting(routing: Record<string, Route>, names: Record<string, string>): string {
  const lines: string[] = [];
  for (const [screen, route] of Object.entries(routing)) {
    for (const r of route.rules) lines.push(`${screen}: IF ${formatExpr(r.when, names)} -> ${r.to}`);
    lines.push(`${screen}: ${route.rules.length ? "OTHERWISE" : "ALWAYS"} -> ${route.otherwise}`);
  }
  return lines.join("\n");
}
