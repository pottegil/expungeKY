// Rendered output of the eligibility app (build instructions §6.1, apps). Two parts:
//  1. every screen is rendered with preact-render-to-string with EVERY field forced visible, and its text is compared with the
//     raw capture (docs/03-eligibility-app/raw/blocks.json, approved owner-approvals rows applied) independently of the
//     content generator: body, every field label and every choice label equal the raw text (tokens, NBSP), every Markdown link
//     keeps its anchor text and resolveLink(url) href, and every other visible string is a platform string or a ui-strings export;
//  2. the built page /eligibility/ (server-rendered first screen, title, <noscript>).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as cheerio from "cheerio";
import { h } from "preact";
import { render } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { prepareApp } from "../src/apps/prepare.ts";
import { ScreenView } from "../src/apps/ScreenView.tsx";
import { eligibilityDef, makeApp } from "../src/engine/index.ts";
import type { AppContent } from "../src/engine/index.ts";
import { resolveLink } from "../src/shared/links.ts";
import { APP_NEEDS_JS } from "../src/ui-strings.ts";
import { approvedAppRows, loadApprovals, parseLocation, replaceExactlyOnce } from "../scripts/lib/approvals.ts";
import { clip, expectSameTokens, loadRoute, loadUiStrings, norm, root, tokens } from "./helpers/text.ts";

const json = (p: string): any => JSON.parse(readFileSync(p, "utf8"));
const nl = (s: string): string => s.replace(/\r\n/g, "\n");
const rawDir = join(root, "docs", "03-eligibility-app", "raw");

// ---------- expected side, from the raw capture ----------

interface Part {
  key: string;
  text: string;
  links: Array<{ text: string; href: string }>;
}

/** Small, independent Markdown-to-text rule set for what these screens use: headings, **bold**, links, \-escapes, "1." lists. */
function plainOf(md: string): { text: string; links: Array<{ text: string; href: string }> } {
  const links: Array<{ text: string; href: string }> = [];
  const esc = (s: string): string => s.replace(/\\([\\`*_{}[\]()#+\-.!|<>~"'])/g, (_m, c: string) => String.fromCharCode(0xe000 + c.charCodeAt(0)));
  const unesc = (s: string): string => s.replace(/[-]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xe000));
  let s = esc(md).replace(/\[([^\]]*)\]\(([^)\s]*)\)/g, (_m, text: string, url: string) => {
    links.push({ text: norm(unesc(text.replace(/\*\*/g, ""))), href: resolveLink(url) });
    return text;
  });
  s = s
    .split("\n")
    .map((line) => line.replace(/^#+ ?/, "").replace(/^\d+\. /, "").replace(/\*\*/g, ""))
    .join("\n");
  return { text: unesc(s), links };
}

const approvals = approvedAppRows(loadApprovals(join(root, "docs", "owner-approvals.md"))).filter((r) => parseLocation(r.location, r.id).app === "eligibility");

function expectedScreens(): Map<string, Part[]> {
  const blocks = json(join(rawDir, "blocks.json"));
  const index: Record<string, string> = json(join(rawDir, "screen_index.json"));
  const raw = new Map<string, string>();
  const order = new Map<string, Array<{ v: string; choices: string[]; datatype: string }>>();
  for (const [sid, blockId] of Object.entries(index)) {
    const b = blocks[blockId];
    raw.set(`${sid}:body`, nl(String(b.subquestion ?? "")));
    const fields = [...(b.fields ?? [])]
      .map((f: any, i: number) => ({ f, i }))
      .sort((a, b2) => (a.f.order ?? Infinity) - (b2.f.order ?? Infinity) || a.i - b2.i)
      .map((x) => x.f);
    order.set(sid, []);
    for (const f of fields) {
      const v = f.immutableVariableName;
      raw.set(`${sid}:field:${v}:label`, nl(String(f.label ?? "")));
      const cs = [...(f.choices ?? [])]
        .map((c: any, i: number) => ({ c, i }))
        .sort((a, b2) => (a.c.order ?? Infinity) - (b2.c.order ?? Infinity) || a.i - b2.i)
        .map((x) => x.c);
      for (const c of cs) raw.set(`${sid}:choice:${v}:${c.value}:label`, nl(String(c.label)));
      order.get(sid)!.push({ v, choices: cs.map((c: any) => c.value), datatype: f.datatype });
    }
  }
  for (const row of approvals) {
    const loc = parseLocation(row.location, row.id);
    const key = loc.kind === "body" ? `${loc.screen}:body` : loc.kind === "field-label" ? `${loc.screen}:field:${loc.variable}:label` : `${loc.screen}:choice:${loc.variable}:${loc.value}:label`;
    raw.set(key, replaceExactlyOnce(raw.get(key)!, row.current, row.proposed, `Approval row ${row.id}`));
  }
  const out = new Map<string, Part[]>();
  for (const sid of Object.keys(index)) {
    const parts: Part[] = [];
    const add = (key: string, md: string): void => {
      const p = plainOf(md);
      parts.push({ key, text: p.text, links: p.links });
    };
    add("body", raw.get(`${sid}:body`)!);
    for (const f of order.get(sid)!) {
      const label = raw.get(`${sid}:field:${f.v}:label`)!;
      if (label.trim() !== "") add(`${f.v}:label`, label);
      f.choices.forEach((cv, i) => add(`${f.v}:choice:${i}`, raw.get(`${sid}:choice:${f.v}:${cv}:label`)!));
    }
    out.set(sid, parts);
  }
  return out;
}

// ---------- rendered side ----------

const content = json(join(root, "content", "apps", "eligibility.json")) as AppContent;
const app = makeApp(content, eligibilityDef);
const prepared = prepareApp(content as never);
const BLOCK = new Set(["p", "div", "h1", "h2", "ol", "ul", "li", "br", "section", "fieldset", "legend", "label", "button", "form"]);

function textOf($: cheerio.CheerioAPI, el: any): string {
  let out = "";
  const walk = (n: any): void => {
    if (n.type === "text") out += n.data;
    else if (n.type === "tag") {
      const b = BLOCK.has(n.name);
      if (b) out += " ";
      (n.children ?? []).forEach(walk);
      if (b) out += " ";
    }
  };
  walk(el);
  return out;
}

function renderScreen(sid: string, itemCount = 2): { $: cheerio.CheerioAPI; html: string } {
  const screen = app.screenById[sid]!;
  const html = render(
    h(ScreenView, { app, screen, prepared: prepared.screens[sid]!, draft: {}, errors: {}, summary: null, itemCount }),
  );
  return { $: cheerio.load(`<div id="r">${html}</div>`, { scriptingEnabled: false }), html };
}

const ui = await loadUiStrings();
const platform = new Set(Object.values(content.strings).map(norm));
const expected = expectedScreens();

describe("eligibility screens render the captured text exactly (every field forced visible)", () => {
  it("covers all 39 screens", () => {
    expect([...expected.keys()].sort()).toEqual(app.content.screens.map((s) => s.id).sort());
    expect(expected.size).toBe(39);
  });

  for (const sid of [...expected.keys()].sort()) {
    describe(sid, () => {
      const parts = expected.get(sid)!;
      const { $ } = renderScreen(sid);

      // rendered parts, in document order, with a key
      const actual = $("[data-part]")
        .toArray()
        .filter((el) => ["body", "label", "choice"].includes($(el).attr("data-part")!))
        .map((el) => {
          const kind = $(el).attr("data-part")!;
          const field = $(el).closest("[data-field]");
          const v = field.attr("data-field");
          let key = "body";
          if (kind === "label") key = `${v}:label`;
          if (kind === "choice") {
            const idx = field.find("[data-part=choice]").toArray().indexOf(el);
            key = `${v}:choice:${idx}`;
          }
          const links = $(el)
            .find("a[href]")
            .toArray()
            .map((a) => ({ text: norm($(a).text()), href: $(a).attr("href")! }));
          return { key, text: textOf($, el), links };
        });
      // the body is omitted when the raw body is only heading markers / empty; the expected list holds it as empty text
      const expectedNonEmpty = parts.filter((p) => norm(p.text) !== "");

      it("parts appear in the same order", () => {
        expect(actual.map((a) => a.key)).toEqual(expectedNonEmpty.map((p) => p.key));
      });

      it("text is identical: tokens and NBSP", () => {
        expectedNonEmpty.forEach((p, i) => {
          const got = actual[i]!;
          expectSameTokens(`${sid} ${p.key}`, tokens(p.text), tokens(got.text));
          const nb = (s: string): number => (s.match(/\u00a0/g) ?? []).length;
          expect(nb(got.text), `${sid} ${p.key} NBSP`).toBe(nb(p.text));
          expect(norm(got.text), `${sid} ${p.key}`).toBe(norm(p.text));
        });
      });

      it("every link keeps its anchor text and its resolveLink href, in order", () => {
        expectedNonEmpty.forEach((p, i) => {
          const got = actual[i]!.links;
          expect(got.length, `${sid} ${p.key} link count`).toBe(p.links.length);
          p.links.forEach((l, j) => {
            if (got[j]!.text !== l.text) throw new Error(`${sid} ${p.key} link ${j + 1} text: expected ${clip(l.text)}, got ${clip(got[j]!.text)}`);
            if (got[j]!.href !== l.href) throw new Error(`${sid} ${p.key} link ${j + 1} href: expected ${clip(l.href)}, got ${clip(got[j]!.href)}`);
          });
        });
      });

      it("every other visible string is a platform string or a ui-strings export", () => {
        const rest = cheerio.load($.html(), { scriptingEnabled: false });
        rest("[data-part]").remove();
        const bad: string[] = [];
        const nodes: string[] = [];
        const walk = (n: any): void => {
          if (n.type === "text") nodes.push(norm(n.data));
          else (n.children ?? []).forEach(walk);
        };
        walk(rest("#r")[0]);
        const allowed = (t: string): boolean => platform.has(t) || ui.has(t) || /^\d+$/.test(t);
        for (const t of nodes) if (t !== "" && !allowed(t)) bad.push(`text ${clip(t)}`);
        rest("*").each((_i, el) => {
          const isButtonInput = rest(el).is("input[type=submit], input[type=button], input[type=reset]");
          for (const a of ["aria-label", "title", "alt", "placeholder", ...(isButtonInput ? ["value"] : [])]) {
            const v = rest(el).attr(a);
            if (v === undefined || norm(v) === "") continue;
            if (!allowed(norm(v)) && !allowed(norm(v.replace(/ \d+$/, "")))) bad.push(`${a} ${clip(v)}`);
          }
        });
        expect(bad).toEqual([]);
      });
    });
  }
});

describe("headings", () => {
  it("every screen has at most one heading element, and it is an h1", () => {
    for (const s of app.content.screens) {
      const { $ } = renderScreen(s.id);
      expect($("h1,h2,h3,h4,h5,h6").length, s.id).toBeLessThanOrEqual(1);
      expect($("h2,h3,h4,h5,h6").length, s.id).toBe(0);
    }
  });
  it("S01: the first heading line is the h1, other heading lines are emphasised paragraphs", () => {
    const { $ } = renderScreen("S01");
    expect($("h1").length).toBe(1);
    expect($("p.app-emph").length).toBeGreaterThan(3);
  });
});

describe("built page /eligibility/", () => {
  const $ = loadRoute("/eligibility/");
  it("title is the app title, verbatim", () => {
    expect($("title").text()).toBe(content.app && (content as any).app.title);
  });
  it("is the real app, not a placeholder", () => {
    expect($("meta[name='x-placeholder']").length).toBe(0);
    expect($("main#main").length).toBe(1);
  });
  it("server-renders the first screen: body text and the Continue button", () => {
    const sid = "S01";
    const want = expected.get(sid)![0]!;
    const main = $("main#main");
    const body = main.find("[data-screen=S01] [data-part=body]");
    expect(body.length).toBe(1);
    expectSameTokens("S01 body in built page", tokens(want.text), tokens(textOf($, body[0])));
    expect(main.find("button[type=submit]").text()).toBe(content.strings["continue"]);
  });
  it("has a <noscript> message from ui-strings", () => {
    expect(norm($("main#main noscript").text())).toBe(norm(APP_NEEDS_JS));
  });
});
