// Text fidelity: every user-facing string in the three captured apps must survive into
// content/apps/*.json exactly (only \r\n -> \n, plus approved rows from docs/owner-approvals.md).
// Screens the rebuild adds (petition S79) hold only the words of approved `new:<app>:<screen>:...` rows.
// This test walks the raw JSON on its own; it does not share code with the generator.

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import {
  approvedAppRows,
  isApproved,
  loadApprovals,
  parseLocation,
  replaceExactlyOnce,
} from "../scripts/lib/approvals.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const APPS = [
  { key: "eligibility", dir: "03-eligibility-app", file: "eligibility.json", screens: 39, added: [] as string[] },
  { key: "petition", dir: "04-petition-app", file: "petition.json", screens: 78, added: ["S79"] },
  { key: "charge-lookup", dir: "05-charge-lookup-app", file: "charge-lookup.json", screens: 2, added: [] as string[] },
];

const json = (p: string): any => JSON.parse(readFileSync(p, "utf8"));
const norm = (s: string): string => s.replace(/\r\n/g, "\n");
const clip = (s: unknown): string => {
  const t = String(s);
  return JSON.stringify(t.length > 80 ? t.slice(0, 80) + "..." : t);
};

const allRows = loadApprovals(join(root, "docs", "owner-approvals.md"));
const approvals = approvedAppRows(allRows);

/** Collect expected strings from raw blocks.json, keyed by location. */
function rawStrings(dir: string, appKey: string): { map: Map<string, string>; fields: number; choices: number } {
  const raw = join(root, "docs", dir, "raw");
  const blocks = json(join(raw, "blocks.json"));
  const index: Record<string, string> = json(join(raw, "screen_index.json"));
  const map = new Map<string, string>();
  let fields = 0;
  let choices = 0;
  for (const [sid, blockId] of Object.entries(index)) {
    const b = blocks[blockId];
    if (typeof b.subquestion === "string") map.set(`${sid}:body`, norm(b.subquestion));
    for (const f of b.fields ?? []) {
      fields++;
      const v = f.immutableVariableName;
      if (typeof f.label === "string") map.set(`${sid}:field:${v}:label`, norm(f.label));
      if (typeof f.collapseBody === "string") map.set(`${sid}:field:${v}:collapse`, norm(f.collapseBody));
      for (const c of f.choices ?? []) {
        choices++;
        map.set(`${sid}:choice:${v}:${c.value}:label`, norm(c.label));
      }
    }
  }
  // approved corrections, applied to the expected strings
  for (const row of approvals) {
    const loc = parseLocation(row.location, row.id);
    if (loc.app !== appKey) continue;
    const key =
      loc.kind === "body"
        ? `${loc.screen}:body`
        : loc.kind === "field-label"
          ? `${loc.screen}:field:${loc.variable}:label`
          : `${loc.screen}:choice:${loc.variable}:${loc.value}:label`;
    const cur = map.get(key);
    if (cur === undefined) throw new Error(`Approval row ${row.id}: no raw string at ${key}`);
    map.set(key, replaceExactlyOnce(cur, row.current, row.proposed, `Approval row ${row.id}`));
  }
  return { map, fields, choices };
}

/** Collect the strings from the generated content file. */
function contentStrings(content: any): { map: Map<string, string>; fields: number; choices: number } {
  const map = new Map<string, string>();
  let fields = 0;
  let choices = 0;
  for (const s of content.screens) {
    if (typeof s.body === "string") map.set(`${s.id}:body`, s.body);
    for (const f of s.fields) {
      fields++;
      if (typeof f.label === "string") map.set(`${s.id}:field:${f.var}:label`, f.label);
      if (typeof f.collapseBody === "string") map.set(`${s.id}:field:${f.var}:collapse`, f.collapseBody);
      for (const c of f.choices) {
        choices++;
        map.set(`${s.id}:choice:${f.var}:${c.value}:label`, c.label);
      }
    }
  }
  return { map, fields, choices };
}

function flatten(obj: any, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object") for (const [k2, v2] of flatten(v, key)) out.set(k2, v2);
    else out.set(key, String(v));
  }
  return out;
}

describe.each(APPS)("text fidelity: $key", (app) => {
  const generated = json(join(root, "content", "apps", app.file));
  // captured screens are compared with the raw capture; added screens with their approval rows (last test)
  const content = { ...generated, screens: generated.screens.filter((s: any) => !app.added.includes(s.id)) };
  const expected = rawStrings(app.dir, app.key);
  const actual = contentStrings(content);

  it("has the same screens, fields and choices as the raw capture", () => {
    expect(content.screens.length).toBe(app.screens);
    expect(actual.fields).toBe(expected.fields);
    expect(actual.choices).toBe(expected.choices);
    const raw = json(join(root, "docs", app.dir, "raw", "screen_index.json"));
    expect(content.screens.map((s: any) => [s.id, s.blockId])).toEqual(Object.entries(raw).sort(([a], [b]) => (a < b ? -1 : 1)));
  });

  it("has no string without a raw counterpart, and none missing", () => {
    const extra = [...actual.map.keys()].filter((k) => !expected.map.has(k));
    const missing = [...expected.map.keys()].filter((k) => !actual.map.has(k));
    expect({ extra, missing }).toEqual({ extra: [], missing: [] });
  });

  it("reproduces every string exactly (with approved corrections applied)", () => {
    const bad: string[] = [];
    for (const [key, want] of expected.map) {
      const got = actual.map.get(key);
      if (got !== want) {
        let i = 0;
        while (i < want.length && i < (got ?? "").length && want[i] === got![i]) i++;
        bad.push(`${app.key} ${key}: differs at index ${i} (raw length ${want.length}, content length ${got?.length}) near ${clip(want.slice(Math.max(0, i - 20), i + 20))}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("adds only the listed screens, each string of them exactly its approved row", () => {
    const added = generated.screens.filter((s: any) => app.added.includes(s.id));
    expect(added.map((s: any) => s.id)).toEqual(app.added);
    const prefix = `new:${app.key}:`;
    const rows = allRows.filter((r) => r.location.startsWith(prefix));
    expect(rows.filter((r) => !isApproved(r))).toEqual([]);
    const want = new Map(rows.map((r) => [r.location.slice(prefix.length), r.proposed]));
    expect(want.size).toBe(rows.length);
    const got = contentStrings({ screens: added }).map;
    for (const s of added) {
      // the body is a bold title line and a paragraph, made of two rows
      const title = want.get(`${s.id}:body:title`);
      const text = want.get(`${s.id}:body:text`);
      expect(got.get(`${s.id}:body`)).toBe(`**${title}**\n\n\n${text}`);
      got.delete(`${s.id}:body`);
      want.delete(`${s.id}:body:title`);
      want.delete(`${s.id}:body:text`);
      expect(s.attachments).toEqual([]);
    }
    expect(Object.fromEntries(got)).toEqual(Object.fromEntries(want));
  });

  it("has platform UI strings equal to the app_meta English translations", () => {
    const meta = json(join(root, "docs", app.dir, "raw", "app_meta.json"));
    const t = flatten(JSON.parse(meta.translations).en);
    const md = readFileSync(join(root, "docs", "06-app-platform-behavior.md"), "utf8");
    const start = md.indexOf("## Platform UI strings");
    const next = md.indexOf("\n## ", start + 5);
    const keys = [...md.slice(start, next < 0 ? undefined : next).matchAll(/^\| `([^`]+)` \|/gm)].map((m) => m[1]);
    expect(Object.keys(content.strings)).toEqual(keys);
    expect(keys.length).toBe(87);
    const bad: string[] = [];
    for (const [k, v] of Object.entries<string>(content.strings)) {
      if (t.get(k) !== v) bad.push(`${app.key} strings.${k}: ${clip(v)}`);
    }
    expect(bad).toEqual([]);
  });
});
