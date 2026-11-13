// Parser and applier for approved text corrections in docs/owner-approvals.md.
//
// A row applies only when its Status is exactly "approved" and its Location starts
// with one of the three app prefixes. Applying a row means replacing exactly one
// occurrence of "Current text" with "Proposed text" in the one string named by Location.
// Anything else (current text missing or ambiguous, unknown location) is a hard error.

import { readFileSync, existsSync } from "node:fs";

export const APP_PREFIXES = ["eligibility", "petition", "charge-lookup"] as const;

export interface ApprovalRow {
  id: string;
  location: string;
  current: string;
  proposed: string;
  status: string;
}

export type ParsedLocation =
  | { app: string; screen: string; kind: "body" }
  | { app: string; screen: string; kind: "field-label"; variable: string }
  | { app: string; screen: string; kind: "choice-label"; variable: string; value: string };

/** Minimal shape of a generated app file that the applier edits (strings are replaced in place). */
export interface ApprovalTarget {
  screens: Array<{
    id: string;
    body: string;
    fields: Array<{
      var: string;
      label: string;
      choices: Array<{ value: string; label: string }>;
    }>;
  }>;
}

/** Split a Markdown table row into trimmed cells, honouring `\|` escapes and ignoring pipes inside backtick spans. */
export function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = "";
  let tick = 0; // length of the currently open backtick run, 0 if none
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
      continue;
    }
    if (ch === "`") {
      let j = i;
      while (s[j] === "`") j++;
      const run = j - i;
      if (tick === 0) tick = run;
      else if (tick === run) tick = 0;
      cur += s.slice(i, j);
      i = j - 1;
      continue;
    }
    if (ch === "|" && tick === 0) {
      cells.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

/** Remove one layer of backtick wrapping (single or multiple backticks) from a cell. */
export function unwrapBackticks(cell: string): string {
  const m = /^(`+)([\s\S]*)\1$/.exec(cell);
  if (!m) return cell;
  let inner = m[2];
  if (m[1].length > 1 && inner.startsWith(" ") && inner.endsWith(" ") && inner.trim() !== "") {
    inner = inner.slice(1, -1);
  }
  return inner;
}

function normalizeHeader(cell: string): string {
  return cell.replace(/[*`]/g, "").trim().toLowerCase();
}

/** Parse every table whose header has ID | Location | Current text | Proposed text | Status. */
export function parseApprovals(markdown: string): ApprovalRow[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const rows: ApprovalRow[] = [];
  let cols: Record<string, number> | null = null;
  for (const line of lines) {
    if (!line.trim().startsWith("|")) {
      cols = null;
      continue;
    }
    const cells = splitRow(line);
    const names = cells.map(normalizeHeader);
    if (
      names.includes("id") &&
      names.includes("location") &&
      names.includes("current text") &&
      names.includes("proposed text") &&
      names.includes("status")
    ) {
      cols = {
        id: names.indexOf("id"),
        location: names.indexOf("location"),
        current: names.indexOf("current text"),
        proposed: names.indexOf("proposed text"),
        status: names.indexOf("status"),
      };
      continue;
    }
    if (!cols) continue;
    if (cells.every((c) => /^:?-{2,}:?$/.test(c) || c === "")) continue; // separator row
    const get = (i: number): string => (i < cells.length ? cells[i] : "");
    rows.push({
      id: get(cols.id),
      location: unwrapBackticks(get(cols.location)),
      current: unwrapBackticks(get(cols.current)),
      proposed: unwrapBackticks(get(cols.proposed)),
      status: get(cols.status),
    });
  }
  return rows;
}

export function isApproved(row: ApprovalRow): boolean {
  return row.status.replace(/[*\s]/g, "").toLowerCase() === "approved";
}

export function isAppLocation(location: string): boolean {
  return APP_PREFIXES.some((p) => location.startsWith(p + ":"));
}

/** Approved rows addressed to one of the three apps; all other rows are ignored. */
export function approvedAppRows(rows: ApprovalRow[]): ApprovalRow[] {
  return rows.filter((r) => isAppLocation(r.location) && isApproved(r));
}

export function parseLocation(location: string, rowId = "?"): ParsedLocation {
  const parts = location.split(":");
  const bad = (why: string): Error => new Error(`Approval row ${rowId}: bad location (${why}): ${location.slice(0, 80)}`);
  const app = parts[0];
  if (!(APP_PREFIXES as readonly string[]).includes(app)) throw bad("unknown app");
  const screen = parts[1];
  if (!screen || !/^S\d+$/.test(screen)) throw bad("screen");
  const kind = parts[2];
  if (kind === "body" && parts.length === 3) return { app, screen, kind: "body" };
  if (kind === "field" && parts.length === 5 && parts[4] === "label" && parts[3]) {
    return { app, screen, kind: "field-label", variable: parts[3] };
  }
  if (kind === "choice" && parts.length >= 6 && parts[parts.length - 1] === "label" && parts[3]) {
    return { app, screen, kind: "choice-label", variable: parts[3], value: parts.slice(4, -1).join(":") };
  }
  throw bad("kind");
}

function countOccurrences(text: string, needle: string): number {
  let n = 0;
  for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + 1)) n++;
  return n;
}

/** Replace exactly one occurrence of `current` in `text`; throw otherwise. */
export function replaceExactlyOnce(text: string, current: string, proposed: string, where: string): string {
  if (current === "") throw new Error(`${where}: Current text is empty`);
  const n = countOccurrences(text, current);
  if (n !== 1) {
    throw new Error(`${where}: Current text found ${n} times (need exactly 1): ${JSON.stringify(current.slice(0, 80))}`);
  }
  const i = text.indexOf(current);
  return text.slice(0, i) + proposed + text.slice(i + current.length);
}

/** Apply approved rows for `appKey` to the target in place. Throws on any mismatch. Returns the rows applied. */
export function applyApprovals(appKey: string, target: ApprovalTarget, rows: ApprovalRow[]): ApprovalRow[] {
  const applied: ApprovalRow[] = [];
  for (const row of approvedAppRows(rows)) {
    const loc = parseLocation(row.location, row.id);
    if (loc.app !== appKey) continue;
    const where = `Approval row ${row.id} (${row.location.slice(0, 60)})`;
    const screen = target.screens.find((s) => s.id === loc.screen);
    if (!screen) throw new Error(`${where}: no such screen`);
    if (loc.kind === "body") {
      screen.body = replaceExactlyOnce(screen.body, row.current, row.proposed, where);
    } else {
      const fields = screen.fields.filter((f) => f.var === loc.variable);
      if (fields.length !== 1) throw new Error(`${where}: expected 1 field with that variable, found ${fields.length}`);
      const field = fields[0];
      if (loc.kind === "field-label") {
        field.label = replaceExactlyOnce(field.label, row.current, row.proposed, where);
      } else {
        const choices = field.choices.filter((c) => c.value === loc.value);
        if (choices.length !== 1) throw new Error(`${where}: expected 1 choice with that value, found ${choices.length}`);
        choices[0].label = replaceExactlyOnce(choices[0].label, row.current, row.proposed, where);
      }
    }
    applied.push(row);
  }
  return applied;
}

/** Read and parse the approvals file; a missing file means no rows. */
export function loadApprovals(path: string): ApprovalRow[] {
  if (!existsSync(path)) return [];
  return parseApprovals(readFileSync(path, "utf8"));
}
