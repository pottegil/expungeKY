// The Node side of the end-to-end check: the same session replayed through the engine, and the same document built with the
// very same browser builders (src/apps/*-documents.ts), their `fetch` answered from the files in templates/.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { attachments, back, initialDraft, loopAdd, loopContinue, loopEdit, makeApp, start, submit, visibleFields } from "../../../src/engine/index.ts";
import type { Answers, App, AppContent, OfferedAttachment, State } from "../../../src/engine/index.ts";
import { eligibilityDef } from "../../../src/engine/apps/eligibility.ts";
import { petitionDef } from "../../../src/engine/apps/petition.ts";
import { labelOf, type BuiltDocument, type DocumentBuilder } from "../../../src/apps/documents.ts";
import { petitionDocumentBuilder } from "../../../src/apps/petition-documents.ts";
import { eligibilityDocumentBuilder } from "../../../src/apps/eligibility-documents.ts";
import { INSTALLMENT_BLOCK } from "../added-screens.ts";
import { replayPath, type Path } from "../petition-samples.ts";

export const root = resolve(import.meta.dirname, "../../..");

export type AppKey = "petition" | "eligibility";
/** A recorded-path step, or one of the loop / navigation actions "REPEAT_LOOP", "TERMINATE_LOOP", "EDIT_LOOP <n>", "BACK". */
export type Step = [string, Answers | null];

export function loadApp(key: AppKey): App {
  const content = JSON.parse(readFileSync(join(root, `content/apps/${key}.json`), "utf8")) as AppContent;
  return makeApp(content, key === "petition" ? petitionDef : eligibilityDef);
}

const isExtended = (s: Step) => s[0] === "BACK" || s[0].startsWith("EDIT_LOOP");

function send(app: App, state: State, answers: Answers): State {
  // The interview submits its draft: the answers already stored for the screen, the changes, and every acknowledgement.
  const draft: Answers = { ...initialDraft(app, state), ...answers };
  for (const f of visibleFields(app, state, draft)) if (f.datatype === "acknowledgement") draft[f.var] = true;
  const r = submit(app, state, draft);
  if (!r.ok) throw new Error(`node replay: submit rejected on ${state.screen}`);
  return r.state;
}

/** One step, with the same handling of the added installment screen as scripts/lib/petition-samples.ts replayPath. */
function apply(app: App, state: State, [block, answers]: Step): State {
  if (block === "BACK") return back(app, state);
  if (app.screenById[state.screen]?.blockId === INSTALLMENT_BLOCK && block !== INSTALLMENT_BLOCK) state = send(app, state, {});
  if (block.startsWith("REPEAT_LOOP")) return loopAdd(app, state);
  if (block.startsWith("TERMINATE_LOOP")) return loopContinue(app, state);
  if (block.startsWith("EDIT_LOOP")) return loopEdit(app, state, Number(block.split(" ")[1]));
  const screen = app.screenById[state.screen];
  if (screen?.blockId !== block) throw new Error(`node replay: engine is on ${state.screen}, scenario block ${block}`);
  return answers === null ? loopContinue(app, state) : send(app, state, answers);
}

/** The engine state after the first `count` steps. Plain paths go through replayPath itself. */
export function nodeState(app: App, steps: Step[], count: number): State {
  const done = steps.slice(0, count);
  if (app.def.key === "petition" && !done.some(isExtended)) return replayPath(app, done as Path);
  let state = start(app);
  for (const s of done) state = apply(app, state, s);
  return state;
}

// ---- building documents ---------------------------------------------------------------------------------------------

const FAKE = "http://e2e.invalid";
let patched = false;

/** Serve the builders' same-origin GETs from templates/ (dist/app-files/ is a plain copy of it). */
function patchFetch(): void {
  if (patched) return;
  patched = true;
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith(FAKE)) return real(input, init);
    const path = new URL(url).pathname.replace(/^\/app-files\//, "");
    try {
      return new Response(new Uint8Array(readFileSync(join(root, "templates", path))));
    } catch {
      return new Response("not found", { status: 404 });
    }
  }) as typeof fetch;
}

const builders = new Map<AppKey, DocumentBuilder>();

export async function buildInNode(app: App, state: State, offered: OfferedAttachment): Promise<BuiltDocument> {
  patchFetch();
  const key = app.def.key as AppKey;
  let b = builders.get(key);
  if (!b) {
    const base = `${FAKE}/app-files/${key}/`;
    builders.set(key, (b = key === "petition" ? petitionDocumentBuilder(base) : eligibilityDocumentBuilder(base)));
  }
  return b({ app, state, offered, label: labelOf(app, state, offered) });
}

export const offeredAt = (app: App, state: State): OfferedAttachment[] => attachments(app, state);
