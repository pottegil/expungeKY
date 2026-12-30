// Recorded answer paths of the petition app (synthetic test data with [Vnn] placeholders), replayed through the engine.
// Used by tests/official-mapping.test.ts and scripts/render-petition-review.ts. Node only (reads docs/).
import { readFileSync, readdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { attachments, loopAdd, loopContinue, makeApp, start, submit } from "../../src/engine/index.ts";
import type { Answers, App, AppContent, State } from "../../src/engine/index.ts";
import { petitionDef } from "../../src/engine/apps/petition.ts";
import { INSTALLMENT_BLOCK } from "./added-screens.ts";
import { templateKeyFor } from "../../src/pdf/petition/templates.ts";

const root = resolve(import.meta.dirname, "../..");

export type Path = [string, Answers | null][];
export interface PathSample {
  /** File-name-safe sample name: the manifest PDF, variant or live capture it comes from. */
  name: string;
  path: Path;
}

export function loadPetitionApp(): App {
  const content = JSON.parse(readFileSync(join(root, "content/apps/petition.json"), "utf8")) as AppContent;
  return makeApp(content, petitionDef);
}

/** Every distinct recorded path: the manifest's, the variants', the live captures' (docs/04-petition-app, docs/08-live-checks). */
export function loadPathSamples(): PathSample[] {
  const samplesDir = join(root, "docs/04-petition-app/generated-samples");
  const liveDir = join(root, "docs/08-live-checks/pdf");
  const out: PathSample[] = [];
  const seen = new Set<string>();
  const add = (name: string, path: Path) => {
    const k = JSON.stringify(path);
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ name: name.replace(/[^A-Za-z0-9_.-]+/g, "_"), path });
  };
  const manifest = JSON.parse(readFileSync(join(samplesDir, "manifest.json"), "utf8")) as Record<string, { pdf: string; path: Path }>;
  for (const m of Object.values(manifest)) add(basename(m.pdf, ".pdf"), m.path);
  for (const dir of [samplesDir, liveDir]) {
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".path.json")).sort()) {
      add(f.replace(/\.path\.json$/, ""), (JSON.parse(readFileSync(join(dir, f), "utf8")) as { path: Path }).path);
    }
  }
  return out;
}

/** The realistic synthetic answer sets (tests/fixtures/petition-official/realistic-*.json): recorded paths with real-looking, fictitious values. */
export function loadRealisticSamples(): PathSample[] {
  const dir = join(root, "tests/fixtures/petition-official");
  return readdirSync(dir)
    .filter((f) => /^realistic-.*\.json$/.test(f))
    .sort()
    .map((f) => ({ name: f.replace(/\.json$/, ""), path: (JSON.parse(readFileSync(join(dir, f), "utf8")) as { path: Path }).path }));
}

/**
 * Replay a recorded path. Live paths mark loop actions "REPEAT_LOOP ..." (Add) and "TERMINATE_LOOP ..." (Continue).
 * The recorded paths have no step for the installment-plan screen the rebuild added (block x-installment), so it is passed
 * with an empty answer, also when the path ends just before it; a path that has a step for it submits that step's answers.
 */
export function replayPath(app: App, path: Path): State {
  let state = start(app);
  const send = (answer: Answers) => {
    const r = submit(app, state, answer);
    if (!r.ok) throw new Error(`replay: submit rejected on ${state.screen}`);
    state = r.state;
  };
  const passAdded = (nextBlock: string | undefined) => {
    if (app.screenById[state.screen]?.blockId === INSTALLMENT_BLOCK && nextBlock !== INSTALLMENT_BLOCK) send({});
  };
  for (const [recorded, answer] of path) {
    const block = recorded.split(" ")[0]!;
    passAdded(block);
    if (block.startsWith("REPEAT_LOOP")) state = loopAdd(app, state);
    else if (block.startsWith("TERMINATE_LOOP")) state = loopContinue(app, state);
    else {
      const screen = app.screenById[state.screen];
      if (screen?.blockId !== block) throw new Error(`replay: engine is on ${state.screen}, recorded block ${block}`);
      if (answer === null) state = loopContinue(app, state);
      else send(answer);
    }
  }
  passAdded(undefined);
  return state;
}

/** Template keys of the documents the end state offers (petition, addenda, fee waiver, ...), without duplicates. */
export function offeredTemplateKeys(app: App, state: State): string[] {
  return [...new Set(attachments(app, state).map((a) => templateKeyFor(a.globalTemplateId)))];
}
