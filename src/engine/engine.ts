// The interview engine: pure functions over a plain, serialisable State. No DOM, no I/O, no clock.
//
// Scope rule: conditions and routing see `globals` merged with the in-progress loop item's answers (item wins).
// A screen "inside the loop" stores its answers in the in-progress item; screens outside the loop store globally.

import type { EvalOptions } from "./conditions.ts";
import { evalCondition, evalText, isFieldShown, isUnset } from "./conditions.ts";
import { nextScreenFor } from "./routing.ts";
import type { Answers, AnswerValue, App, Field, FieldErrors, OfferedAttachment, Screen, State, SubmitResult } from "./types.ts";

// ---- helpers ------------------------------------------------------------------

function screenOf(app: App, state: State): Screen {
  const s = app.screenById[state.screen];
  if (!s) throw new Error(`Unknown screen ${state.screen}`);
  return s;
}

function evalOpts(app: App): EvalOptions {
  return { nullDisposition: app.content.app.nullDisposition ?? "strong" };
}

/** True when `screenId` belongs to the loop (including its review screen). */
export function isInLoop(app: App, screenId: string): boolean {
  const loop = app.def.loop;
  return !!loop && !loop.outside.includes(screenId);
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Globals merged with the in-progress item's answers. */
export function scopeOf(state: State): Answers {
  return state.draftItem ? { ...state.globals, ...state.draftItem.answers } : state.globals;
}

/** Scope with the current screen's own stored answers removed (so stale values cannot influence its fields). */
function scopeWithoutScreen(app: App, state: State): Answers {
  const base = { ...scopeOf(state) };
  for (const f of screenOf(app, state).fields) delete base[f.var];
  return base;
}

function isEmptyAnswer(v: unknown): boolean {
  return isUnset(v) || v === "";
}

/**
 * Keep only the draft answers of fields that are visible, evaluated in field order against the other screens' answers plus
 * the already-accepted answers of this screen (so a field that depends on a hidden field is hidden too). Notes hold no answer.
 */
function acceptedAnswers(app: App, state: State, draft: Answers): Answers {
  const base = scopeWithoutScreen(app, state);
  const kept: Answers = {};
  for (const f of screenOf(app, state).fields) {
    if (f.datatype === "note") continue;
    if (!isFieldShown(f, { ...base, ...kept }, app.content.shortcuts, evalOpts(app))) continue;
    const v = draft[f.var];
    if (!isEmptyAnswer(v)) kept[f.var] = v as AnswerValue;
  }
  return kept;
}

// ---- reading the current screen -------------------------------------------------

export function start(app: App): State {
  return { screen: app.def.start, globals: {}, items: [], draftItem: null, history: [], ended: false };
}

export function currentScreen(app: App, state: State): Screen {
  return screenOf(app, state);
}

export function isEnded(state: State): boolean {
  return state.ended;
}

/** Fields (notes included) visible on the current screen for the saved answers plus the unsaved `draft`. */
export function visibleFields(app: App, state: State, draft: Answers = {}): Field[] {
  const base = scopeWithoutScreen(app, state);
  const kept: Answers = {};
  const out: Field[] = [];
  for (const f of screenOf(app, state).fields) {
    if (!isFieldShown(f, { ...base, ...kept }, app.content.shortcuts, evalOpts(app))) continue;
    out.push(f);
    const v = draft[f.var];
    if (f.datatype !== "note" && !isEmptyAnswer(v)) kept[f.var] = v as AnswerValue;
  }
  return out;
}

/** Variables of the visible `note` fields on the current screen. */
export function visibleNotes(app: App, state: State, draft: Answers = {}): string[] {
  return visibleFields(app, state, draft)
    .filter((f) => f.datatype === "note")
    .map((f) => f.var);
}

/** The draft a UI should start from: stored answers (Edit, Back) else the field default; checkbox groups start all unticked. */
export function initialDraft(app: App, state: State): Answers {
  const scope = scopeOf(state);
  const draft: Answers = {};
  for (const f of screenOf(app, state).fields) {
    if (f.datatype === "note") continue;
    const stored = scope[f.var];
    if (!isUnset(stored)) draft[f.var] = clone(stored);
    else if (f.datatype === "checkboxes") draft[f.var] = Object.fromEntries(f.choices.map((c) => [c.value, false]));
    else if (!isUnset(f.default)) draft[f.var] = f.default as AnswerValue;
  }
  return draft;
}

// ---- validation ---------------------------------------------------------------

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/%\{(\w+)\}/g, (_m, k: string) => String(values[k] ?? ""));
}

/**
 * Per-field errors for the visible fields. Required: yes/no needs an answer (No counts), acknowledgement must be ticked,
 * a checkbox group needs to exist (all boxes unticked is an answer), text/radio must be non-blank. Length limits apply to
 * non-empty text (max -> string-too-large, min > 0 -> string-too-small).
 */
export function validate(app: App, state: State, draft: Answers = {}): FieldErrors {
  const strings = app.content.strings;
  const accepted = acceptedAnswers(app, state, draft);
  const errors: Record<string, string> = {};
  for (const f of visibleFields(app, state, draft)) {
    if (f.datatype === "note") continue;
    const v = accepted[f.var];
    if (f.required) {
      const missing =
        isUnset(v) ||
        (f.datatype === "acknowledgement" && v !== true) ||
        ((f.datatype === "text" || f.datatype === "area" || f.datatype === "radio") && String(v).trim() === "");
      if (missing) {
        errors[f.var] = strings["validations.required"] ?? "Required";
        continue;
      }
    }
    if ((f.datatype === "text" || f.datatype === "area") && typeof v === "string" && v !== "") {
      if (f.max != null && v.length > f.max) errors[f.var] = fill(strings["validations.string-too-large"] ?? "", { max: f.max });
      else if (f.min != null && f.min > 0 && v.length < f.min) errors[f.var] = fill(strings["validations.string-too-small"] ?? "", { min: f.min });
    }
  }
  const has = Object.keys(errors).length > 0;
  return { errors, summary: has ? (strings["validations.required-warning"] ?? "") : null };
}

// ---- moving between screens -----------------------------------------------------

/** Enter `to`: create/commit the loop item, flag the end of the session. `history` already contains the screen being left. */
function enter(app: App, state: State, to: string): State {
  const loop = app.def.loop;
  let next: State = { ...state, screen: to };
  if (loop && to === loop.first && !next.draftItem) {
    next = { ...next, draftItem: { index: next.items.length, answers: {}, isNew: true } };
  }
  if (loop && to === loop.review && next.draftItem) next = commitItem(app, next);
  if (to === app.def.end) next = { ...next, ended: true };
  return next;
}

/** Store the in-progress item. Answers of screens not visited in this pass (stale from an earlier route) are dropped. */
function commitItem(app: App, state: State): State {
  const loop = app.def.loop;
  const draft = state.draftItem;
  if (!loop || !draft) return state;
  const lastReview = state.history.lastIndexOf(loop.review);
  const visited = new Set(state.history.slice(lastReview + 1));
  const answers = { ...draft.answers };
  for (const s of app.content.screens) {
    if (!isInLoop(app, s.id) || s.id === loop.review || visited.has(s.id)) continue;
    for (const f of s.fields) delete answers[f.var];
  }
  const items = state.items.slice();
  if (draft.index >= items.length) items.push(answers);
  else items[draft.index] = answers;
  return { ...state, items, draftItem: null };
}

/** Validate, store and route. Answers of hidden fields are dropped; unanswered visible fields clear any earlier answer. */
export function submit(app: App, state: State, draft: Answers = {}): SubmitResult {
  if (state.ended) throw new Error("The session has ended");
  const screen = screenOf(app, state);
  if (screen.type === "loop_review") return { ok: true, state: loopContinue(app, state) };

  const check = validate(app, state, draft);
  if (check.summary !== null) return { ok: false, errors: check.errors, summary: check.summary };

  const accepted = acceptedAnswers(app, state, draft);
  const stored = clone(state);
  const item = isInLoop(app, screen.id) ? stored.draftItem : null;
  const target = item ? item.answers : stored.globals;
  for (const f of screen.fields) delete target[f.var];
  Object.assign(target, clone(accepted));

  const route = app.def.routing[screen.id];
  if (!route) throw new Error(`No routing for ${screen.id}`);
  const to = nextScreenFor(route, scopeOf(stored), app.content.shortcuts);
  stored.history = [...stored.history, screen.id];
  return { ok: true, state: enter(app, stored, to) };
}

// ---- Back -----------------------------------------------------------------------

export function canBack(app: App, state: State): boolean {
  return !state.ended && screenOf(app, state).backButton && state.history.length > 0;
}

/**
 * True when Back from here would leave the loop during the first pass, so the UI should show `loops.back-warning`
 * first. `back()` then discards the loop items.
 */
export function backWouldUndoLoop(app: App, state: State): boolean {
  const loop = app.def.loop;
  if (!loop || !canBack(app, state) || state.screen !== loop.first) return false;
  const prev = state.history[state.history.length - 1]!;
  return prev !== loop.review && !isInLoop(app, prev);
}

/** Go back one screen, keeping answers. Refused (same state returned) when Back is not available. */
export function back(app: App, state: State): State {
  if (!canBack(app, state)) return state;
  const loop = app.def.loop;
  const prev = state.history[state.history.length - 1]!;
  const history = state.history.slice(0, -1);
  if (loop && state.screen === loop.first) {
    if (prev === loop.review) return { ...state, screen: prev, history, draftItem: null }; // Add/Edit abandoned
    if (!isInLoop(app, prev)) return { ...state, screen: prev, history, draftItem: null, items: [] }; // undo the loop
  }
  return { ...state, screen: prev, history };
}

// ---- loop actions (review screen) ----------------------------------------------------

function requireReview(app: App, state: State): void {
  const loop = app.def.loop;
  if (!loop || state.screen !== loop.review) throw new Error("Not on the loop review screen");
}

export function loopAdd(app: App, state: State): State {
  requireReview(app, state);
  const loop = app.def.loop!;
  return {
    ...state,
    screen: loop.first,
    history: [...state.history, state.screen],
    draftItem: { index: state.items.length, answers: {}, isNew: true },
  };
}

export function loopEdit(app: App, state: State, index: number): State {
  requireReview(app, state);
  const loop = app.def.loop!;
  const item = state.items[index];
  if (!item) throw new Error(`No loop item ${index}`);
  return {
    ...state,
    screen: loop.first,
    history: [...state.history, state.screen],
    draftItem: { index, answers: clone(item), isNew: false },
  };
}

export function loopDelete(app: App, state: State, index: number): State {
  requireReview(app, state);
  if (!state.items[index]) throw new Error(`No loop item ${index}`);
  return { ...state, items: state.items.filter((_, i) => i !== index) };
}

export function loopContinue(app: App, state: State): State {
  requireReview(app, state);
  const route = app.def.routing[state.screen];
  if (!route) throw new Error(`No routing for ${state.screen}`);
  const to = nextScreenFor(route, scopeOf(state), app.content.shortcuts);
  return enter(app, { ...state, history: [...state.history, state.screen] }, to);
}

// ---- documents ------------------------------------------------------------------------

/**
 * Attachments offered on the current screen: unconditional ones, plus conditional ones whose condition is truthy for
 * the answers in scope. Conditions use strict-unset semantics (see conditions.ts). `filename` is built from the parts
 * with the current answers (a missing variable contributes nothing).
 */
export function attachments(app: App, state: State): OfferedAttachment[] {
  const scope = scopeOf(state);
  const shortcuts = app.content.shortcuts;
  const out: OfferedAttachment[] = [];
  for (const a of screenOf(app, state).attachments) {
    if (a.attachConditionally && a.condition && !evalCondition(a.condition, scope, shortcuts, evalOpts(app))) continue;
    const filename = a.filenameParts
      .map((p) => (p.var !== undefined ? evalText(p.var, scope, shortcuts, evalOpts(app)) : (p.text ?? "")))
      .join("");
    out.push({ templateName: a.templateName, globalTemplateId: a.globalTemplateId, writable: a.writable, filename });
  }
  return out;
}
