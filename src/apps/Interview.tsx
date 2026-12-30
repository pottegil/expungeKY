// The interview: one screen at a time, driven only by the engine (src/engine) and the generated content.
// Answers live in component state (memory) only: no storage, no cookies, no URL. The only network use: the feedback screen's
// message (when the visitor opts in), and a Continue later link (only when the visitor asks for one; the session is encrypted
// in the browser first, see src/lib/client/resume.ts).
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  attachments, back, backWouldUndoLoop, canBack, currentScreen, initialDraft, isEnded, loopAdd, loopContinue, loopDelete, loopEdit,
  start, submit, visibleFields,
} from "../engine/index.ts";
import type { Answers, AnswerValue, App, Field, State } from "../engine/index.ts";
import { postFeedback } from "../lib/client/api.ts";
import { handleMailtoClick, leaveAllowed } from "../lib/client/mail.ts";
import { createResumeLink, type MakeLink } from "../lib/client/resume.ts";
import { FEEDBACK_ERROR, FEEDBACK_RETRY, HOME_BUTTON_ELIGIBILITY, HOME_BUTTON_PETITION } from "../ui-strings.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { ContinueLater } from "./ContinueLater.tsx";
import { newSlot, slotReset, slotToken, TurnstileBox } from "./TurnstileBox.tsx";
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
  const [later, setLater] = useState(false); // the Continue later dialog is open
  const [fbBusy, setFbBusy] = useState(false); // the feedback is being sent
  const [fbFailed, setFbFailed] = useState(false); // sending the feedback failed: offer Try again / Continue
  const root = useRef<HTMLDivElement>(null);
  const laterBtn = useRef<HTMLButtonElement>(null);
  const linkCache = useRef<{ state: State; link: Promise<MakeLink> } | null>(null);
  const tsSlot = useRef(newSlot()).current;
  const backBtn = useRef<HTMLButtonElement>(null);

  const screen = currentScreen(app, state);
  const visible = useMemo(() => new Set(visibleFields(app, state, draft).map((f) => f.var)), [app, state, draft]);

  function go(next: State): void {
    setState(next);
    setDraft(initialDraft(app, next));
    setErrors({});
    setSummary(null);
    setFbFailed(false);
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
      if (leaveAllowed()) return; // a mailto: link, which does not leave the page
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

  /** What to send from the feedback screen, or null when nothing is to be sent (not that screen, not opted in, or no message). */
  function feedbackToSend(d: Answers): { message: string; email: string } | null {
    const fb = app.def.feedback;
    if (!fb || screen.id !== fb.screen) return null;
    if (fb.optIn) {
      const v = d[fb.optIn.var];
      const on = fb.optIn.key ? typeof v === "object" && v !== null && v[fb.optIn.key] === true : v === true;
      if (!on) return null;
    }
    const m = d[fb.message];
    const message = typeof m === "string" ? m.trim() : "";
    if (message === "") return null;
    const e = d[fb.email];
    return { message, email: typeof e === "string" ? e.trim() : "" };
  }

  async function sendFeedback(f: { message: string; email: string }): Promise<boolean> {
    try {
      const turnstileToken = await slotToken(tsSlot);
      const r = await postFeedback({ app: app.def.key as "eligibility" | "petition", message: f.message, email: f.email, turnstileToken });
      slotReset(tsSlot);
      return r.ok;
    } catch {
      slotReset(tsSlot);
      return false;
    }
  }

  /** One link per unchanged session: asking twice (Send link and copy) writes to the server's store once. */
  function ensureLink(getToken: () => Promise<string>): Promise<MakeLink> {
    const c = linkCache.current;
    if (c && c.state === state) return c.link;
    const link: Promise<MakeLink> = createResumeLink(app, state, getToken).then((r) => {
      if (!r.ok && linkCache.current?.link === link) linkCache.current = null;
      return r;
    });
    linkCache.current = { state, link };
    return link;
  }

  async function onContinue(skipFeedback = false): Promise<void> {
    if (fbBusy) return;
    // An acknowledgement has no input: pressing Continue is the acknowledgement.
    const d: Answers = { ...draft };
    for (const f of visibleFields(app, state, draft)) if (f.datatype === "acknowledgement") d[f.var] = true;
    const result = submit(app, state, d);
    if (result.ok) {
      const fb = skipFeedback ? null : feedbackToSend(d);
      if (fb) {
        setFbBusy(true);
        const sent = await sendFeedback(fb);
        setFbBusy(false);
        if (!sent) return setFbFailed(true);
      }
      return go(result.state);
    }
    setErrors(result.errors);
    setSummary(result.summary);
    setErrorSeq((n) => n + 1);
  }

  function onBack(): void {
    if (backWouldUndoLoop(app, state)) setConfirmBack(true);
    else go(back(app, state));
  }

  const onFeedbackScreen = app.def.feedback?.screen === screen.id;
  const feedbackExtra = onFeedbackScreen ? (
    <>
      {feedbackToSend(draft) && <TurnstileBox slot={tsSlot} />}
      {fbFailed && (
        <p class="error-summary" role="alert">
          {FEEDBACK_ERROR}
        </p>
      )}
    </>
  ) : undefined;
  const title = (app.content.app as { title?: string }).title ?? app.def.key;
  const itemCount = state.items.length;
  const offered = attachments(app, state);
  const documents =
    offered.length > 0 ? (
      <Documents items={offered.map((o) => ({ offered: o, label: labelOf(app, state, o) }))} build={buildDocument} app={app} state={state} />
    ) : undefined;

  return (
    <div class="app" ref={root} onClick={handleMailtoClick}>
      <div class="app-top">
        {canBack(app, state) && (
          <button type="button" class="btn-back" ref={backBtn} onClick={onBack}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
              <path d="M12 3 5 10l7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>{strings["back"]}</span>
          </button>
        )}
        <button type="button" class="btn-later" ref={laterBtn} aria-haspopup="dialog" onClick={() => setLater(true)}>
          {strings["save-and-continue.continue-later"]}
        </button>
      </div>
      {/* A screen with no heading of its own still gets one for screen readers (owner approvals N19, N20). */}
      {!prepared.screens[screen.id]!.bodyHtml.includes("<h1") && (
        <h1 class="sr-only">{app.def.key === "petition" ? HOME_BUTTON_PETITION : HOME_BUTTON_ELIGIBILITY}</h1>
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
        extra={feedbackExtra}
        busy={fbBusy}
        retry={fbFailed ? { label: FEEDBACK_RETRY, onClick: () => void onContinue(false) } : undefined}
        onChange={onChange}
        onContinue={() => (screen.type === "loop_review" ? go(loopContinue(app, state)) : void onContinue(fbFailed))}
        onAdd={() => go(loopAdd(app, state))}
        onEdit={(i) => go(loopEdit(app, state, i))}
        onDelete={(i) => {
          setState(loopDelete(app, state, i));
          setTouched(true);
          queueMicrotask(() => root.current?.querySelector<HTMLElement>('[data-action="add"]')?.focus());
        }}
      />
      {later && (
        <ContinueLater
          strings={strings}
          title={title}
          ensureLink={ensureLink}
          onClose={() => {
            setLater(false);
            queueMicrotask(() => laterBtn.current?.focus());
          }}
        />
      )}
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
