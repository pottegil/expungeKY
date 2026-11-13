// Every href the site outputs goes through resolveLink. Fragments from content/*.json contain
// <a href="..."> attributes (HTML-entity encoded); rewrite only those attribute values.
import { resolveLink } from "../shared/links.ts";

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

function encode(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Returns the fragment with each double- or single-quoted href attribute value passed through resolveLink. */
export function rewriteHrefs(html: string): string {
  return html.replace(/(\shref\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi, (_m, pre: string, dq?: string, sq?: string) => {
    const resolved = resolveLink(decode(dq ?? sq ?? ""));
    return `${pre}"${encode(resolved)}"`;
  });
}

/** Resolves a single href that is already plain text (not entity encoded). */
export const link = (href: string): string => resolveLink(href);
