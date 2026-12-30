// Shared by tests/rendered-app-eligibility.test.ts and tests/rendered-app-petition.test.ts.
//
// Every screen of an app is rendered with preact-render-to-string with EVERY field forced visible, and its text is compared with
// the raw capture (docs/<folder>/raw/blocks.json, approved owner-approvals rows applied) independently of the content generator:
// body, every field label and every choice label equal the raw text (tokens, NBSP), every Markdown link keeps its anchor text and
// resolveLink(url) href, and every other visible string is a platform string or a ui-strings export.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as cheerio from "cheerio";
import { h } from "preact";
import { render } from "preact-render-to-string";
import { describe, expect, it } from "vitest";
import { prepareApp } from "../../src/apps/prepare.ts";
import { ScreenView } from "../../src/apps/ScreenView.tsx";
import { makeApp } from "../../src/engine/index.ts";
import type { AppContent, AppDefinition } from "../../src/engine/index.ts";
import { resolveLink } from "../../src/shared/links.ts";
import { approvedAppRows, isApproved, loadApprovals, parseLocation, replaceExactlyOnce } from "../../scripts/lib/approvals.ts";
import { clip, expectSameTokens, loadUiStrings, norm, root, tokens } from "./text.ts";

const json = (p: string): any => JSON.parse(readFileSync(p, "utf8"));
const nl = (s: string): string => s.replace(/\r\n/g, "\n");

// ---------- expected side, from the raw capture ----------

export interface Part {
  key: string;
  text: string;
  links: Array<{ text: string; href: string }>;
}

/**
 * Small, independent Markdown-to-text rule set for what these screens use: headings, emphasis (with CommonMark's flanking rules,
 * so a stray "**" next to a word stays literal), links (never spanning a blank line; a "[" or "](" that does not form a link
 * stays literal), \-escapes and "1." lists (not inside a heading line). It is deliberately not the generator's parser (marked).
 */
export function plainOf(md: string): { text: string; links: Array<{ text: string; href: string }> } {
  const links: Array<{ text: string; href: string }> = [];
  const ESC = 0xe000;
  const OPEN = "\ue100"; // "[" of a real link
  const MID = "\ue101"; // "](url)" of a real link
  const esc = (t: string): string => t.replace(/\\([\\`*_{}[\]()#+\-.!|<>~"'])/g, (_m, c: string) => String.fromCharCode(ESC + c.charCodeAt(0)));
  const unesc = (t: string): string => t.replace(/[\ue000-\ue0ff]/g, (c) => String.fromCharCode(c.charCodeAt(0) - ESC));
  const isWs = (c: string): boolean => c === "" || /\s/.test(c);
  const isPunct = (c: string): boolean => c !== "" && (/[\p{P}\p{S}]/u.test(c) || (c >= "\ue000" && c <= "\ue1ff"));

  // links first (the URL part is replaced by a one-character marker, so it cannot confuse emphasis)
  const asLinks = esc(md).replace(/\[((?:(?!\n[ \t]*\n)[^\]])*)\]\(([^)\s]*)\)/g, (_m, text: string, url: string) => {
    links.push({ text: "", href: resolveLink(url) });
    return OPEN + text + MID;
  });

  // emphasis, one block at a time (a heading line is its own block; other lines run to the next blank line)
  const lines = asLinks.split("\n");
  const blocks: string[][] = [];
  let cur: string[] = [];
  for (const line of lines) {
    if (/^#/.test(line) || line.trim() === "") {
      if (cur.length) blocks.push(cur);
      cur = [];
      blocks.push([line]);
    } else cur.push(line);
  }
  if (cur.length) blocks.push(cur);
  const out: string[] = [];
  for (const block of blocks) {
    const heading = /^#/.test(block[0]!);
    let t = block
      .map((line) => (heading ? line.replace(/^#+ ?/, "") : line.replace(/^\d+\. /, "")))
      .join("\n");
    // delimiter runs of "*"
    const runs: Array<{ at: number; len: number; open: boolean; close: boolean }> = [];
    for (const m of t.matchAll(/\*+/g)) {
      const at = m.index!;
      const len = m[0].length;
      const before = t[at - 1] ?? "";
      const after = t[at + len] ?? "";
      const left = !isWs(after) && (!isPunct(after) || isWs(before) || isPunct(before));
      const right = !isWs(before) && (!isPunct(before) || isWs(after) || isPunct(after));
      runs.push({ at, len, open: left, close: right });
    }
    const removed = new Set<number>();
    const stack: Array<{ at: number; len: number; used: number }> = [];
    for (const r of runs) {
      let left = r.len;
      let usedFromStart = 0;
      if (r.close) {
        while (left > 0) {
          const oi = stack.length - 1;
          if (oi < 0) break;
          const o = stack[oi]!;
          const avail = o.len - o.used;
          if (avail <= 0) { stack.pop(); continue; }
          const use = avail >= 2 && left >= 2 ? 2 : 1;
          // the opener's innermost chars and the closer's outermost chars are consumed
          for (let k = 0; k < use; k++) {
            removed.add(o.at + o.len - o.used - 1 - k);
            removed.add(r.at + usedFromStart + k);
          }
          o.used += use;
          usedFromStart += use;
          left -= use;
          if (o.used >= o.len) stack.pop();
        }
      }
      if (r.open && left > 0) stack.push({ at: r.at + usedFromStart, len: left, used: 0 });
    }
    t = [...t].map((c, i) => (removed.has(i) ? "" : c)).join("");
    out.push(t);
  }
  let text = out.join("\n");
  // link text, per link in order (OPEN ... MID); then drop the markers
  let i = 0;
  text.replace(new RegExp(`${OPEN}([^${MID}]*)${MID}`, "g"), (_m, inner: string) => {
    links[i++]!.text = norm(unesc(inner.replace(new RegExp(`[${OPEN}${MID}]`, "g"), "")));
    return "";
  });
  text = text.replace(new RegExp(`[${OPEN}${MID}]`, "g"), "");
  return { text: unesc(text), links };
}

export function expectedScreens(folder: string, appKey: string): Map<string, Part[]> {
  const rawDir = join(root, "docs", folder, "raw");
  const approvals = approvedAppRows(loadApprovals(join(root, "docs", "owner-approvals.md"))).filter((r) => parseLocation(r.location, r.id).app === appKey);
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
  // Screens the rebuild adds have no raw block: their words are the approved `new:<app>:<screen>:...` rows, in row order
  // (field labels give the field order, choice rows the choice order). The body is a bold title line and a paragraph.
  const added = new Map<string, { title?: string; text?: string }>();
  const prefix = `new:${appKey}:`;
  for (const row of loadApprovals(join(root, "docs", "owner-approvals.md"))) {
    if (!row.location.startsWith(prefix) || !isApproved(row)) continue;
    const [sid, kind, a, b, c] = row.location.slice(prefix.length).split(":") as string[];
    if (!added.has(sid!)) {
      added.set(sid!, {});
      order.set(sid!, []);
    }
    const fieldOf = (v: string) => {
      let f = order.get(sid!)!.find((x) => x.v === v);
      if (!f) order.get(sid!)!.push((f = { v, choices: [], datatype: "" }));
      return f;
    };
    if (kind === "body") added.get(sid!)![a as "title" | "text"] = row.proposed;
    else if (kind === "field" && b === "label") {
      fieldOf(a!);
      raw.set(`${sid}:field:${a}:label`, row.proposed);
    } else if (kind === "choice" && c === "label") {
      fieldOf(a!).choices.push(b!);
      raw.set(`${sid}:choice:${a}:${b}:label`, row.proposed);
    } else throw new Error(`Approval row ${row.id}: unknown location of an added screen`);
  }
  for (const [sid, body] of added) raw.set(`${sid}:body`, `**${body.title}**\n\n\n${body.text}`);

  const out = new Map<string, Part[]>();
  for (const sid of [...Object.keys(index), ...added.keys()]) {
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

const BLOCK = new Set(["p", "div", "h1", "h2", "ol", "ul", "li", "br", "section", "fieldset", "legend", "label", "button", "form"]);

export function textOf($: cheerio.CheerioAPI, el: any): string {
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

export interface RenderedApp {
  content: AppContent;
  app: ReturnType<typeof makeApp>;
  prepared: ReturnType<typeof prepareApp>;
  expected: Map<string, Part[]>;
  renderScreen(sid: string, itemCount?: number): { $: cheerio.CheerioAPI; html: string };
}

export function loadRenderedApp(appKey: string, folder: string, def: AppDefinition): RenderedApp {
  const content = json(join(root, "content", "apps", `${appKey}.json`)) as AppContent;
  const app = makeApp(content, def);
  const prepared = prepareApp(content as never);
  return {
    content,
    app,
    prepared,
    expected: expectedScreens(folder, appKey),
    renderScreen(sid, itemCount = 2) {
      const screen = app.screenById[sid]!;
      const html = render(h(ScreenView, { app, screen, prepared: prepared.screens[sid]!, draft: {}, errors: {}, summary: null, itemCount }));
      return { $: cheerio.load(`<div id="r">${html}</div>`, { scriptingEnabled: false }), html };
    },
  };
}

/** Registers the per-screen text, link and "other visible string" assertions for every screen of the app. */
export async function describeScreens(r: RenderedApp, screenCount: number, label: string): Promise<void> {
  const ui = await loadUiStrings();
  const platform = new Set(Object.values(r.content.strings).map(norm));

  describe(`${label} screens render the captured text exactly (every field forced visible)`, () => {
    it(`covers all ${screenCount} screens`, () => {
      expect([...r.expected.keys()].sort()).toEqual(r.app.content.screens.map((s) => s.id).sort());
      expect(r.expected.size).toBe(screenCount);
    });

    for (const sid of [...r.expected.keys()].sort()) {
      describe(sid, () => {
        const parts = r.expected.get(sid)!;
        const { $ } = r.renderScreen(sid);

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
            const nb = (s: string): number => (s.match(/ /g) ?? []).length;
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

  describe(`${label} headings`, () => {
    it("every screen has at most one heading element, and it is an h1", () => {
      for (const s of r.app.content.screens) {
        const { $ } = r.renderScreen(s.id);
        expect($("h1,h2,h3,h4,h5,h6").length, s.id).toBeLessThanOrEqual(1);
        expect($("h2,h3,h4,h5,h6").length, s.id).toBe(0);
      }
    });
  });
}
