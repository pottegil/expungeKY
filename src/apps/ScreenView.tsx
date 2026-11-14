// One screen, presentational: body, fields (notes grouped in live regions), documents slot, buttons.
// `visible` lists the variables of the fields to show (default: all), which is how the interview passes the live
// result of visibleFields() and how tests force every field to show.
import type { ComponentChildren } from "preact";
import type { Answers, AnswerValue, App, Field, Screen } from "../engine/index.ts";
import { FieldView, NoteView } from "./FieldView.tsx";
import type { PreparedScreen } from "./types.ts";

export interface ScreenViewProps {
  app: App;
  screen: Screen;
  prepared: PreparedScreen;
  visible?: ReadonlySet<string>;
  draft: Answers;
  errors: Record<string, string>;
  summary: string | null;
  /** Number of items on a loop review screen. */
  itemCount?: number;
  /** Documents offered on this screen (rendered between the fields and the buttons). */
  documents?: ComponentChildren;
  /** Extra content between the fields and the buttons (the feedback screen's widget and error). */
  extra?: ComponentChildren;
  /** A second button before Continue (shown after the feedback could not be sent). */
  retry?: { label: string; onClick: () => void };
  /** A request is under way: the buttons are marked aria-disabled (not disabled, so keyboard focus stays where it is) and do nothing. */
  busy?: boolean;
  onChange?: (field: Field, value: AnswerValue | undefined) => void;
  onContinue?: () => void;
  onAdd?: () => void;
  onEdit?: (index: number) => void;
  onDelete?: (index: number) => void;
}

const noop = (): void => {};

export function ScreenView(p: ScreenViewProps) {
  const { app, screen, prepared, draft, errors, summary } = p;
  const strings = app.content.strings;
  const shown = (f: Field): boolean => !p.visible || p.visible.has(f.var);
  const body = prepared.bodyHtml.trim() !== "" ? prepared.bodyHtml : "";
  const bodyId = `body-${screen.id}`;

  // Consecutive notes share one live region that is always present, so changes to it are announced.
  const parts: ComponentChildren[] = [];
  let run: Field[] = [];
  const flush = (): void => {
    if (run.length === 0) return;
    const notes = run;
    parts.push(
      <div class="notes" aria-live="polite" key={`notes-${notes[0]!.var}`}>
        {notes.filter(shown).map((f) => (
          <NoteView key={f.var} field={f} prepared={prepared.fields[f.var]!} />
        ))}
      </div>,
    );
    run = [];
  };
  for (const f of screen.fields) {
    if (f.datatype === "note") {
      run.push(f);
      continue;
    }
    flush();
    if (!shown(f)) continue;
    parts.push(
      <FieldView
        key={f.var}
        field={f}
        prepared={prepared.fields[f.var]!}
        value={draft[f.var]}
        error={errors[f.var]}
        strings={strings}
        labelledBy={body ? bodyId : undefined}
        onChange={(v) => (p.onChange ?? noop)(f, v)}
      />,
    );
  }
  flush();

  // The session-end screen (def.end) has no form; other "final" screens (e.g. a thank-you with notes) still need Continue.
  const ended = screen.id === app.def.end;
  const bodyText = ended && body === "" ? strings["session-end-block"] : "";

  if (screen.type === "loop_review") {
    const n = p.itemCount ?? 0;
    return (
      <section class="screen" data-screen={screen.id} data-type="loop_review">
        {body && <div class="screen-body" id={bodyId} data-part="body" dangerouslySetInnerHTML={{ __html: body }} />}
        {n > 0 && (
          <ol class="loop-list">
            {Array.from({ length: n }, (_v, i) => (
              <li class="loop-item" key={i}>
                <span class="loop-num">{i + 1}</span>
                <button type="button" class="btn btn-secondary" aria-label={`${strings["loops.edit"]} ${i + 1}`} onClick={() => (p.onEdit ?? noop)(i)}>
                  {strings["loops.edit"]}
                </button>
                <button type="button" class="btn btn-secondary" aria-label={`${strings["loops.delete"]} ${i + 1}`} onClick={() => (p.onDelete ?? noop)(i)}>
                  {strings["loops.delete"]}
                </button>
              </li>
            ))}
          </ol>
        )}
        <div class="screen-actions">
          <button type="button" class="btn btn-secondary" data-action="add" onClick={() => (p.onAdd ?? noop)()}>
            {strings["loops.add"]}
          </button>
          <button type="button" class="btn btn-primary" data-action="continue" onClick={() => (p.onContinue ?? noop)()}>
            {strings["loops.continue"]}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section class="screen" data-screen={screen.id} data-type={screen.type}>
      {body && <div class="screen-body" id={bodyId} data-part="body" dangerouslySetInnerHTML={{ __html: body }} />}
      {bodyText && <p>{bodyText}</p>}
      {!ended && (
        <form
          class="screen-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            (p.onContinue ?? noop)();
          }}
        >
          {summary && (
            <p class="error-summary" role="alert" data-part="summary">
              {summary}
            </p>
          )}
          {parts}
          {p.documents}
          {p.extra}
          <div class="screen-actions">
            {p.retry && (
              <button type="button" class="btn btn-secondary" data-action="retry" aria-disabled={p.busy || undefined} onClick={p.retry.onClick}>
                {p.retry.label}
              </button>
            )}
            <button type="submit" class="btn btn-primary" data-action="continue" aria-disabled={p.busy || undefined}>
              {strings["continue"]}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
