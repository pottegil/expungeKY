// One question field, by datatype. Text comes from the prepared (build-time) HTML; the only words added here are platform
// strings from app.content.strings (Yes, No, Clear...). No datatype or screen id is hard-coded to an app.
import type { AnswerValue, Field } from "../engine/index.ts";
import { autocompleteFor, inputModeFor } from "./autocomplete.ts";
import type { PreparedField } from "./types.ts";

export interface FieldViewProps {
  field: Field;
  prepared: PreparedField;
  value: AnswerValue | undefined;
  error: string | undefined;
  strings: Record<string, string>;
  /** id of an element that names the field when the content gives it no label of its own (see the text/area case). */
  labelledBy?: string;
  onChange: (value: AnswerValue | undefined) => void;
}

export const fieldId = (v: string): string => `f-${v}`;

function Html({ html, part, as: Tag = "span", class: cls }: { html: string; part: string; as?: "span" | "div"; class?: string }) {
  return <Tag class={cls} data-part={part} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function NoteView({ field, prepared }: { field: Field; prepared: PreparedField }) {
  return <div class="note" data-field={field.var} data-part="label" dangerouslySetInnerHTML={{ __html: prepared.labelHtml }} />;
}

function ErrorLine({ id, error }: { id: string; error: string | undefined }) {
  return error ? (
    <p class="field-error" id={`${id}-err`}>
      {error}
    </p>
  ) : null;
}

/** Radio-style choice list (also used for yes/no). */
function RadioGroup(p: FieldViewProps & { choices: Array<{ value: string | boolean; key: string; html?: string; text?: string }> }) {
  const { field, prepared, value, error, strings, onChange, choices } = p;
  const id = fieldId(field.var);
  const legendId = `${id}-legend`;
  const hasLabel = prepared.labelHtml !== "";
  return (
    // aria-required is not allowed on a fieldset: "required" is exposed on each radio. With no legend, the screen text names the group.
    <fieldset class="q-field" data-field={field.var} aria-labelledby={hasLabel ? undefined : p.labelledBy} aria-describedby={error ? `${id}-err` : undefined}>
      {hasLabel && (
        <legend id={legendId}>
          <Html html={prepared.labelHtml} part="label" />
        </legend>
      )}
      <div class="choices">
        {choices.map((c, i) => (
          <label class="choice" key={c.key}>
            <input
              type="radio"
              name={id}
              id={`${id}-${i}`}
              checked={value === c.value}
              required={field.required || undefined}
              aria-invalid={error ? true : undefined}
              onChange={() => onChange(c.value)}
            />
            <span class="choice-mark" aria-hidden="true" />
            {c.html !== undefined ? <Html html={c.html} part="choice" class="choice-text" /> : <span class="choice-text">{c.text}</span>}
          </label>
        ))}
      </div>
      <button type="button" class="link-btn" aria-describedby={hasLabel ? legendId : undefined} onClick={() => onChange(undefined)}>
        {strings["clear"]}
      </button>
      <ErrorLine id={id} error={error} />
    </fieldset>
  );
}

export function FieldView(p: FieldViewProps) {
  const { field, prepared, value, error, onChange } = p;
  const id = fieldId(field.var);
  const hasLabel = prepared.labelHtml !== "";

  switch (field.datatype) {
    case "note":
      return <NoteView field={field} prepared={prepared} />;

    case "acknowledgement":
      // No input: pressing Continue is the acknowledgement. Any label text is shown as a paragraph.
      return hasLabel ? <p class="q-field" data-field={field.var}><Html html={prepared.labelHtml} part="label" /></p> : null;

    case "yesnoradio":
      return (
        <RadioGroup
          {...p}
          choices={[
            { value: true, key: "yes", text: p.strings["yes"] },
            { value: false, key: "no", text: p.strings["no"] },
          ]}
        />
      );

    case "radio":
      return <RadioGroup {...p} choices={field.choices.map((c) => ({ value: c.value, key: c.value, html: prepared.choices[c.value] ?? "" }))} />;

    case "checkboxes": {
      const ticks = (typeof value === "object" && value !== null ? value : {}) as Record<string, boolean>;
      const Wrap = hasLabel ? "fieldset" : "div";
      return (
        <Wrap class="q-field" data-field={field.var} role={hasLabel ? undefined : "group"} aria-labelledby={hasLabel ? undefined : p.labelledBy} aria-describedby={error ? `${id}-err` : undefined}>
          {hasLabel && (
            <legend>
              <Html html={prepared.labelHtml} part="label" />
            </legend>
          )}
          <div class="choices">
            {field.choices.map((c, i) => (
              <label class="choice choice-check" key={c.value}>
                <input
                  type="checkbox"
                  id={`${id}-${i}`}
                  checked={ticks[c.value] === true}
                  aria-invalid={error ? true : undefined}
                  onChange={(e) => onChange({ ...ticks, [c.value]: (e.currentTarget as HTMLInputElement).checked })}
                />
                <span class="choice-mark" aria-hidden="true" />
                <Html html={prepared.choices[c.value] ?? ""} part="choice" class="choice-text" />
              </label>
            ))}
          </div>
          <ErrorLine id={id} error={error} />
        </Wrap>
      );
    }

    case "text":
    case "area": {
      const common = {
        id,
        name: id,
        value: typeof value === "string" ? value : "",
        // No maxlength attribute, as on the original app: a browser would silently cut off pasted text.
        // Text that is too long is reported by validate() with the platform's message when Continue is pressed.
        "aria-required": field.required || undefined,
        // A field whose label is empty in the content gets no <label>; the screen text above it names the field instead.
        "aria-labelledby": hasLabel ? undefined : p.labelledBy,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? `${id}-err` : undefined,
        // `name` is the author's variable name carried in the content (not part of the engine's Field type).
        autoComplete: autocompleteFor((field as { name?: string | null }).name ?? null),
        inputMode: inputModeFor((field as { name?: string | null }).name ?? null),
      };
      return (
        <div class="q-field" data-field={field.var}>
          {hasLabel && (
            <label for={id} class="field-label">
              <Html html={prepared.labelHtml} part="label" />
            </label>
          )}
          {field.datatype === "area" ? (
            <textarea {...common} rows={6} onInput={(e) => onChange((e.currentTarget as HTMLTextAreaElement).value)} />
          ) : (
            <input {...common} type="text" onInput={(e) => onChange((e.currentTarget as HTMLInputElement).value)} />
          )}
          <ErrorLine id={id} error={error} />
        </div>
      );
    }
  }
}
