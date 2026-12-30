// Replays recorded paths (docs/*/raw/edges.json) through the engine.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";
import { back, loopContinue, makeApp, start, submit } from "../../src/engine/index.ts";
import type { AppContent, AppDefinition, Answers, App, State } from "../../src/engine/index.ts";
import { eligibilityDef } from "../../src/engine/apps/eligibility.ts";
import { petitionDef } from "../../src/engine/apps/petition.ts";
import { INSTALLMENT_BLOCK } from "../../scripts/lib/added-screens.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export interface EdgeAttachment {
  globalTemplateId: string;
  writable: boolean;
  attachmentFilename: string;
  templateName: string;
}

export interface Edge {
  from: string;
  to: string | null;
  answer: Answers | null;
  visible_notes?: string[];
  docs?: Record<string, unknown>;
  to_attachments?: EdgeAttachment[];
  variant?: string;
  path: [string, Answers | null][];
}

export function loadApp(key: "eligibility" | "petition", def: AppDefinition): App {
  const content = JSON.parse(readFileSync(resolve(root, `content/apps/${key}.json`), "utf8")) as AppContent;
  return makeApp(content, def);
}

export function loadEligibilityApp(): App {
  return loadApp("eligibility", eligibilityDef);
}

export function loadPetitionApp(): App {
  return loadApp("petition", petitionDef);
}

export function loadEdges(folder: string): Edge[] {
  return JSON.parse(readFileSync(resolve(root, `docs/${folder}/raw/edges.json`), "utf8")) as Edge[];
}

/**
 * Apply one recorded step: Continue on the loop review screen when the answer is null, else submit the answers.
 *
 * The recorded paths come from the old app, which has no installment-plan screen (S79, block x-installment). When a step
 * lands there it is answered with nothing, so the next recorded step finds the screen it expects; `stopAtAdded` turns that
 * off. A step for x-installment itself goes Back to S79 (if it was passed automatically) and submits that step's answers.
 */
export function applyStep(app: App, state: State, blockId: string, answer: Answers | null, opts: { stopAtAdded?: boolean } = {}): State {
  if (blockId === INSTALLMENT_BLOCK && app.screenById[state.screen]?.blockId !== INSTALLMENT_BLOCK) state = back(app, state);
  expect(app.screenById[state.screen]?.blockId, `engine screen ${state.screen} vs recorded block ${blockId}`).toBe(blockId);
  if (answer === null) return loopContinue(app, state);
  const result = submit(app, state, answer);
  if (!result.ok) throw new Error(`submit rejected on ${state.screen}: ${JSON.stringify(result.errors)}`);
  const next = result.state;
  if (!opts.stopAtAdded && app.screenById[next.screen]?.blockId === INSTALLMENT_BLOCK) return passAddedScreen(app, next);
  return next;
}

/** Continue from the added screen with nothing answered. */
export function passAddedScreen(app: App, state: State): State {
  const result = submit(app, state, {});
  if (!result.ok) throw new Error(`submit rejected on ${state.screen}: ${JSON.stringify(result.errors)}`);
  return result.state;
}

/** Fresh session, then every step of `path` except the last. Returns the state sitting on the last step's screen. */
export function replayPrefix(app: App, path: Edge["path"]): State {
  let state = start(app);
  for (const [blockId, answer] of path.slice(0, -1)) state = applyStep(app, state, blockId, answer);
  return state;
}

export { back };
