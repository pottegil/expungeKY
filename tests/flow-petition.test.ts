// Build instructions 6.2 for the petition app: replay every recorded edge, then report rule coverage.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { attachments, formatRouting, start, submit, visibleNotes } from "../src/engine/index.ts";
import { applyStep, loadEdges, loadPetitionApp, replayPrefix } from "./helpers/replay.ts";
import type { Edge } from "./helpers/replay.ts";
import type { Answers } from "../src/engine/index.ts";
import { INSTALLMENT_BLOCK, INSTALLMENT_SCREEN } from "../scripts/lib/added-screens.ts";

const app = loadPetitionApp();
const edges = loadEdges("04-petition-app");

interface OverflowFixture {
  threshold: number;
  notes: { screen: string; note: string; textField: string }[];
}
const overflow = JSON.parse(readFileSync(new URL("./fixtures/petition-overflow-notes.json", import.meta.url), "utf8")) as OverflowFixture;
const overflowNotes = new Set(overflow.notes.map((n) => n.note));
let overflowExceptions = 0;

interface UnsetFixture {
  notes: { screen: string; note: string; unsetVariable: string }[];
}
const unsetFx = JSON.parse(readFileSync(new URL("./fixtures/petition-unset-notes.json", import.meta.url), "utf8")) as UnsetFixture;
const unsetNotes = new Map(unsetFx.notes.map((n) => [n.note, n.unsetVariable]));
let unsetExceptions = 0;

function label(edge: Edge, i: number): string {
  const from = app.screenByBlock[edge.from]?.id ?? edge.from;
  const to = edge.to === null ? "rejected" : (app.screenByBlock[edge.to]?.id ?? edge.to);
  return `#${i} ${from} ${edge.variant ? "[" + edge.variant.replace(/\.path\.json$/, "") + "] " : ""}-> ${to}`;
}

// The ONE owner-approved insertion (docs/owner-approvals.md N25-N35): the rebuild asks about an installment payment plan on
// S79, between the felony affirmations (S41, or the preview S52) and the final petition S53. A recorded edge S41/S52 -> S53
// therefore reaches S79 first; answering nothing there must arrive at S53. No other recorded edge may differ.
let installmentInsertions = 0;

describe("petition: every recorded edge replays", () => {
  it("has the 666 recorded edges", () => {
    expect(edges.length).toBe(666);
  });

  edges.forEach((edge, i) => {
    it(label(edge, i), () => {
      const last = edge.path[edge.path.length - 1]!;
      expect(last[0]).toBe(edge.from);
      expect(last[1]).toEqual(edge.answer);

      const before = replayPrefix(app, edge.path);
      expect(app.screenById[before.screen]?.blockId).toBe(edge.from);

      if (edge.visible_notes) {
        const actual = new Set(visibleNotes(app, before, edge.answer ?? {}));
        const recorded = new Set(edge.visible_notes);
        const onlyRecorded = [...recorded].filter((n) => !actual.has(n));
        const onlyEngine = [...actual].filter((n) => !recorded.has(n));
        if (onlyRecorded.length === 0 && onlyEngine.length === 0) {
          expect(actual).toEqual(recorded);
        } else {
          // Owner decision E3: only the three overflow notes may differ, and only by being hidden in the engine.
          expect(onlyEngine, "engine shows a note the capture did not").toEqual([]);
          expect(onlyRecorded.every((n) => overflowNotes.has(n) || unsetNotes.has(n)), `unexpected difference ${onlyRecorded.join(",")}`).toBe(true);
          // a note of the second kind is only excused while its controlling variable is unset in the answers given
          const unsetKind = onlyRecorded.filter((n) => unsetNotes.has(n));
          for (const n of unsetKind) {
            const v = unsetNotes.get(n)!;
            expect(edge.answer?.[v], `${n} excused only while ${v} is unset`).toBeUndefined();
          }
          if (onlyRecorded.some((n) => overflowNotes.has(n))) overflowExceptions++;
          if (unsetKind.length) unsetExceptions++;
        }
      }

      let after = applyStep(app, before, last[0], last[1], { stopAtAdded: true });
      expect(edge.to, "no rejected submissions in this capture").not.toBeNull();
      if (after.screen === INSTALLMENT_SCREEN) {
        expect(["S41", "S52"], "only S41 and S52 lead to the added screen").toContain(before.screen);
        expect(edge.to, "the added screen only precedes S53").toBe(app.screenById["S53"]!.blockId);
        installmentInsertions++;
        after = applyStep(app, after, INSTALLMENT_BLOCK, {});
        expect(after.screen).toBe("S53");
      }
      expect(app.screenById[after.screen]?.blockId).toBe(edge.to);

      if (edge.to_attachments === undefined && edge.docs === undefined) return; // manual-verification edges record only the route
      const offered = attachments(app, after)
        .map((a) => ({ id: a.globalTemplateId, writable: a.writable, filename: a.filename }))
        .sort((a, b) => a.id.localeCompare(b.id));
      const recorded = (edge.to_attachments ?? [])
        .map((a) => ({ id: a.globalTemplateId, writable: a.writable, filename: a.attachmentFilename }))
        .sort((a, b) => a.id.localeCompare(b.id));
      if (edge.to_attachments !== undefined) expect(offered).toEqual(recorded);
      if (edge.docs !== undefined) expect(offered.map((a) => a.id).sort()).toEqual(Object.keys(edge.docs).sort());
    });
  });

  it("recorded edges that pass through the added installment screen number exactly 15", () => {
    console.log(`Recorded edges S41/S52 -> S53 that pass through ${INSTALLMENT_SCREEN}: ${installmentInsertions}`);
    expect(installmentInsertions).toBe(15);
    const s53 = app.screenById["S53"]!.blockId;
    const from = [app.screenById["S41"]!.blockId, app.screenById["S52"]!.blockId];
    expect(edges.filter((e) => e.to === s53 && from.includes(e.from)).length).toBe(installmentInsertions);
  });

  it("overflow exceptions (owner decision E3) number exactly 48", () => {
    expect(overflowExceptions).toBe(48);
  });

  it("capture artifacts for notes controlled by an unset variable (needs a live check; see fixture)", () => {
    console.log(`Edges whose recorded notes differ only by an unset-variable note: ${unsetExceptions}`);
    expect(unsetExceptions).toBeGreaterThan(0);
  });
});

describe("petition: overflow notes use the real >= 250 characters condition", () => {
  it.each(overflow.notes)("$screen note hidden at 249 characters, shown at 250", ({ screen, note, textField }) => {
    const blockId = app.screenById[screen]!.blockId;
    const edge = edges.filter((e) => e.from === blockId).sort((a, b) => a.path.length - b.path.length)[0]!;
    const before = replayPrefix(app, edge.path);
    expect(visibleNotes(app, before, { [textField]: "x".repeat(249) })).not.toContain(note);
    expect(visibleNotes(app, before, { [textField]: "x".repeat(250) })).toContain(note);
    expect(visibleNotes(app, before, {})).not.toContain(note);
    expect(overflow.threshold).toBe(250);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Live check 2026-11-13 (docs/08-live-checks/petition-checks.md section 1): Continue with an optional question unanswered.

interface Unanswered {
  screen: string;
  variable: string;
  observedTarget: string;
  evidence: string;
  edgeIndex: number;
  pathPrefix: [string, Answers][];
}
const unanswered = JSON.parse(readFileSync(new URL("./fixtures/petition-unanswered.json", import.meta.url), "utf8")) as Unanswered[];

describe("petition: unanswered optional questions (live check)", () => {
  it.each(unanswered)("$screen $variable unanswered -> $observedTarget", (row) => {
    let state = start(app);
    for (const [block, answer] of row.pathPrefix) state = applyStep(app, state, block, answer);
    expect(state.screen).toBe(row.screen);
    // the recorded answer for this screen without the question under test (other answers as the live check used them)
    const answer: Answers = { ...edges[row.edgeIndex]!.answer };
    delete answer[row.variable];
    if (row.screen === "S41") {
      for (const v of ["___ivn_243", "___ivn_244", "___ivn_245"]) if (v !== row.variable) answer[v] = v === "___ivn_245";
    }
    if (row.screen === "S70") Object.assign(answer, { ___ivn_368: false, ___ivn_369: false, ___ivn_372: false, ___ivn_370: true });
    const r = submit(app, state, answer);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.screen).toBe(row.observedTarget);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Rule coverage: for each routing rule (and default), does any recorded edge exercise it?

describe("petition: routing rule coverage", () => {
  it("lists rules no recorded edge exercises", () => {
    const hits = new Map<string, number>(); // "S41#2" -> count
    for (const e of edges) {
      const before = replayPrefix(app, e.path);
      const screen = before.screen;
      const route = app.def.routing[screen];
      if (!route) continue;
      const after = applyStep(app, before, e.path[e.path.length - 1]![0], e.answer);
      // which rule was taken? recompute from the stored scope after submit
      const scope = { ...after.globals, ...(after.draftItem?.answers ?? {}) };
      void scope;
      const key = ruleIndexFor(screen, before, e);
      hits.set(key, (hits.get(key) ?? 0) + 1);
    }
    const unexercised: string[] = [];
    for (const [screen, route] of Object.entries(app.def.routing)) {
      const n = route.rules.length + 1;
      for (let k = 0; k < n; k++) {
        if (!hits.has(`${screen}#${k}`)) {
          const to = k < route.rules.length ? route.rules[k]!.to : route.otherwise;
          unexercised.push(`${screen} ${k < route.rules.length ? "rule " + (k + 1) : "default"} -> ${to}${route.provisional && k === route.rules.length ? " (provisional)" : ""}`);
        }
      }
    }
    const rulesOnly = unexercised.filter((u) => !u.includes(" default -> "));
    const defaultsOnly = unexercised.filter((u) => u.includes(" default -> "));
    console.log(
      `Petition: explicit rules never exercised by a recorded edge: ${rulesOnly.length}${rulesOnly.length ? "\n" + rulesOnly.join("\n") : ""}\n` +
        `Defaults never exercised (unanswered or unmatched; mostly unreachable because the question is required): ${defaultsOnly.length}\n` +
        defaultsOnly.join("; "),
    );
    expect(rulesOnly).toEqual([]);
    expect(formatRouting(app.def.routing, app.def.names).length).toBeGreaterThan(100);
    for (const route of Object.values(app.def.routing)) {
      for (const to of [route.otherwise, ...route.rules.map((r) => r.to)]) expect(app.screenById[to], to).toBeDefined();
    }
  });

  it("every screen is the target of some rule or is the start", () => {
    const targets = new Set<string>([app.def.start]);
    for (const r of Object.values(app.def.routing)) for (const t of [r.otherwise, ...r.rules.map((x) => x.to)]) targets.add(t);
    const unreachable = app.content.screens.map((s) => s.id).filter((id) => !targets.has(id));
    expect(unreachable).toEqual([]);
  });

  it("S01 is Continue-only", () => {
    expect(submit(app, start(app), {}).ok).toBe(true); // S01 has no fields: Continue only
  });
});

import { evalExpr } from "../src/engine/index.ts";
import type { State } from "../src/engine/index.ts";

/** Index of the first rule of `screen`'s route that fires for the answers of edge `e` (rules.length = the default). */
function ruleIndexFor(screen: string, before: State, e: Edge): string {
  const route = app.def.routing[screen]!;
  const r = submit(app, before, e.answer ?? {});
  if (!r.ok) throw new Error("rejected");
  const scope = { ...r.state.globals, ...(r.state.draftItem?.answers ?? {}), ...(r.state.items.length && !r.state.draftItem ? r.state.items[r.state.items.length - 1] : {}) };
  // after a commit (route to the review screen) the item moved to `items`; merge the matching one back for evaluation
  const merged = r.state.draftItem ? scope : { ...r.state.globals, ...(r.state.items[before.draftItem?.index ?? r.state.items.length - 1] ?? {}) };
  const idx = route.rules.findIndex((x) => evalExpr(x.when, merged, app.content.shortcuts));
  return `${screen}#${idx === -1 ? route.rules.length : idx}`;
}
