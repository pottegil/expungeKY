// Build instructions 6.2: replay every recorded eligibility edge through the engine, then report what the capture never covered.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  attachments,
  currentScreen,
  formatRouting,
  isEnded,
  loopContinue,
  scopeOf,
  start,
  submit,
  validate,
  visibleFields,
  visibleNotes,
} from "../src/engine/index.ts";
import type { Answers, App, State } from "../src/engine/index.ts";
import { applyStep, loadEdges, loadEligibilityApp, replayPrefix } from "./helpers/replay.ts";
import type { Edge } from "./helpers/replay.ts";

const app = loadEligibilityApp();
const edges = loadEdges("03-eligibility-app");

function label(edge: Edge, i: number): string {
  const from = app.screenByBlock[edge.from]?.id ?? edge.from;
  const to = edge.to === null ? "rejected" : (app.screenByBlock[edge.to]?.id ?? edge.to);
  return `#${i} ${from} ${JSON.stringify(edge.answer)} -> ${to}`;
}

describe("eligibility: every recorded edge replays", () => {
  it("has the 131 recorded edges", () => {
    expect(edges.length).toBe(131);
  });

  edges.forEach((edge, i) => {
    it(label(edge, i), () => {
      const last = edge.path[edge.path.length - 1]!;
      expect(last[0]).toBe(edge.from);
      expect(last[1]).toEqual(edge.answer);

      const before = replayPrefix(app, edge.path);
      expect(app.screenById[before.screen]?.blockId).toBe(edge.from);

      // notes visible on the `from` screen for the recorded answer
      if (edge.visible_notes) {
        expect(new Set(visibleNotes(app, before, edge.answer ?? {}))).toEqual(new Set(edge.visible_notes));
      }

      const after = applyStep(app, before, last[0], last[1]);
      const to = edge.to;
      expect(to, "recorded rejections are not part of the eligibility capture").not.toBeNull();
      expect(app.screenById[after.screen]?.blockId).toBe(to);

      // documents offered on the `to` screen
      const offered = attachments(app, after)
        .map((a) => ({ id: a.globalTemplateId, writable: a.writable, filename: a.filename }))
        .sort((a, b) => a.id.localeCompare(b.id));
      const recorded = (edge.to_attachments ?? [])
        .map((a) => ({ id: a.globalTemplateId, writable: a.writable, filename: a.attachmentFilename }))
        .sort((a, b) => a.id.localeCompare(b.id));
      expect(offered).toEqual(recorded);
      expect(offered.map((a) => a.id).sort()).toEqual(Object.keys(edge.docs ?? {}).sort());
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Live check 2026-11-13: Continue on an unanswered optional question always goes to the review screen.

interface Unanswered {
  screen: string;
  variable: string;
  to: string;
  source: string;
  evidence: string;
}
const unanswered = JSON.parse(readFileSync(new URL("./fixtures/eligibility-unanswered.json", import.meta.url), "utf8")) as Unanswered[];

/** State sitting on `screenId`, reached by the shortest recorded path prefix that ends there. */
function stateOn(screenId: string): State {
  const blockId = app.screenById[screenId]!.blockId;
  const edge = edges.filter((e) => e.from === blockId).sort((a, b) => a.path.length - b.path.length)[0]!;
  return replayPrefix(app, edge.path);
}

describe("eligibility: unanswered optional questions (live check)", () => {
  it.each(unanswered)("$screen unanswered -> $to ($source)", ({ screen, variable, to }) => {
    const before = stateOn(screen);
    expect(before.screen).toBe(screen);
    expect(visibleFields(app, before, {}).some((f) => f.var === variable && !f.required)).toBe(true);
    const r = submit(app, before, {});
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.screen).toBe(to);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Coverage report: which transitions of the engine did no recorded edge exercise?

type Combo = Answers;

/** Options for each visible, answerable field: radio/yes-no/checkbox values; text empty and "x"; optional ones also unanswered. */
function optionsFor(f: ReturnType<typeof visibleFields>[number]): unknown[] {
  switch (f.datatype) {
    case "yesnoradio":
      return f.required ? [true, false] : [true, false, undefined];
    case "radio":
      return f.required ? f.choices.map((c) => c.value) : [...f.choices.map((c) => c.value), undefined];
    case "acknowledgement":
      return [true];
    case "checkboxes": {
      // every combination of ticked boxes
      const combos: Record<string, boolean>[] = [{}];
      for (const c of f.choices) {
        for (const prev of combos.splice(0)) combos.push({ ...prev, [c.value]: false }, { ...prev, [c.value]: true });
      }
      return combos;
    }
    default:
      return f.required ? ["x"] : ["", "x"];
  }
}

/** All answer combinations for the fields visible on the current screen (visibility can change as answers are chosen). */
function combosFor(state: State): Combo[] {
  const results: Combo[] = [];
  const walk = (draft: Combo, done: Set<string>): void => {
    const next = visibleFields(app, state, draft).find((f) => f.datatype !== "note" && !done.has(f.var));
    if (!next) {
      results.push(draft);
      return;
    }
    for (const opt of optionsFor(next)) {
      const d = { ...draft };
      if (opt !== undefined) d[next.var] = opt as Combo[string];
      walk(d, new Set([...done, next.var]));
    }
  };
  walk({}, new Set());
  return results;
}

/** Canonical description of the answers a visible field would keep: every visible field in order, text reduced to filled/empty. */
function comboKey(state: State, answers: Combo): string {
  return visibleFields(app, state, answers)
    .filter((f) => f.datatype !== "note")
    .map((f) => {
      const v = answers[f.var];
      const shown = v === undefined || v === "" ? "empty" : f.datatype === "text" || f.datatype === "area" ? "filled" : JSON.stringify(v);
      return `${f.var}=${shown}`;
    })
    .join(",");
}

describe("eligibility: coverage of the engine's transitions", () => {
  it("walks one loop item exhaustively, terminates, reaches every screen, and lists uncovered transitions", () => {
    // Which (from, answers, to) did the capture record? Answers are reduced to those a visible field would keep.
    const recorded = new Set<string>();
    for (const e of edges) {
      const before = replayPrefix(app, e.path);
      const fromId = app.screenByBlock[e.from]!.id;
      recorded.add(`${fromId}|${comboKey(before, e.answer ?? {})}|${app.screenByBlock[e.to!]?.id ?? e.to}`);
    }

    for (const u of unanswered) {
      const before = stateOn(u.screen);
      recorded.add(`${u.screen}|${comboKey(before, {})}|${u.to}`); // source: live check 2026-11-13
    }

    const seenStates = new Set<string>();
    const reached = new Set<string>();
    const transitions = new Map<string, { screen: string; combo: string; to: string }>();
    let steps = 0;

    const explore = (state: State): void => {
      const screen = currentScreen(app, state);
      reached.add(screen.id);
      const key = screen.id + "|" + JSON.stringify(scopeOf(state));
      if (seenStates.has(key)) return;
      seenStates.add(key);
      if (++steps > 20000) throw new Error("walk did not terminate");
      if (isEnded(state)) return;
      if (screen.type === "loop_review") {
        explore(loopContinue(app, state)); // Add/Edit only repeat the same item walk
        return;
      }
      for (const combo of combosFor(state)) {
        const r = submit(app, state, combo);
        if (!r.ok) continue; // a required field left out by this combination; not a transition
        const ck = comboKey(state, combo);
        transitions.set(`${screen.id}|${ck}|${r.state.screen}`, { screen: screen.id, combo: ck, to: r.state.screen });
        explore(r.state);
      }
    };
    explore(start(app));

    const uncovered = [...transitions.entries()].filter(([k]) => !recorded.has(k)).map(([, v]) => v);
    const grouped: Record<string, string[]> = {};
    for (const u of uncovered) (grouped[u.screen] ??= []).push(`${u.combo || "(no fields)"} -> ${u.to}`);
    const names = app.def.names;
    const pretty = (s: string): string => s.replace(/___ivn_[0-9a-f]+/g, (id) => names[id] ?? id);
    console.log(`Uncovered eligibility transitions: ${uncovered.length} of ${transitions.size} reachable`);
    console.table(Object.entries(grouped).map(([screen, list]) => ({ screen, count: list.length, transitions: list.map(pretty).join(" | ") })));

    expect(steps).toBeLessThan(20000);
    const missing = app.content.screens.map((s) => s.id).filter((id) => !reached.has(id));
    expect(missing, "screens never reached").toEqual([]);
  });

  it("prints the routing table for owner review (non-empty, every rule target is a real screen)", () => {
    const text = formatRouting(app.def.routing, app.def.names);
    expect(text.length).toBeGreaterThan(100);
    for (const route of Object.values(app.def.routing)) {
      for (const to of [route.otherwise, ...route.rules.map((r) => r.to)]) expect(app.screenById[to], to).toBeDefined();
    }
  });

  it("covers a fresh session start", () => {
    const s = start(app);
    expect(validate(app, s, {}).summary).not.toBeNull(); // S01 acknowledgement required
  });
});
