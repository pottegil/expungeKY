// Data handed from the build step (src/apps/prepare.ts) to the browser island. No text is written here:
// every string is generated from content/apps/<app>.json.
import type { AppContent } from "../engine/index.ts";

export interface PreparedField {
  /** Label as HTML (inline for inputs and groups, block HTML for notes). */
  labelHtml: string;
  /** Choice value -> label HTML (inline). */
  choices: Record<string, string>;
}

export interface PreparedScreen {
  bodyHtml: string;
  /** Field variable -> prepared label parts. */
  fields: Record<string, PreparedField>;
}

export interface PreparedApp {
  screens: Record<string, PreparedScreen>;
}

export interface InterviewProps {
  /** Engine content with the Markdown text removed (the engine never reads it; the text is in `prepared`). */
  content: AppContent;
  prepared: PreparedApp;
  /** URL folder holding the document templates and index.json, e.g. /app-files/eligibility/ */
  filesBase: string;
}
