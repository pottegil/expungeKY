// Finds the inline code in built HTML that a Content-Security-Policy has to account for. Shared by scripts/postbuild.ts and
// tests/csp.test.ts.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import * as cheerio from "cheerio";

export interface InlineCode {
  scripts: string[];
  styles: string[];
  /** Things a hash cannot cover (without 'unsafe-hashes'): style="" attributes and on*= event handler attributes. */
  attributes: string[];
}

/** Script types that execute; JSON/importmap/template blocks are data and not subject to script-src. */
const EXECUTABLE = new Set(["", "module", "text/javascript", "application/javascript"]);

export function inlineCodeOf(html: string): InlineCode {
  const $ = cheerio.load(html);
  const scripts: string[] = [];
  $("script:not([src])").each((_, el) => {
    if (EXECUTABLE.has(($(el).attr("type") ?? "").trim().toLowerCase())) scripts.push($(el).text());
  });
  const styles: string[] = [];
  $("style").each((_, el) => void styles.push($(el).text()));
  const attributes: string[] = [];
  $("*").each((_, el) => {
    for (const name of Object.keys((el as { attribs?: Record<string, string> }).attribs ?? {})) {
      if (name === "style" || /^on/i.test(name)) attributes.push(`<${(el as { tagName: string }).tagName} ${name}>`);
    }
  });
  return { scripts, styles, attributes };
}

export const cspHash = (code: string): string => `sha256-${createHash("sha256").update(code, "utf8").digest("base64")}`;

export function htmlFilesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...htmlFilesUnder(p));
    else if (name.endsWith(".html")) out.push(p);
  }
  return out.sort();
}

/** Union over every page: distinct hashes, sorted, plus any attribute problems by file. */
export function collectInline(dist: string): { scriptHashes: string[]; styleHashes: string[]; problems: string[] } {
  const scripts = new Set<string>();
  const styles = new Set<string>();
  const problems: string[] = [];
  for (const file of htmlFilesUnder(dist)) {
    const c = inlineCodeOf(readFileSync(file, "utf8"));
    c.scripts.forEach((s) => scripts.add(cspHash(s)));
    c.styles.forEach((s) => styles.add(cspHash(s)));
    for (const a of c.attributes) problems.push(`${file}: ${a}`);
  }
  return { scriptHashes: [...scripts].sort(), styleHashes: [...styles].sort(), problems };
}
