// Reproducibility of content/apps/*.json and unit tests of the approvals applier (synthetic strings only).

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import {
  applyApprovals,
  approvedAppRows,
  isApproved,
  parseApprovals,
  parseLocation,
  replaceExactlyOnce,
  loadApprovals,
} from "../scripts/lib/approvals.ts";
import { addScreens } from "../scripts/lib/added-screens.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("generator reproducibility", () => {
  it("regenerates content/apps/*.json byte for byte", () => {
    const out = mkdtempSync(join(tmpdir(), "expungeky-gen-"));
    try {
      execFileSync(process.execPath, [join(root, "scripts", "generate-content.ts"), "--out", out], { cwd: root, stdio: "pipe" });
      for (const f of ["eligibility.json", "petition.json", "charge-lookup.json"]) {
        const fresh = readFileSync(join(out, f));
        const committed = readFileSync(join(root, "content", "apps", f));
        expect(fresh.equals(committed), `${f} differs from a fresh generator run`).toBe(true);
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});

function target() {
  return {
    screens: [
      {
        id: "S01",
        body: "Alpha beta gamma.",
        fields: [
          {
            var: "___ivn_1",
            label: "Delta epsilon",
            choices: [
              { value: "A", label: "Zeta eta" },
              { value: "B:C", label: "Theta iota" },
            ],
          },
        ],
      },
    ],
  };
}

const header = "| ID | Location | Current text | Proposed text | Status |\n|---|---|---|---|---|\n";

describe("approvals applier", () => {
  it("applies approved rows to body, field label and choice label", () => {
    const md =
      header +
      "| T1 | `petition:S01:body` | `beta` | `BETA` | approved |\n" +
      "| T2 | petition:S01:field:___ivn_1:label | `epsilon` | `EPS` | **Approved** |\n" +
      "| T3 | petition:S01:choice:___ivn_1:A:label | `Zeta eta` | `ETA` |  approved  |\n" +
      "| T4 | petition:S01:choice:___ivn_1:B:C:label | `Theta` | `THETA` | approved |\n";
    const t = target();
    const applied = applyApprovals("petition", t, parseApprovals(md));
    expect(applied.map((r) => r.id)).toEqual(["T1", "T2", "T3", "T4"]);
    expect(t.screens[0].body).toBe("Alpha BETA gamma.");
    expect(t.screens[0].fields[0].label).toBe("Delta EPS");
    expect(t.screens[0].fields[0].choices[0].label).toBe("ETA");
    expect(t.screens[0].fields[0].choices[1].label).toBe("THETA iota");
  });

  it("ignores rows that are not approved, other prefixes, and other apps", () => {
    const md =
      header +
      "| N1 | petition:S01:body | `beta` | `X` | pending |\n" +
      "| N2 | petition:S01:body | `beta` | `X` | not approved |\n" +
      "| N3 | petition:S01:body | `beta` | `X` | approved? |\n" +
      "| N4 | page:home:text | `nothing here` | `X` | approved |\n" +
      "| N5 | link:foo | `nothing here` | `X` | approved |\n" +
      "| N6 | eligibility:S01:body | `beta` | `X` | approved |\n";
    const t = target();
    const rows = parseApprovals(md);
    expect(rows).toHaveLength(6);
    expect(rows.filter(isApproved).map((r) => r.id)).toEqual(["N4", "N5", "N6"]);
    expect(approvedAppRows(rows).map((r) => r.id)).toEqual(["N6"]);
    expect(applyApprovals("petition", t, rows)).toEqual([]);
    expect(t).toEqual(target());
  });

  it("fails when Current text is missing", () => {
    const rows = parseApprovals(header + "| M1 | petition:S01:body | `omega` | `X` | approved |\n");
    expect(() => applyApprovals("petition", target(), rows)).toThrow(/found 0 times/);
  });

  it("fails when Current text occurs more than once", () => {
    const t = target();
    t.screens[0].body = "ab ab";
    const rows = parseApprovals(header + "| D1 | petition:S01:body | `ab` | `X` | approved |\n");
    expect(() => applyApprovals("petition", t, rows)).toThrow(/found 2 times/);
  });

  it("fails on unknown screen, field or choice, and on a bad location", () => {
    const row = (loc: string) => parseApprovals(header + `| U1 | ${loc} | \`beta\` | \`X\` | approved |\n`);
    expect(() => applyApprovals("petition", target(), row("petition:S99:body"))).toThrow(/no such screen/);
    expect(() => applyApprovals("petition", target(), row("petition:S01:field:___ivn_9:label"))).toThrow(/field/);
    expect(() => applyApprovals("petition", target(), row("petition:S01:choice:___ivn_1:Z:label"))).toThrow(/choice/);
    expect(() => applyApprovals("petition", target(), row("petition:S01:nonsense"))).toThrow(/bad location/);
  });

  it("parses locations and cells with escaped pipes and double backticks", () => {
    expect(parseLocation("charge-lookup:S02:body")).toEqual({ app: "charge-lookup", screen: "S02", kind: "body" });
    expect(parseLocation("eligibility:S05:choice:___ivn_7:a:b:label")).toEqual({
      app: "eligibility",
      screen: "S05",
      kind: "choice-label",
      variable: "___ivn_7",
      value: "a:b",
    });
    const rows = parseApprovals(header + "| P1 | petition:S01:body | `a \\| b` | `` x`y `` | approved |\n");
    expect(rows[0].current).toBe("a | b");
    expect(rows[0].proposed).toBe("x`y");
  });

  it("replaceExactlyOnce rejects an empty Current", () => {
    expect(() => replaceExactlyOnce("abc", "", "x", "row")).toThrow(/empty/);
  });
});

describe("added screens (petition S79)", () => {
  const rows = loadApprovals(join(root, "docs", "owner-approvals.md"));
  const mine = (r: { location: string }) => r.location.startsWith("new:petition:S79:");
  const empty = () => ({ screens: [] as any[], shortcuts: {} as Record<string, unknown> });

  it("builds the screen from the approved rows and only for the petition app", () => {
    const content = empty();
    addScreens("petition", content, rows);
    expect(content.screens.map((s) => [s.id, s.blockId])).toEqual([["S79", "x-installment"]]);
    expect(Object.keys(content.shortcuts)).toEqual(["x_installment_frequency_other"]);
    const other = empty();
    addScreens("eligibility", other, rows);
    expect(other).toEqual(empty());
  });

  it("fails when a row is missing, not approved, duplicated or unused", () => {
    const one = rows.find(mine)!;
    const add = (list: typeof rows) => () => addScreens("petition", empty(), list);
    expect(add(rows.filter((r) => r !== one))).toThrow(/found 0/);
    expect(add(rows.map((r) => (r === one ? { ...r, status: "proposed" } : r)))).toThrow(/not approved/);
    expect(add([...rows, one])).toThrow(/found 2/);
    expect(add([...rows, { ...one, id: "Z", location: "new:petition:S79:field:x_none:label" }])).toThrow(/unused/);
  });
});
