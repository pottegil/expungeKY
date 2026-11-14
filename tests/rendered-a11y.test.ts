// Built-page accessibility structure (reads dist/, built by the global setup like the other rendered-* tests).
// Per page: lang, a title, one main landmark, one h1 (the contact page has no heading in the captured content), no skipped
// heading levels, no empty headings left in the outline, decorative SVGs hidden. The browser audit is `npm run a11y`.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as cheerio from "cheerio";
import { describe, it, expect } from "vitest";
import { dist } from "./helpers/text.ts";

const PAGES = ["", "start-here", "about", "faq", "contact", "find-out-what-your-charge-is", "eligibility", "petition"];
const NO_HEADING_IN_CONTENT = new Set(["contact"]); // the captured contact page has no heading, and none may be added without new text

describe("rendered pages: structure", () => {
  for (const p of PAGES) {
    const $ = cheerio.load(readFileSync(join(dist, p, "index.html"), "utf8"));
    const headings = $("h1,h2,h3,h4,h5,h6").toArray().filter((e) => $(e).attr("role") !== "presentation");

    it(`/${p}: lang, title, one main, one banner`, () => {
      expect($("html").attr("lang")).toBe("en");
      expect($("title").text().trim()).not.toBe("");
      expect($("main").length).toBe(1);
      expect($("header#site-header").length).toBe(1);
    });

    it(`/${p}: one h1 and no skipped levels`, () => {
      const levels = headings.map((e) => Number(e.tagName[1]));
      expect(levels.filter((l) => l === 1).length).toBe(NO_HEADING_IN_CONTENT.has(p) ? 0 : 1);
      for (let i = 1; i < levels.length; i++) expect(levels[i]!, `heading ${i}`).toBeLessThanOrEqual(levels[i - 1]! + 1);
    });

    it(`/${p}: no empty heading stays in the outline; every SVG is hidden from assistive technology`, () => {
      for (const e of headings) expect($(e).text().replace(/[\s ]/g, ""), $.html(e)).not.toBe("");
      for (const s of $("svg").toArray()) expect($(s).attr("aria-hidden") === "true" || !!$(s).attr("aria-label") || $(s).find("title").length > 0, $.html(s).slice(0, 80)).toBe(true);
    });
  }
});
