// Heading outline for a content page. The captured pages use heading levels the way WordPress authors did (a page that starts
// at h2 or h3, an h5 used as a bold line, empty "&nbsp;" headings used as spacers). For assistive technology the page needs
// one h1, no skipped levels and no empty headings. This changes only the tag name and adds attributes/classes: never any text.
//
// Rules, applied to the headings of one page in reading order:
//  - a heading with no text (only whitespace or &nbsp;) leaves the outline and gets role="presentation";
//  - the first real heading becomes the h1; every later one nests under the nearest earlier heading of a lower captured level
//    (siblings of equal captured level stay equal), and none is a second h1;
//  - a heading whose level changed gets class "hs-<captured level>", which keeps its captured size (see base.css).

const HEADING = /<h([1-6])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi;

/** True when the heading's inner HTML has no text (only tags, whitespace or non-breaking spaces). */
export function isEmptyHeading(innerHtml: string): boolean {
  return innerHtml.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;|&#xa0;|[\s ]/gi, "") === "";
}

export interface HeadingResult {
  /** The level to render (1-6). */
  level: number;
  /** True for a heading with no text: render with role="presentation". */
  empty: boolean;
  /** Class to add so the heading keeps its captured size, or "" when its level did not change. */
  sizeClass: string;
}

export interface HeadingNormalizer {
  /** The level for the next heading on the page. */
  next(capturedLevel: number, innerHtml: string): HeadingResult;
  /** Rewrites every heading element in an HTML fragment (in order, sharing the page's outline). */
  rewrite(html: string): string;
}

export function createHeadingNormalizer(): HeadingNormalizer {
  const stack: Array<{ captured: number; level: number }> = [];
  let first = true;

  function next(captured: number, inner: string): HeadingResult {
    const c = Math.min(Math.max(Math.trunc(captured), 1), 6);
    if (isEmptyHeading(inner)) return { level: c, empty: true, sizeClass: "" };
    while (stack.length > 0 && stack[stack.length - 1]!.captured >= c) stack.pop();
    let level: number;
    if (first) level = 1;
    else level = stack.length > 0 ? Math.min(stack[stack.length - 1]!.level + 1, 6) : 2;
    first = false;
    stack.push({ captured: c, level });
    return { level, empty: false, sizeClass: level === c ? "" : `hs-${c}` };
  }

  function rewrite(html: string): string {
    return html.replace(HEADING, (_m, lv: string, attrs: string | undefined, inner: string) => {
      const r = next(Number(lv), inner);
      let a = attrs ?? "";
      if (r.empty) a += ' role="presentation"';
      if (r.sizeClass) a = /\sclass\s*=\s*"/i.test(a) ? a.replace(/(\sclass\s*=\s*")/i, `$1${r.sizeClass} `) : `${a} class="${r.sizeClass}"`;
      return `<h${r.level}${a}>${inner}</h${r.level}>`;
    });
  }

  return { next, rewrite };
}

/** For fragments that sit inside a widget (FAQ answers): only the empty spacer headings are taken out of the outline. */
export function markEmptyHeadings(html: string): string {
  return html.replace(HEADING, (m, lv: string, attrs: string | undefined, inner: string) =>
    isEmptyHeading(inner) ? `<h${lv}${attrs ?? ""} role="presentation">${inner}</h${lv}>` : m,
  );
}
