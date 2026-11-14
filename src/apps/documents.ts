// Document (PDF) download support that does NOT pull in pdf-lib: the heavy code is imported lazily by a DocumentBuilder.
import type { App, OfferedAttachment, State } from "../engine/index.ts";
import { currentScreen, evalText, scopeOf } from "../engine/index.ts";

export type DocumentErrorKind = "label-too-long" | "failed";

export class DocumentError extends Error {
  readonly kind: DocumentErrorKind;
  constructor(kind: DocumentErrorKind) {
    super(kind);
    this.name = "DocumentError";
    this.kind = kind;
  }
}

export interface BuiltDocument {
  bytes: Uint8Array;
  /** Characters that could not be printed as typed (deduplicated): of the label (eligibility) or of the answers (petition). */
  substituted: string[];
  /** Which notice to show when `substituted` is not empty. Default "label". */
  substitutedIn?: "label" | "form";
}

/** What a builder is given for one download: the engine app and state, the offered attachment, and the user's label. */
export interface DocumentRequest {
  app: App;
  state: State;
  offered: OfferedAttachment;
  /** The variable part of the filename (eligibility printouts); "" when the filename has none. */
  label: string;
}

/** Builds one document in the browser. Supplied by the app wrapper (it lazy-loads the PDF code). */
export type DocumentBuilder = (request: DocumentRequest) => Promise<BuiltDocument>;

/**
 * The user's label for an offered attachment: the `{var}` parts of its filename, read from the answers. The engine's
 * `attachments()` exposes only the finished filename, so the parts come from the screen definition.
 */
export function labelOf(app: App, state: State, offered: OfferedAttachment): string {
  const def = currentScreen(app, state).attachments.find((a) => a.globalTemplateId === offered.globalTemplateId && a.writable === offered.writable);
  if (!def) return "";
  const scope = scopeOf(state);
  return def.filenameParts
    .filter((p) => p.var !== undefined)
    .map((p) => evalText(p.var!, scope, app.content.shortcuts))
    .join("");
}

/** A name safe to hand to the browser's save dialog: the visible filename plus ".pdf". */
export function downloadName(filename: string): string {
  const base = filename.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").trim() || "document";
  return `${base}.pdf`;
}

/** Hands bytes to the browser as a download through a temporary Blob URL, revoked afterwards. */
export function saveBytes(bytes: Uint8Array, name: string): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
