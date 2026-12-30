// Rendered-output text fidelity (build instructions §6 item 1, "rendered output").
// Reads the built dist/ HTML and compares it with the RAW captured sources, using helpers in tests/helpers/text.ts
// (a copy of the raw-side extraction in pages-fidelity.test.ts, so nothing here depends on how pages are rendered).
// Failure messages show at most 80 characters of text.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as cheerio from "cheerio";
import { describe, it, expect } from "vitest";
import { resolveLink } from "../src/shared/links.ts";
import { CONTACT_HEADING, HOME_BUTTON_ELIGIBILITY, HOME_BUTTON_FORMS, HOME_BUTTON_PETITION, OPENS_NEW_WINDOW, RESUME_SEND_HINT } from "../src/ui-strings.ts";
import { isApproved, loadApprovals } from "../scripts/lib/approvals.ts";
import {
  ALL_ROUTES, CHARGE_ROUTE, PAGES, PLACEHOLDER_ROUTES, RAW, RENDER_BLOCKS, chargeBody, clip, collapseWs, countEmph,
  countInnerBrs, dist, expectSameTokens, hasTxt, listFiles, loadHtml, loadRoute, loadUiStrings, nodeOf, norm, rawHeader,
  rawPage, streamOf, stripMarkdown, textNodes, tokens, trimWs, walk, distHtmlFiles, routeOfHtml, type Emph, type Item, type Nd,
} from "./helpers/text.ts";

const none = (): boolean => false;
const mainOf = ($: cheerio.CheerioAPI): Nd => {
  const m = $("main#main");
  expect(m.length, "number of <main id=main>").toBe(1);
  return nodeOf(m[0]);
};
// Text the owner added inside <main> of a content page (rows N19-N22). It is taken out before comparing with the captured
// text, and each element must be there exactly once with exactly the approved words.
const ADDED: Record<string, Array<{ row: string; selector: string; text: string }>> = {
  "/": [
    { row: "N19", selector: ".panel:nth-child(1) .panel-button span", text: HOME_BUTTON_ELIGIBILITY },
    { row: "N20", selector: ".panel:nth-child(2) .panel-button span", text: HOME_BUTTON_PETITION },
    { row: "N21", selector: ".panel:nth-child(3) .panel-button span", text: HOME_BUTTON_FORMS },
  ],
  "/contact/": [{ row: "N22", selector: ".paper > h1", text: CONTACT_HEADING }],
};
const withoutAdditions = (route: string, $: cheerio.CheerioAPI): cheerio.CheerioAPI => {
  for (const a of ADDED[route] ?? []) {
    const el = $(`main#main ${a.selector}`);
    expect([el.length, norm(el.text())], `${route}: approved addition ${a.row}`).toEqual([1, a.text]);
    el.remove();
  }
  return $;
};

describe("owner-approved additions", () => {
  const rows = loadApprovals(join(RAW, "..", "..", "owner-approvals.md")).filter(isApproved);
  const want: Array<[string, string]> = [
    ["N19", HOME_BUTTON_ELIGIBILITY], ["N20", HOME_BUTTON_PETITION], ["N21", HOME_BUTTON_FORMS],
    ["N22", CONTACT_HEADING], ["N23", RESUME_SEND_HINT], ["N24", OPENS_NEW_WINDOW],
  ];
  it.each(want)("%s in src/ui-strings.ts is the approved row, exactly", (id, text) => {
    expect(rows.find((r) => r.id === id)?.proposed).toBe(text);
  });
});

const renderedItems = (main: Nd): Item[] => {
  const out: Item[] = [];
  walk(main.children ?? [], out, none, RENDER_BLOCKS);
  return out;
};
const nbsp = (s: string): number => (s.match(/ /g) ?? []).length;

let ui = new Set<string>();
let uiError = "";
try {
  ui = await loadUiStrings();
} catch (e) {
  uiError = String(e).slice(0, 80);
}

describe("src/ui-strings.ts", () => {
  it("loads and exports at least one string", () => {
    expect(uiError).toBe("");
    expect(ui.size).toBeGreaterThan(0);
  });
});

describe("main content equals the captured text, exactly and in order", () => {
  for (const p of PAGES) {
    describe(p.slug, () => {
      const raw = rawPage(p);

      it("token sequence, each text node in order, NBSP and joined text", () => {
        const got = renderedItems(mainOf(withoutAdditions(p.route, loadRoute(p.route))));
        const rs = streamOf(raw.items);
        const gs = streamOf(got);
        expectSameTokens(p.slug, tokens(rs), tokens(gs));
        let cursor = 0;
        let nodeNo = 0;
        for (const it of raw.items) {
          if (it === "B" || !hasTxt(it.text)) continue;
          nodeNo++;
          const t = trimWs(it.text);
          const at = gs.indexOf(t, cursor);
          if (at < 0) throw new Error(`${p.slug}: text node #${nodeNo} not found in order: ${clip(t)}`);
          cursor = at + t.length;
        }
        expect(nbsp(gs), `${p.slug}: NBSP count`).toBe(nbsp(rs));
        expect(tokens(gs).join(" ")).toBe(tokens(rs).join(" "));
      });

      it("keeps bold, italic, underline and inner line breaks", () => {
        const main = mainOf(withoutAdditions(p.route, loadRoute(p.route)));
        const e: Emph = { bold: 0, italic: 0, underline: 0 };
        countEmph(main.children ?? [], none, e, true);
        expect(e, `${p.slug}: strong/b, em/i, u`).toEqual(raw.emph);
        expect(countInnerBrs(main.children ?? [], none, RENDER_BLOCKS), `${p.slug}: <br> inside text`).toBe(raw.brs);
      });
    });
  }

  if (PAGES.some((p) => p.slug === "faq")) {
    it("faq: 24 items (Q0 removed), each a <details> with a <summary>, none open", () => {
      const $ = loadRoute("/faq/");
      expect($("main#main details").length).toBe(24);
      expect($("main#main details > summary").length).toBe(24);
      expect($("main#main details[open]").length).toBe(0);
    });
  }
  it("contact: submit button shows the captured submit label; <noscript> present", () => {
    const $ = loadRoute("/contact/");
    const label = norm(
      readFileSync(join(RAW, "contact.full.html"), "utf8").match(/data-submit-text="([^"]*)"/)?.[1] ?? "",
    );
    expect(label).not.toBe("");
    expect(norm($("main#main button[type=submit], main#main input[type=submit]").first().text() || $("main#main input[type=submit]").attr("value") || "")).toBe(label);
    expect($("main#main noscript").length).toBeGreaterThan(0);
  });
});

describe("charge lookup page", () => {
  const { plain, links } = stripMarkdown(chargeBody());

  it("main text equals the Markdown body text: word tokens, each line in order", () => {
    const $ = loadRoute(CHARGE_ROUTE);
    const gs = streamOf(renderedItems(mainOf($)));
    expectSameTokens("charge-lookup", tokens(plain), tokens(gs));
    expect(nbsp(gs)).toBe(nbsp(plain));
    let cursor = 0;
    let n = 0;
    for (const line of plain.split("\n")) {
      const t = norm(line);
      if (t === "") continue;
      n++;
      const at = collapseWs(gs).indexOf(t, cursor);
      if (at < 0) throw new Error(`charge-lookup: line #${n} not found in order: ${clip(t)}`);
      cursor = at + t.length;
    }
  });

  it("every link: same anchor text, href is the original URL as resolveLink maps it", () => {
    const $ = loadRoute(CHARGE_ROUTE);
    const got = $("main#main a[href]").toArray().map((a) => ({ href: $(a).attr("href")!, text: norm($(a).text()) }));
    expect(got.length, "link count").toBe(links.length);
    links.forEach((l, i) => {
      if (got[i]!.text !== l.text) throw new Error(`link ${i + 1} text: expected ${clip(l.text)}, got ${clip(got[i]!.text)}`);
      if (got[i]!.href !== resolveLink(l.url)) throw new Error(`link ${i + 1} href: ${clip(l.url)} -> ${clip(got[i]!.href)}`);
    });
  });

  it("does not render the (empty) acknowledgement field", () => {
    const $ = loadRoute(CHARGE_ROUTE);
    expect($("main#main input, main#main button, main#main form").length).toBe(0);
  });
});

// ---------- header ----------

describe("header on every page", () => {
  const h = rawHeader();
  const labels = h.menu.map((m) => m.label);
  const pages = [...ALL_ROUTES, "/404.html"];

  it("raw header has the 41 menu labels", () => {
    expect(labels.length).toBe(41);
  });

  for (const route of pages) {
    it(`${route}: one header/nav/main, skip link first, title, tagline, CONTACT, 41 labels once, in order`, () => {
      const $ = loadRoute(route);
      expect($("header#site-header").length, "header#site-header").toBe(1);
      expect($("nav#site-nav").length, "nav#site-nav").toBe(1);
      expect($("main#main").length, "main#main").toBe(1);
      expect($("header#site-header nav#site-nav").length, "nav inside header").toBe(1);
      const all = $("*").toArray();
      const skipLink = $("a[href='#main']").first();
      expect(skipLink.length, "skip link").toBe(1);
      expect(all.indexOf(skipLink[0]!)).toBeLessThan(all.indexOf($("header#site-header")[0]!));

      const head = $("header#site-header")[0]!;
      const navEl = $("nav#site-nav")[0]!;
      const navItems: Item[] = [];
      walk(nodeOf(navEl).children ?? [], navItems, none, RENDER_BLOCKS);
      const outside: Item[] = [];
      walk(nodeOf(head).children ?? [], outside, (n) => n === (navEl as unknown as Nd), RENDER_BLOCKS);
      const notUi = (t: string): boolean => !ui.has(t);
      const navTexts = textNodes(navItems).filter(notUi);
      const outTexts = textNodes(outside).filter(notUi);
      if (navTexts.length !== labels.length) throw new Error(`${route}: ${navTexts.length} menu texts, expected ${labels.length}`);
      labels.forEach((l, i) => {
        if (navTexts[i] !== l) throw new Error(`${route}: menu label ${i + 1}: expected ${clip(l)}, got ${clip(navTexts[i])}`);
      });
      expect(outTexts.map((t) => clip(t)), `${route}: header text outside menu`).toEqual([h.title, h.tagline, h.contact].map(clip));

      // the menu is rendered once: no menu label appears anywhere else outside main
      const rest: Item[] = [];
      walk(nodeOf($("body")[0]).children ?? [], rest, (n) => n === (navEl as unknown as Nd) || n === nodeOf($("main#main")[0]), RENDER_BLOCKS);
      const dupes = textNodes(rest).filter((t) => labels.includes(t) && t !== h.contact && t !== h.title && t !== h.tagline);
      expect(dupes.map(clip), `${route}: menu labels outside the menu`).toEqual([]);
    });
  }
});

// ---------- extra visible text ----------

describe("no extra visible text", () => {
  const captured = new Set<string>();
  const h = rawHeader();
  for (const s of [h.title, h.tagline, h.contact, h.logoAlt, ...h.menu.map((m) => m.label)]) captured.add(s);
  for (const p of PAGES) {
    for (const t of textNodes(rawPage(p).items)) captured.add(t);
  }
  for (const line of stripMarkdown(chargeBody()).plain.split("\n")) captured.add(norm(line));
  const ok = (t: string): boolean => captured.has(t) || ui.has(t);
  const ATTRS = ["aria-label", "title", "alt", "placeholder"];

  it("text outside <main> is captured text or a ui-strings export (all pages)", () => {
    const offenders: string[] = [];
    for (const file of distHtmlFiles()) {
      const $ = loadHtml(readFileSync(file, "utf8"));
      const items: Item[] = [];
      const mainEl = $("main#main")[0];
      walk(nodeOf($("body")[0]).children ?? [], items, (n) => n === (mainEl as unknown as Nd), RENDER_BLOCKS);
      for (const t of textNodes(items)) if (!ok(t)) offenders.push(`${routeOfHtml(file)} text ${clip(t)}`);
    }
    expect(offenders).toEqual([]);
  });

  it("aria-label, title, alt, placeholder (and submit values) anywhere are captured text or ui-strings", () => {
    const offenders: string[] = [];
    for (const file of distHtmlFiles()) {
      const $ = loadHtml(readFileSync(file, "utf8"));
      $("body *").each((_i, el) => {
        for (const a of ATTRS) {
          const v = $(el).attr(a);
          if (v !== undefined && norm(v) !== "" && !ok(norm(v))) offenders.push(`${routeOfHtml(file)} ${a} ${clip(v)}`);
        }
        if ((el as unknown as Nd).name === "input" && ["submit", "button"].includes($(el).attr("type") ?? "")) {
          const v = $(el).attr("value");
          if (v !== undefined && !ok(norm(v))) offenders.push(`${routeOfHtml(file)} value ${clip(v)}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("404 page: main text is captured text or a ui-strings export", () => {
    const $ = loadRoute("/404.html");
    const items: Item[] = [];
    walk(mainOf($).children ?? [], items, none, RENDER_BLOCKS);
    expect(textNodes(items).filter((t) => !ok(t)).map(clip)).toEqual([]);
  });

  it("placeholder app pages are marked x-placeholder", () => {
    // /eligibility/ and /petition/ are real apps now (tests/rendered-app-*.test.ts); no route is a placeholder any more.
    for (const r of PLACEHOLDER_ROUTES.filter((x) => x !== "/eligibility/" && x !== "/petition/")) expect(loadRoute(r)("meta[name='x-placeholder']").attr("content"), r).toBe("true");
  });
});

// ---------- CSS ----------

describe("CSS never changes the text it displays", () => {
  const sheets = (): Array<{ where: string; css: string }> => {
    const out = listFiles(dist).filter((f) => f.endsWith(".css")).map((f) => ({ where: f.slice(dist.length), css: readFileSync(f, "utf8") }));
    for (const f of distHtmlFiles()) {
      const $ = loadHtml(readFileSync(f, "utf8"));
      $("style").each((_i, s) => {
        out.push({ where: `${routeOfHtml(f)} <style>`, css: $(s).text() });
      });
      $("[style]").each((_i, e) => {
        out.push({ where: `${routeOfHtml(f)} style=`, css: $(e).attr("style")! });
      });
    }
    return out;
  };

  it("collects some CSS", () => {
    expect(sheets().length).toBeGreaterThan(0);
  });
  it("no text-transform uppercase/lowercase/capitalize", () => {
    const bad = sheets().filter((s) => /text-transform\s*:\s*(uppercase|lowercase|capitalize|full-width)/i.test(s.css)).map((s) => s.where);
    expect(bad).toEqual([]);
  });
  it("no content: property containing letters", () => {
    const bad: string[] = [];
    for (const s of sheets()) {
      for (const m of s.css.matchAll(/(?<![-\w])content\s*:\s*([^;}]*)/gi)) {
        const value = m[1]!;
        const quoted = [...value.matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g)].map((q) => (q[1] ?? q[2] ?? "").replace(/\\[0-9a-fA-F]{1,6}\s?/g, "").replace(/\\./g, ""));
        if (quoted.some((q) => /[A-Za-z]/.test(q)) || /attr\s*\(/i.test(value)) bad.push(`${s.where} ${clip(value)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
