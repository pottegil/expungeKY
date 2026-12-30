// Page text fidelity: every text node of the captured WordPress pages must survive into
// content/site.json and content/pages/*.json exactly, in order (plus approved `page:` / `menu:` rows
// from docs/owner-approvals.md). The test parses the raw HTML itself and shares no extraction code with
// scripts/lib/pages (only the approvals table parser is reused).
//
// Normalisation (one rule, both sides): runs of ASCII whitespace [ \t\n\r\f] collapse to one space and
// a text node is trimmed of ASCII whitespace at its edges; U+00A0 and every other character are untouched.
// Block elements and <br> are word boundaries.
//
// Two owner-ordered changes are applied to the raw side first (rawDocument):
//   - approved `remove:page:` rows drop one FAQ accordion item each (question and answer), and nothing else may go;
//   - a heading whose whole content is a link to "#" loses the <a> tags, never its words (change requests CR-001, CR-002).
//
// What the raw side EXCLUDES, and why:
//   - <script>, <style>: code, not content (the FAQ page's tab-from-URL script, the form's honeypot CSS script).
//   - <noscript>: Elementor/WordPress boilerplate, EXCEPT the WPForms `.wpforms-error-noscript` message,
//     which is real text shown to users without JavaScript.
//   - The WPForms honeypot field (the field container named in the inline script that hides it with CSS,
//     `position:absolute`): a spam trap humans never see; its label is a scrambled mix of other labels.
//   - Everything outside `#content` and `#masthead`: the skip-link ("Skip to content", screen-reader-only
//     theme chrome before #page), the empty footer, and the <head>. Inside `#masthead` only the title,
//     tagline, CONTACT label and menu labels are collected; the second (mobile) copy of the header and the
//     duplicate hidden CONTACT `menu-link` are checked to be identical but not counted twice.
//   - Attribute values (alt, aria-labels, data-*) are not text nodes; the logo alt and the form's
//     "Sending..." label (a data attribute) are asserted separately.
//   - Accordion title anchors (`a.elementor-accordion-title`) carry no href: they are UI, so they never
//     appear in the link comparison (their text IS compared).

import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { describe, it, expect } from "vitest";
import { isApproved, loadApprovals } from "../scripts/lib/approvals.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(root, "docs", "02-wordpress-site", "raw-html");

const PAGES = [
  { slug: "home", file: "home.full.html", oldPath: "/", aliases: [] as string[] },
  { slug: "start-here", file: "start_here_4-29-26.full.html", oldPath: "/start_here_4-29-26/", aliases: ["start_here_4-29-26"] },
  { slug: "faq", file: "faq.full.html", oldPath: "/faq/", aliases: [] as string[] },
  { slug: "about", file: "about.full.html", oldPath: "/about/", aliases: [] as string[] },
  { slug: "contact", file: "contact.full.html", oldPath: "/contact/", aliases: [] as string[] },
];
const ALL_RAW_FILES = [...PAGES.map((p) => p.file), "contact-from-memo.full.html", "ufaqs_how-much-does-an-expungement-cost.full.html"];

// ---------- helpers ----------

interface Nd {
  type: string;
  name?: string;
  data?: string;
  children?: Nd[];
  attribs?: Record<string, string>;
  parent?: Nd | null;
}
const clip = (s: unknown): string => {
  const t = String(s);
  return JSON.stringify(t.length > 80 ? t.slice(0, 80) + "..." : t);
};
const collapseWs = (s: string): string => s.replace(/[ \t\n\r\f]+/g, " ");
const trimWs = (s: string): string => s.replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, "");
const hasTxt = (s: string): boolean => /[^ \t\n\r\f]/.test(s);
const tokens = (s: string): string[] => s.split(/[ \t\n\r\f]+/).filter((t) => t !== "");
const countOcc = (t: string, n: string): number => {
  let c = 0;
  for (let i = t.indexOf(n); i !== -1; i = t.indexOf(n, i + 1)) c++;
  return c;
};

const BLOCKS = new Set([
  "p", "div", "section", "article", "header", "footer", "main", "aside", "h1", "h2", "h3", "h4", "h5", "h6",
  "ul", "ol", "li", "blockquote", "form", "label", "button", "textarea", "noscript", "nav", "table", "tr", "td",
]);

type Item = { text: string } | "B";

/** Walk raw/fragment nodes in document order into text items and block boundaries. */
function walk(nodes: Nd[], out: Item[], skip: (n: Nd) => boolean): void {
  for (const n of nodes) {
    if (n.type === "text") {
      out.push({ text: collapseWs(n.data ?? "") });
    } else if (n.type === "tag" || n.type === "script" || n.type === "style") {
      if (n.type !== "tag" || skip(n)) continue;
      const nm = n.name ?? "";
      const boundary = BLOCKS.has(nm) || nm === "br";
      if (boundary) out.push("B");
      walk(n.children ?? [], out, skip);
      if (boundary) out.push("B");
    }
  }
}

const cls = (n: Nd): string[] => (n.attribs?.["class"] ?? "").split(/\s+/).filter(Boolean);

function skipRaw(honeypotIds: string[]): (n: Nd) => boolean {
  return (n) => {
    const nm = n.name ?? "";
    if (nm === "noscript") return !cls(n).includes("wpforms-error-noscript");
    if (nm === "style" || nm === "script") return true;
    return honeypotIds.includes(n.attribs?.["id"] ?? "");
  };
}

function honeypotIdsOf($: cheerio.CheerioAPI): string[] {
  const ids: string[] = [];
  $("#content script").each((_i, s) => {
    const src = $(s).text();
    for (const m of src.matchAll(/#(wpforms-\d+-field_\d+-container)\s*\{[^}]*position:\s*absolute/g)) ids.push(m[1]);
  });
  return ids;
}

function applyToItems(items: Item[], rows: Array<{ id: string; current: string; proposed: string; location: string }>): void {
  for (const r of rows) {
    const texts = items.filter((i): i is { text: string } => i !== "B");
    let n = 0;
    for (const t of texts) n += countOcc(t.text, r.current);
    if (r.current === "" || n !== 1) throw new Error(`Approval ${r.id}: current text found ${n} times: ${clip(r.current)}`);
    for (const t of texts) {
      const i = t.text.indexOf(r.current);
      if (i >= 0) {
        t.text = t.text.slice(0, i) + r.proposed + t.text.slice(i + r.current.length);
        break;
      }
    }
  }
}

function streamOf(items: Item[]): string {
  return items.map((i) => (i === "B" ? " " : i.text)).join("");
}

/** Compare two item lists: exact token sequence, then each raw text node found in order in the output. */
function compareItems(label: string, raw: Item[], got: Item[]): void {
  const rs = streamOf(raw);
  const gs = streamOf(got);
  const rt = tokens(rs);
  const gt = tokens(gs);
  const n = Math.min(rt.length, gt.length);
  for (let i = 0; i < n; i++) {
    if (rt[i] !== gt[i]) {
      throw new Error(`${label}: word ${i + 1} differs: expected ${clip(rt[i])}, got ${clip(gt[i])}`);
    }
  }
  if (rt.length !== gt.length) {
    throw new Error(`${label}: expected ${rt.length} words, got ${gt.length} (first extra: ${clip((rt.length > gt.length ? rt : gt)[n])})`);
  }
  // Character-level, per text node: each raw node must occur verbatim, in order, in the output.
  let cursor = 0;
  let nodeNo = 0;
  for (const it of raw) {
    if (it === "B" || !hasTxt(it.text)) continue;
    nodeNo++;
    const t = trimWs(it.text);
    const at = gs.indexOf(t, cursor);
    if (at < 0) throw new Error(`${label}: text node #${nodeNo} not found in order: ${clip(t)}`);
    cursor = at + t.length;
  }
  const nb = (s: string): number => (s.match(/ /g) ?? []).length;
  expect(nb(gs), `${label}: NBSP count`).toBe(nb(rs));
  expect(tokens(gs).join(" "), `${label}: joined text`).toBe(tokens(rs).join(" "));
}

// ---------- approvals ----------

const approved = loadApprovals(join(root, "docs", "owner-approvals.md")).filter((r) => isApproved(r));
const pageRows = (p: (typeof PAGES)[number]) =>
  approved.filter((r) => r.location.startsWith("page:") && [p.slug, ...p.aliases].includes(r.location.slice(5).trim()));
const menuRows = approved.filter((r) => r.location.startsWith("menu:"));

// ---------- owner-ordered changes to the raw side ----------

const removeRows = approved.filter((r) => r.location.startsWith("remove:page:"));

/** The captured document of a page with approved removals and dead heading links dealt with; counts of each are returned. */
function rawDocument(p: (typeof PAGES)[number]): { $: cheerio.CheerioAPI; removed: string[]; unlinked: string[] } {
  const $ = cheerio.load(readFileSync(join(RAW, p.file), "utf8"));
  const removed: string[] = [];
  for (const r of removeRows.filter((x) => x.location.startsWith(`remove:page:${p.slug}:`))) {
    const hits = $("#content .elementor-accordion-item")
      .toArray()
      .filter((el) => trimWs(collapseWs($(el).find("a.elementor-accordion-title").text())) === r.current);
    if (hits.length !== 1) throw new Error(`Approval ${r.id}: removal target found ${hits.length} times: ${clip(r.current)}`);
    // the row also quotes the answer that goes with the question
    const answer = /`([^`]*)`/.exec(r.proposed)?.[1];
    expect(trimWs(collapseWs($(hits[0]).find(".elementor-tab-content").text())), `${r.id}: removed answer`).toBe(answer);
    $(hits[0]).remove();
    removed.push(r.id);
  }
  const unlinked: string[] = [];
  $("#content").find("h1,h2,h3,h4,h5,h6").each((_i, h) => {
    const kids = $(h).contents().toArray().filter((n) => !(n.type === "text" && !hasTxt(n.data)));
    if (kids.length !== 1 || !$(kids[0] as never).is('a[href="#"]')) return;
    unlinked.push(trimWs(collapseWs($(h).text())));
    const a = $(kids[0] as never);
    a.replaceWith(a.contents());
  });
  return { $, removed, unlinked };
}

// ---------- output side ----------

const readJson = (p: string): any => JSON.parse(readFileSync(p, "utf8"));
const site = readJson(join(root, "content", "site.json"));

function frag(html: string): Nd[] {
  return (cheerio.load(html, null, false).root()[0] as unknown as Nd).children ?? [];
}

const ALLOWED_TAGS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "a", "strong", "b", "em", "i", "u", "br", "blockquote", "sup", "sub", "span"]);

/** Output items for a section, in source order (panels: heading, button, body as in the source layout). */
function sectionParts(s: any): Array<{ html?: string; plain?: string; link?: { href: string; text: string } }> {
  switch (s.kind) {
    case "richtext":
    case "heading":
    case "banner":
      return [{ html: s.html }];
    case "button":
      return [{ plain: s.label ?? undefined, link: { href: s.href, text: s.label ?? "" } }];
    case "panel":
      return [
        { html: s.heading.html },
        { plain: s.button.label ?? undefined, link: { href: s.button.href, text: s.button.label ?? "" } },
        { html: s.body },
      ];
    case "faq":
      return s.items.flatMap((i: any) => [{ html: i.questionHtml }, { html: i.answerHtml }]);
    case "form": {
      const parts: Array<{ plain?: string }> = [{ plain: s.noJsMessage }];
      for (const f of s.fields) {
        parts.push({ plain: f.label });
        if (f.requiredMarker) parts.push({ plain: f.requiredMarker });
      }
      parts.push({ plain: s.submitLabel });
      return parts;
    }
    default:
      throw new Error(`Unknown section kind ${String(s.kind)}`);
  }
}

function outputItems(page: any): Item[] {
  const items: Item[] = [];
  for (const s of page.sections) {
    for (const p of sectionParts(s)) {
      if (p.html !== undefined) walk(frag(p.html), items, () => false);
      else if (p.plain !== undefined) items.push("B", { text: collapseWs(p.plain) }, "B");
      items.push("B");
    }
  }
  return items;
}

interface Link {
  href: string;
  text: string;
}
function linksOfNodes(nodes: Nd[], skip: (n: Nd) => boolean, out: Link[]): void {
  for (const n of nodes) {
    if (n.type !== "tag" || skip(n)) continue;
    if (n.name === "a" && n.attribs?.["href"] !== undefined) {
      const items: Item[] = [];
      walk(n.children ?? [], items, skip);
      out.push({ href: n.attribs["href"], text: trimWs(collapseWs(items.map((i) => (i === "B" ? " " : i.text)).join(""))) });
    }
    linksOfNodes(n.children ?? [], skip, out);
  }
}

// ---------- emphasis ----------

interface Emph {
  bold: number;
  italic: number;
  underline: number;
  colour: number;
}

function styleEmph(style: string | undefined, isA: boolean): Emph {
  const e: Emph = { bold: 0, italic: 0, underline: 0, colour: 0 };
  if (!style) return e;
  for (const d of style.split(";")) {
    const i = d.indexOf(":");
    if (i < 0) continue;
    const p = d.slice(0, i).trim().toLowerCase();
    const v = d.slice(i + 1).trim().toLowerCase();
    if ((p === "text-decoration" || p === "text-decoration-line") && v.includes("underline") && !isA) e.underline++;
    if (p === "font-weight" && (v === "bold" || v === "bolder" || Number(v) >= 600)) e.bold++;
    if (p === "font-style" && (v === "italic" || v === "oblique")) e.italic++;
    if (p === "color" && !isA) {
      const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(v);
      if (m) {
        const c = [m[1], m[2], m[3]].map((x) => parseInt(x, 16));
        if (Math.max(...c) - Math.min(...c) > 48) e.colour++;
      }
    }
  }
  return e;
}

function textOfNode(n: Nd): string {
  if (n.type === "text") return n.data ?? "";
  if (n.type !== "tag") return "";
  return (n.children ?? []).map(textOfNode).join("");
}

function countEmph(nodes: Nd[], skip: (n: Nd) => boolean, e: Emph, fromOutput: boolean): void {
  for (const n of nodes) {
    if (n.type !== "tag" || skip(n)) continue;
    const nm = n.name ?? "";
    if (hasTxt(textOfNode(n))) {
      if (nm === "strong" || nm === "b") e.bold++;
      if (nm === "em" || nm === "i") e.italic++;
      if (nm === "u") e.underline++;
      if (fromOutput) {
        if (nm === "span" && n.attribs?.["data-color"]) e.colour++;
      } else {
        const s = styleEmph(n.attribs?.["style"], nm === "a");
        e.bold += s.bold;
        e.italic += s.italic;
        e.underline += s.underline;
        e.colour += s.colour;
      }
    }
    countEmph(n.children ?? [], skip, e, fromOutput);
  }
}

/** <br> that has text before and after it inside its nearest block element. */
function countInnerBrs(nodes: Nd[], skip: (n: Nd) => boolean): number {
  let total = 0;
  const visitBlock = (block: Nd): void => {
    const ev: Array<"t" | "br"> = [];
    const scan = (ns: Nd[]): void => {
      for (const n of ns) {
        if (n.type === "text") {
          if (hasTxt(n.data ?? "")) ev.push("t");
        } else if (n.type === "tag" && !skip(n)) {
          if (n.name === "br") ev.push("br");
          else if (BLOCKS.has(n.name ?? "")) visitBlock(n);
          else scan(n.children ?? []);
        }
      }
    };
    scan(block.children ?? []);
    ev.forEach((x, i) => {
      if (x === "br" && ev.slice(0, i).includes("t") && ev.slice(i + 1).includes("t")) total++;
    });
  };
  visitBlock({ type: "tag", name: "div", children: nodes });
  return total;
}

// ---------- header ----------

interface RawMenu {
  label: string;
  href: string | null;
  depth: number;
}
function rawMenu($: cheerio.CheerioAPI, container: string): RawMenu[] {
  const out: RawMenu[] = [];
  const rec = (ul: Nd, depth: number, path: string[]): void => {
    for (const li of (ul.children ?? []).filter((c) => c.type === "tag" && c.name === "li")) {
      const a = (li.children ?? []).find((c) => c.type === "tag" && c.name === "a") as Nd;
      const label = trimWs(collapseWs($(a as never).find(".menu-text").text()));
      const href = a.attribs?.["href"] ?? "";
      out.push({ label, href: href === "#" ? null : href, depth });
      const sub = (li.children ?? []).find((c) => c.type === "tag" && c.name === "ul");
      if (sub) rec(sub, depth + 1, [...path, label]);
    }
  };
  rec($(`${container} ul.main-header-menu`)[0] as unknown as Nd, 0, []);
  return out;
}

function siteMenu(menu: any[], depth: number, out: RawMenu[]): RawMenu[] {
  for (const m of menu) {
    out.push({ label: m.label, href: m.href, depth });
    siteMenu(m.children, depth + 1, out);
  }
  return out;
}

// ---------- tests ----------

describe("site.json header", () => {
  const menuFromSite = siteMenu(site.menu, 0, []);
  for (const file of ALL_RAW_FILES) {
    it(`matches the header of ${file}`, () => {
      const $ = cheerio.load(readFileSync(join(RAW, file), "utf8"));
      const d = "#ast-desktop-header";
      const m = "#ast-mobile-header";
      const text = (sel: string, c: string): string => trimWs(collapseWs($(`${c} ${sel}`).first().text()));
      const menuD = rawMenu($, d);
      // approved menu: rows applied to labels (path suffix match, exactly one item)
      const labelled = menuD.map((x) => ({ ...x }));
      for (const r of menuRows) {
        const hits = labelled.filter((x) => x.label === r.location.slice(5).split(">").pop()!.trim());
        if (hits.length !== 1 || countOcc(hits[0].label, r.current) !== 1) throw new Error(`menu row ${r.id} does not match exactly one label`);
        hits[0].label = hits[0].label.replace(r.current, r.proposed);
      }
      const rawHeader: Item[] = [
        "B", { text: text(".site-title a", d) }, "B", { text: text(".site-description", d) }, "B",
        { text: text(".ast-custom-button", d) }, "B", ...labelled.flatMap((x) => ["B" as const, { text: x.label }]),
      ];
      const gotHeader: Item[] = [
        "B", { text: site.siteTitle }, "B", { text: site.tagline }, "B", { text: site.contactButton.label }, "B",
        ...menuFromSite.flatMap((x) => ["B" as const, { text: x.label }]),
      ];
      compareItems(`${file} header`, rawHeader, gotHeader);
      expect(menuFromSite.map((x) => `${x.depth}|${x.href}`), `${file}: menu hrefs/depth`).toEqual(menuD.map((x) => `${x.depth}|${x.href}`));
      // mobile copy identical to desktop copy
      expect(rawMenu($, m), `${file}: mobile menu`).toEqual(menuD);
      expect(text(".site-title a", m)).toBe(text(".site-title a", d));
      expect(text(".site-description", m)).toBe(text(".site-description", d));
      expect($(`${d} .ast-custom-button-link`).attr("href")).toBe(site.contactButton.href);
      expect($(`${m} .ast-custom-button-link`).attr("href")).toBe(site.contactButton.href);
      expect($(`${d} .site-title a`).attr("href")).toBe(site.homeHref);
      const img = $(`${d} img.custom-logo`);
      expect(img.attr("alt")).toBe(site.logo.alt);
      expect(img.attr("src")).toBe(site.logo.displaySrc);
      expect(site.logo.src).toBe(site.logo.displaySrc.replace(/-\d+x\d+(\.\w+)$/, "$1"));
    });
  }
});

describe("page content", () => {
  for (const p of PAGES) {
    describe(p.slug, () => {
      const page = readJson(join(root, "content", "pages", `${p.slug}.json`));
      const { $, removed, unlinked } = rawDocument(p);
      const content = $("#content")[0] as unknown as Nd;
      const skip = skipRaw(honeypotIdsOf($));

      it("has the recorded identity", () => {
        expect(page.slug).toBe(p.slug);
        expect(page.oldPath).toBe(p.oldPath);
        expect(page.documentTitle).toBe($("title").first().text());
        expect(Object.keys(page)).toEqual(["slug", "oldPath", "title", "documentTitle", "sections"]);
      });

      it("reproduces every text node, in order", () => {
        const raw: Item[] = [];
        walk([content], raw, skip);
        applyToItems(raw, pageRows(p));
        compareItems(p.slug, raw, outputItems(page));
      });

      it("keeps every link with identical href and anchor text, in order", () => {
        const rawLinks: Link[] = [];
        linksOfNodes([content], skip, rawLinks);
        const got: Link[] = [];
        const rowsApplied = pageRows(p).length > 0;
        for (const s of page.sections) {
          for (const part of sectionParts(s)) {
            if (part.link) got.push(part.link);
            if (part.html !== undefined) linksOfNodes(frag(part.html), () => false, got);
          }
        }
        expect(got.length, `${p.slug}: link count`).toBe(rawLinks.length);
        rawLinks.forEach((l, i) => {
          if (l.href !== got[i].href) throw new Error(`${p.slug}: link ${i + 1} href differs: ${clip(l.href)} vs ${clip(got[i].href)}`);
          if (!rowsApplied && l.text !== got[i].text) throw new Error(`${p.slug}: link ${i + 1} text differs: ${clip(l.text)} vs ${clip(got[i].text)}`);
        });
      });

      it("keeps bold, italic, underline and colour runs and inner line breaks", () => {
        const re: Emph = { bold: 0, italic: 0, underline: 0, colour: 0 };
        countEmph([content], skip, re, false);
        const ge: Emph = { bold: 0, italic: 0, underline: 0, colour: 0 };
        let brOut = 0;
        for (const s of page.sections) {
          for (const part of sectionParts(s)) {
            if (part.html === undefined) continue;
            countEmph(frag(part.html), () => false, ge, true);
            brOut += countInnerBrs(frag(part.html), () => false);
          }
        }
        expect(ge, `${p.slug}: emphasis runs`).toEqual(re);
        expect(brOut, `${p.slug}: line breaks`).toBe(countInnerBrs([content], skip));
      });

      it("html fragments only use the allowed tags and attributes", () => {
        const check = (nodes: Nd[], where: string): void => {
          for (const n of nodes) {
            if (n.type !== "tag") continue;
            const nm = n.name ?? "";
            if (!ALLOWED_TAGS.has(nm)) throw new Error(`${where}: tag <${nm}> not allowed`);
            const keys = Object.keys(n.attribs ?? {});
            const okKeys = nm === "a" ? ["href"] : nm === "span" ? ["data-color"] : [];
            if (keys.some((k) => !okKeys.includes(k))) throw new Error(`${where}: <${nm}> has attributes ${keys.join(",")}`);
            if (nm === "span" && !/^#[0-9a-f]{6}$/.test(n.attribs?.["data-color"] ?? "")) throw new Error(`${where}: bad span`);
            check(n.children ?? [], where);
          }
        };
        for (const s of page.sections) for (const part of sectionParts(s)) if (part.html !== undefined) check(frag(part.html), p.slug);
        expect(JSON.stringify(page)).not.toContain("&nbsp;");
      });

      if (p.slug === "faq") {
        it("has the 24 questions Q1..Q24 with their captured positions and anchors; only Q0 is removed, by an approved row", () => {
          const faq = page.sections.find((s: any) => s.kind === "faq");
          expect(removed).toEqual(["R01"]);
          expect(faq.items.length).toBe(24);
          expect(faq.items.map((i: any) => i.index)).toEqual([...Array(25).keys()].slice(1));
          expect($(".elementor-accordion-item").length).toBe(24);
          expect(faq.items.map((i: any) => i.anchor)).toEqual(
            $(".elementor-accordion-item").toArray().map((el) => $(el).find("a.elementor-accordion-title span[id]").first().attr("id") ?? null),
          );
        });
      }

      if (p.slug === "contact") {
        it("describes the form: 3 visible fields, no honeypot, button labels", () => {
          const f = page.sections.find((s: any) => s.kind === "form");
          expect(f.fields.length).toBe(3);
          expect(f.fields.map((x: any) => [x.type, x.required, x.requiredMarker])).toEqual([
            ["text", true, "*"], ["email", false, null], ["textarea", true, "*"],
          ]);
          const sub = $("button.wpforms-submit");
          expect(f.sendingLabel).toBe(sub.attr("data-alt-text"));
          expect(f.submitLabel).toBe(sub.attr("data-submit-text"));
          const names = $(".wpforms-field input, .wpforms-field textarea").map((_i, e) => $(e).attr("name")).get();
          expect(names.length).toBe(4); // 3 real + honeypot
          for (const fld of f.fields) expect(names).toContain(fld.name);
        });
      }

      it("has no heading that is only a link to '#'", () => {
        expect(JSON.stringify(page)).not.toContain('href=\\"#\\"');
        expect(unlinked).toEqual(
          p.slug === "home"
            ? [
                "Expunge a Criminal Conviction in Kentucky",
                "Does Your Case Qualify for an Expungement?",
                "Create a completed Expungement Petition ready to File",
              ]
            : [],
        );
      });

      if (p.slug === "home") {
        it("records three panels with their source layout positions", () => {
          const panels = page.sections.filter((s: any) => s.kind === "panel");
          expect(panels.map((x: any) => x.position)).toEqual([
            { row: 2, column: 1, columns: 2 }, { row: 2, column: 2, columns: 2 }, { row: 3, column: 1, columns: 1 },
          ]);
        });
      }
    });
  }
});

describe("reproducibility", () => {
  it("regenerating into a temp dir is byte-identical to the committed files", () => {
    const tmp = mkdtempSync(join(tmpdir(), "pages-"));
    try {
      execFileSync(process.execPath, [join(root, "scripts", "generate-pages.ts"), "--out", tmp], { cwd: root, stdio: "pipe" });
      const rel = ["site.json", ...PAGES.map((p) => join("pages", `${p.slug}.json`))];
      for (const f of rel) {
        const a = readFileSync(join(tmp, f));
        const b = readFileSync(join(root, "content", f));
        if (!a.equals(b)) throw new Error(`${f}: regenerated output differs from committed file`);
        expect(a.toString("utf8").endsWith("}\n")).toBe(true);
      }
      expect(readdirSync(join(root, "content", "pages")).sort()).toEqual(readdirSync(join(tmp, "pages")).sort());
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
