// BUILD-TIME ONLY (imported by .astro pages, never by the island): converts the generated app content's Markdown to HTML
// with `marked`, so the Markdown parser is not shipped to the browser. Text is never altered.
//
// Heading rule (the author used "#" for big text, including whole paragraphs):
//   * a heading line with no text renders nothing;
//   * in a screen body, the FIRST heading line that consists only of bold text is the screen's one real heading (<h1>);
//   * every other heading line becomes a paragraph with class "app-emph" (emphasised, not a heading);
//   * notes and labels never contain a real heading.
// Only explicit Markdown links become links (no auto-linking of bare addresses).
// Links go through resolveLink (src/lib/links.ts) and open in a new tab (mailto: links are left as captured), so a user's answers (kept in memory only) are not lost.
import { Marked, type Tokens } from "marked";
import { rewriteHrefs } from "../lib/links.ts";
import type { AppContent } from "../engine/index.ts";
import type { PreparedApp, PreparedField, PreparedScreen } from "./types.ts";

type Renderer = { parser: { parseInline(t: Tokens.Generic[]): string } };

function newMarked(allowHeading: boolean): Marked {
  let seen = false;
  const md = new Marked({ gfm: true, breaks: false });
  md.use({
    // No GFM "bare address" links: only links the author wrote as Markdown links (a bare e-mail address or "mailto:" text in the
    // captured screens is plain text there; linking it would add links the captured link inventory does not have).
    tokenizer: { url: () => undefined },
    renderer: {
      heading(this: Renderer, token: Tokens.Heading) {
        if (!token.text.trim()) return "";
        const inner = this.parser.parseInline(token.tokens);
        const onlyBold = token.tokens.length === 1 && token.tokens[0]!.type === "strong";
        if (allowHeading && !seen && onlyBold) {
          seen = true;
          return `<h1>${inner}</h1>\n`;
        }
        return `<p class="app-emph">${inner}</p>\n`;
      },
    },
  });
  return md;
}

// A mailto: link keeps its captured markup; the interview opens it through mail.open (src/lib/client/mail.ts) so it neither
// trips the leave-page warning nor replaces the app.
const newTab = (html: string): string => html.replace(/<a href=(?!"mailto:)/gi, '<a target="_blank" rel="noopener noreferrer" href=');

/** Block Markdown to HTML. */
export function blockHtml(src: string, allowHeading: boolean): string {
  return newTab(rewriteHrefs(newMarked(allowHeading).parse(src, { async: false })));
}

/** Inline Markdown to HTML (no wrapping paragraph). */
export function inlineHtml(src: string): string {
  return newTab(rewriteHrefs(newMarked(false).parseInline(src, { async: false })));
}

export function prepareApp(content: AppContent & { screens: Array<AppContent["screens"][number] & { body: string }> }): PreparedApp {
  const screens: Record<string, PreparedScreen> = {};
  for (const s of content.screens) {
    const fields: Record<string, PreparedField> = {};
    for (const f of s.fields) {
      fields[f.var] = {
        labelHtml: f.datatype === "note" ? blockHtml(f.label, false) : inlineHtml(f.label),
        choices: Object.fromEntries(f.choices.map((c) => [c.value, inlineHtml(c.label)])),
      };
    }
    screens[s.id] = { bodyHtml: blockHtml(s.body, true), fields };
  }
  return { screens };
}

/** The engine reads structure and `strings` only; drop the Markdown text so it is not sent twice. */
export function engineContent(content: AppContent): AppContent {
  const copy = JSON.parse(JSON.stringify(content)) as AppContent;
  for (const s of copy.screens as unknown as Array<Record<string, unknown>>) {
    delete s["body"];
    for (const f of s["fields"] as Array<Record<string, unknown>>) {
      delete f["label"];
      delete f["collapseBody"];
      for (const c of f["choices"] as Array<Record<string, unknown>>) delete c["label"];
    }
    for (const a of s["attachments"] as Array<Record<string, unknown>>) delete a["filenameRaw"]; // captured sample text; the engine uses filenameParts
  }
  return copy;
}
