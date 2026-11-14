// The interview: one screen at a time, driven only by the engine (src/engine) and the generated content.
// Answers live in component state (memory) only: no storage, no cookies, no URL, no network.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  attachments, back, backWouldUndoLoop, canBack, currentScreen, initialDraft, isEnded, loopAdd, loopContinue, loopDelete, loopEdit,
  start, submit, visibleFields,
} from "../engine/index.ts";
import type { Answers, AnswerValue, App, Field, State } from "../engine/index.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { Documents } from "./Documents.tsx";
import { labelOf, type DocumentBuilder } from "./documents.ts";
import { ScreenView } from "./ScreenView.tsx";
import type { PreparedApp } from "./types.ts";

export interface InterviewViewProps {
  app: App;
  prepared: PreparedApp;
  /** Builds a document in the browser. Omit it and the offered documents show as non-interactive items (filename only). */
  buildDocument?: DocumentBuilder;
  /** Start from this session state instead of the first screen (used by tests that replay a recorded path). */
  initial?: State;
}

const reducedMotion = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Interview({ app, prepared, buildDocument, initial }: InterviewViewProps) {
  const strings = app.content.strings;
  const [state, setState] = useState<State>(() => initial ?? start(app));
  const [draft, setDraft] = useState<Answers>(() => initialDraft(app, initial ?? start(app)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [confirmBack, setConfirmBack] = useState(false);
  const [touched, setTouched] = useState(false);
  const [moveSeq, setMoveSeq] = useState(0); // bumps on every screen change (focus + scroll)
  const [errorSeq, setErrorSeq] = useState(0); // bumps on every failed Continue (focus the first error)
  const root = useRef<HTMLDivElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);

  const screen = currentScreen(app, state);
  const visible = useMemo(() => new Set(visibleFields(app, state, draft).map((f) => f.var)), [app, state, draft]);

  function go(next: State): void {
    setState(next);
    setDraft(initialDraft(app, next));
    setErrors({});
    setSummary(null);
    setMoveSeq((n) => n + 1);
  }

  // Focus the screen heading (or the screen itself) and scroll to the top after every screen change.
  useEffect(() => {
    if (moveSeq === 0) return;
    const el = root.current?.querySelector<HTMLElement>(".screen h1") ?? root.current?.querySelector<HTMLElement>(".screen");
    if (el) {
      el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    }
    root.current?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [moveSeq]);

  useEffect(() => {
    if (errorSeq === 0) return;
    root.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errorSeq]);

  // Leave-page warning (the browser's own dialog) while answers exist and the session has not ended.
  const hasAnswers = !isEnded(state) && (state.history.length > 0 || touched);
  useEffect(() => {
    if (!hasAnswers) return;
    const handler = (e: BeforeUnloadEvent): void => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasAnswers]);

  function onChange(field: Field, value: AnswerValue | undefined): void {
    setTouched(true);
    setDraft((d) => {
      const next = { ...d };
      if (value === undefined) delete next[field.var];
      else next[field.var] = value;
      return next;
    });
    setErrors((e) => {
      if (!(field.var in e)) return e;
      const { [field.var]: _gone, ...rest } = e;
      return rest;
    });
  }

  function onContinue(): void {
    // An acknowledgement has no input: pressing Continue is the acknowledgement.
    const d: Answers = { ...draft };
    for (const f of visibleFields(app, state, draft)) if (f.datatype === "acknowledgement") d[f.var] = true;
    const result = submit(app, state, d);
    if (result.ok) return go(result.state);
    setErrors(result.errors);
    setSummary(result.summary);
    setErrorSeq((n) => n + 1);
  }

  function onBack(): void {
    if (backWouldUndoLoop(app, state)) setConfirmBack(true);
    else go(back(app, state));
  }

  const itemCount = state.items.length;
  const offered = attachments(app, state);
  const documents =
    offered.length > 0 ? (
      <Documents items={offered.map((o) => ({ offered: o, label: labelOf(app, state, o) }))} build={buildDocument} app={app} state={state} />
    ) : undefined;

  return (
    <div class="app" ref={root}>
      {canBack(app, state) && (
        <div class="app-top">
          <button type="button" class="btn-back" ref={backBtn} onClick={onBack}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M12 3 5 10l7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>{strings["back"]}</span>
          </button>
        </div>
      )}
      <ScreenView
        key={`${screen.id}-${state.draftItem?.index ?? "x"}-${moveSeq}`}
        app={app}
        screen={screen}
        prepared={prepared.screens[screen.id]!}
        visible={visible}
        draft={draft}
        errors={errors}
        summary={summary}
        itemCount={itemCount}
        documents={documents}
        onChange={onChange}
        onContinue={() => (screen.type === "loop_review" ? go(loopContinue(app, state)) : onContinue())}
        onAdd={() => go(loopAdd(app, state))}
        onEdit={(i) => go(loopEdit(app, state, i))}
        onDelete={(i) => {
          setState(loopDelete(app, state, i));
          setTouched(true);
          queueMicrotask(() => root.current?.querySelector<HTMLElement>('[data-action="add"]')?.focus());
        }}
      />
      {confirmBack && (
        <ConfirmDialog
          message={strings["loops.back-warning"] ?? ""}
          confirmLabel={strings["confirm"] ?? ""}
          cancelLabel={strings["cancel"] ?? ""}
          onConfirm={() => {
            setConfirmBack(false);
            go(back(app, state));
          }}
          onCancel={() => {
            setConfirmBack(false);
            queueMicrotask(() => backBtn.current?.focus());
          }}
        />
      )}
    </div>
  );
}
