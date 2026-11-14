// Download controls for the documents offered on a screen. The PDF code is only loaded after a click.
import { useState } from "preact/hooks";
import type { App, OfferedAttachment, State } from "../engine/index.ts";
import { DOC_ERROR, DOC_FORM_CHANGED, DOC_LABEL_CHANGED, DOC_LABEL_TOO_LONG, DOC_PREPARING } from "../ui-strings.ts";
import { DocumentError, downloadName, saveBytes, type DocumentBuilder } from "./documents.ts";

export interface DocumentItem {
  offered: OfferedAttachment;
  /** The user's label (the variable part of the filename). */
  label: string;
}

type Status = { kind: "idle" } | { kind: "busy" } | { kind: "error"; message: string } | { kind: "notice"; message: string };

function FileIcon() {
  return (
    <svg class="doc-icon" viewBox="0 0 32 40" width="32" height="40" aria-hidden="true" focusable="false">
      <path d="M3 2h18l8 8v28H3z" fill="#fff" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" />
      <path d="M21 2v8h8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" />
      <path d="M16 15v12m-5-5 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

function DocumentRow({ item, build, app, state }: { item: DocumentItem; build: DocumentBuilder; app: App; state: State }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const busy = status.kind === "busy";
  async function run(): Promise<void> {
    if (busy) return;
    setStatus({ kind: "busy" });
    try {
      const doc = await build({ app, state, offered: item.offered, label: item.label });
      saveBytes(doc.bytes, downloadName(item.offered.filename));
      setStatus(doc.substituted.length > 0 ? { kind: "notice", message: `${doc.substitutedIn === "form" ? DOC_FORM_CHANGED : DOC_LABEL_CHANGED} ${doc.substituted.join(" ")}` } : { kind: "idle" });
    } catch (e) {
      setStatus({ kind: "error", message: e instanceof DocumentError && e.kind === "label-too-long" ? DOC_LABEL_TOO_LONG : DOC_ERROR });
    }
  }
  return (
    <li class="doc">
      <button type="button" class="doc-button" aria-disabled={busy || undefined} onClick={run}>
        <FileIcon />
        <span class="doc-name" data-part="filename">
          {item.offered.filename}
        </span>
      </button>
      <p class={status.kind === "error" ? "doc-status doc-error" : "doc-status"} role={status.kind === "error" ? "alert" : "status"}>
        {busy ? DOC_PREPARING : status.kind === "error" || status.kind === "notice" ? status.message : ""}
      </p>
    </li>
  );
}

/** A document the app offers but cannot build yet: the icon and the filename only, not focusable, not clickable. */
function StaticDocumentRow({ item }: { item: DocumentItem }) {
  return (
    <li class="doc doc-static" aria-disabled="true">
      <span class="doc-button">
        <FileIcon />
        <span class="doc-name" data-part="filename">
          {item.offered.filename}
        </span>
      </span>
    </li>
  );
}

/** With no `build` the items are shown as non-interactive entries (an app whose generator is not plugged in yet). */
export function Documents({ items, build, app, state }: { items: DocumentItem[]; build?: DocumentBuilder; app: App; state: State }) {
  if (items.length === 0) return null;
  return (
    <ul class="docs">
      {items.map((it) => {
        const key = `${it.offered.globalTemplateId}-${it.offered.writable}`;
        return build ? <DocumentRow key={key} item={it} build={build} app={app} state={state} /> : <StaticDocumentRow key={key} item={it} />;
      })}
    </ul>
  );
}
