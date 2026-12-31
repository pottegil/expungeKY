// Builds content/pages/<slug>.json and content/site.json from the captured WordPress HTML.

import { join } from "node:path";
import {
  childElements,
  classList,
  collapse,
  descendants,
  hasClass,
  hasText,
  isElement,
  isText,
  loadDoc,
  rawText,
  removeNode,
  textNodes,
  trimAscii,
} from "./dom.ts";
import type { Doc, Element } from "./dom.ts";
import { blocksHtml, bump, inlineHtml } from "./sanitize.ts";
import type { Stats } from "./sanitize.ts";
import { extractHeader, findMenuItem } from "./header.ts";
import type { MenuItem, SiteHeader } from "./header.ts";
import { isApproved } from "../approvals.ts";
import type { ApprovalRow } from "../approvals.ts";

export interface PageConfig {
  slug: string;
  file: string;
  oldPath: string;
  aliases: string[]; // extra names accepted after `page:` in owner-approvals.md
}

export const PAGES: PageConfig[] = [
  { slug: "home", file: "home.full.html", oldPath: "/", aliases: [] },
  { slug: "start-here", file: "start_here_4-29-26.full.html", oldPath: "/start_here_4-29-26/", aliases: ["start_here_4-29-26"] },
  { slug: "faq", file: "faq.full.html", oldPath: "/faq/", aliases: [] },
  { slug: "about", file: "about.full.html", oldPath: "/about/", aliases: [] },
  { slug: "contact", file: "contact.full.html", oldPath: "/contact/", aliases: [] },
];

/** Pages that are redirect-only; parsed only to verify the shared header. */
export const HEADER_ONLY_FILES = ["contact-from-memo.full.html", "ufaqs_how-much-does-an-expungement-cost.full.html"];

export type Section = Record<string, unknown> & { kind: string };

interface Layout {
  row: number;
  column: number;
  columns: number;
}

interface WidgetOut {
  type: string;
  layout: Layout;
  section: Section | null;
  headingTag?: string;
  headingSize?: string;
}

const plain = (el: Element): string => trimAscii(collapse(rawText(el)));

function onlyChild(el: Element, pred: (e: Element) => boolean, what: string): Element {
  const found = descendants(el).filter(pred);
  if (found.length !== 1) throw new Error(`Expected exactly 1 ${what}, found ${found.length}`);
  return found[0];
}

// ---------- dead heading links ----------

// Rule (change requests CR-001, CR-002): a heading whose WHOLE content is a link to "#" becomes plain text. The old theme
// wrapped some headings in such a link; it leads nowhere. Only the <a> tags are removed: the words stay as captured. A link
// that is only part of a heading, or that points anywhere else, is left alone.
const DEAD_LINK = String.raw`<a href="#">((?:(?!<\/a>)[\s\S])*)<\/a>`;
const WHOLE_DEAD_LINK = new RegExp(`^${DEAD_LINK}$`);
const DEAD_LINK_HEADING = new RegExp(`(<(h[1-6])>)${DEAD_LINK}(<\\/\\2>)`, "g");

/** For the inner HTML of a heading. */
export const unlinkDeadHeading = (inner: string): string => inner.replace(WHOLE_DEAD_LINK, "$1");
/** For block HTML that may contain heading elements. */
export const unlinkDeadHeadings = (html: string): string => html.replace(DEAD_LINK_HEADING, "$1$3$4");

// ---------- widgets ----------

function layoutOf(widget: Element, root: Element): Layout {
  let row = 0;
  let col: Element | null = null;
  let n: Element | null = widget;
  while (n && n !== root) {
    if (!col && hasClass(n, "elementor-column")) col = n;
    if (n.parent === root) row = childElements(root).indexOf(n) + 1;
    n = n.parent as Element | null;
  }
  let column = 1;
  let columns = 1;
  if (col) {
    const sibs = childElements(col.parent as Element).filter((c) => hasClass(c, "elementor-column"));
    column = sibs.indexOf(col) + 1;
    columns = sibs.length;
  }
  return { row, column, columns };
}

function widgetsOf(root: Element): Element[] {
  const out: Element[] = [];
  const walk = (el: Element): void => {
    for (const c of childElements(el)) {
      if (c.attribs["data-widget_type"] !== undefined) out.push(c);
      else walk(c);
    }
  };
  walk(root);
  return out;
}

function widgetContainer(w: Element): Element {
  const c = childElements(w).find((e) => hasClass(e, "elementor-widget-container"));
  if (!c) throw new Error("Widget without .elementor-widget-container");
  return c;
}

function buildButton(w: Element): Section {
  const a = onlyChild(w, (e) => e.name === "a" && hasClass(e, "elementor-button"), "button link");
  const href = a.attribs["href"];
  if (href === undefined) throw new Error("Button without href");
  const textEl = descendants(a).filter((e) => hasClass(e, "elementor-button-text"));
  const label = textEl.length === 1 ? trimAscii(collapse(rawText(textEl[0]))) : null;
  if (textEl.length > 1) throw new Error("Button with several text spans");
  if (label === null && hasText(rawText(a))) throw new Error("Button has text outside .elementor-button-text");
  const icons = descendants(a).filter((e) => e.name === "i");
  const out: Section = { kind: "button", label, href };
  if (icons.length === 1) out.icon = classList(icons[0]).join(" ");
  else if (icons.length > 1) throw new Error("Button with several icons");
  return out;
}

function buildFaq(w: Element, st: Stats): Section {
  const items = descendants(w).filter((e) => hasClass(e, "elementor-accordion-item"));
  const out = items.map((item, index) => {
    const titleA = onlyChild(item, (e) => e.name === "a" && hasClass(e, "elementor-accordion-title"), "accordion title");
    const content = onlyChild(item, (e) => hasClass(e, "elementor-tab-content"), "accordion content");
    const anchors = descendants(titleA).filter((e) => e.name === "span" && e.attribs["id"] !== undefined && !hasText(rawText(e)));
    return {
      index,
      anchor: anchors.length ? anchors[0].attribs["id"] : null,
      questionHtml: inlineHtml(titleA, st),
      answerHtml: blocksHtml(content, st),
    };
  });
  return { kind: "faq", items: out };
}

function findHoneypotIds(root: Element): string[] {
  const ids: string[] = [];
  for (const s of descendants(root).filter((e) => e.type === "script")) {
    const src = s.children.map((c) => (isText(c) ? c.data : "")).join("");
    for (const m of src.matchAll(/#(wpforms-\d+-field_\d+-container)\s*\{[^}]*position:\s*absolute/g)) ids.push(m[1]);
  }
  return ids;
}

function buildForm(w: Element): Section {
  const form = onlyChild(w, (e) => e.name === "form", "form");
  const noscript = onlyChild(form, (e) => e.name === "noscript" && hasClass(e, "wpforms-error-noscript"), "no-JS message");
  const fields = descendants(form)
    .filter((e) => hasClass(e, "wpforms-field") && e.name === "div")
    .map((f) => {
      const label = onlyChild(f, (e) => e.name === "label", "field label");
      const markers = descendants(label).filter((e) => hasClass(e, "wpforms-required-label"));
      if (markers.length > 1) throw new Error("Several required markers");
      const labelText = trimAscii(
        collapse(
          label.children
            .filter((c) => !(isElement(c) && markers.includes(c)))
            .map((c) => rawText(c))
            .join(""),
        ),
      );
      const ctl = onlyChild(f, (e) => e.name === "input" || e.name === "textarea", "form control");
      const required = ctl.attribs["required"] !== undefined;
      if (required !== (markers.length === 1)) throw new Error("Required marker and required attribute disagree");
      const type = ctl.name === "textarea" ? "textarea" : ctl.attribs["type"];
      return {
        name: ctl.attribs["name"],
        type,
        required,
        label: labelText,
        requiredMarker: markers.length ? plain(markers[0]) : null,
      };
    });
  const submit = onlyChild(form, (e) => e.name === "button" && e.attribs["type"] === "submit", "submit button");
  const submitLabel = plain(submit);
  if (submit.attribs["data-submit-text"] !== submitLabel) throw new Error("Submit label differs from data-submit-text");
  return {
    kind: "form",
    fields,
    submitLabel,
    sendingLabel: submit.attribs["data-alt-text"],
    noJsMessage: plain(noscript),
  };
}

function buildWidget(w: Element, root: Element, st: Stats): WidgetOut {
  const type = w.attribs["data-widget_type"];
  const layout = layoutOf(w, root);
  const container = widgetContainer(w);
  const base: WidgetOut = { type, layout, section: null };
  switch (type) {
    case "spacer.default":
      if (hasText(rawText(w))) throw new Error("Spacer with text");
      bump(st, "skipped spacer widgets");
      return base;
    case "html.default": {
      const nonScript = descendants(container).filter((e) => e.type !== "script" && e.name !== "script");
      if (nonScript.length || textNodes(container).some((t) => hasText(t.data))) throw new Error("html widget has visible content");
      bump(st, "skipped html (script-only) widgets");
      return base;
    }
    case "heading.default": {
      const h = childElements(container).filter((e) => /^h[1-6]$/.test(e.name));
      if (h.length !== 1 || childElements(container).length !== 1) throw new Error("Heading widget shape unexpected");
      base.headingTag = h[0].name;
      base.headingSize = classList(h[0]).find((c) => c.startsWith("elementor-size-"));
      base.section = { kind: "heading", level: Number(h[0].name[1]), html: unlinkDeadHeading(inlineHtml(h[0], st)) };
      return base;
    }
    case "text-editor.default": {
      const html = unlinkDeadHeadings(blocksHtml(container, st));
      if (html === "") {
        bump(st, "skipped empty text-editor widgets");
        return base;
      }
      base.section = { kind: "richtext", html };
      return base;
    }
    case "button.default":
      base.section = buildButton(w);
      return base;
    case "accordion.default":
      base.section = buildFaq(w, st);
      return base;
    case "wpforms.default":
      base.section = buildForm(w);
      return base;
    default:
      throw new Error(`Unsupported widget type ${type}`);
  }
}

// ---------- approvals ----------

function countOccurrences(text: string, needle: string): number {
  let n = 0;
  for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + 1)) n++;
  return n;
}

/** Replace exactly one occurrence of `current` across all (collapsed) text nodes; throw otherwise. */
function replaceInTextNodes(nodes: Array<{ data: string }>, current: string, proposed: string, where: string): void {
  if (current === "") throw new Error(`${where}: Current text is empty`);
  let total = 0;
  for (const n of nodes) total += countOccurrences(collapse(n.data), current);
  if (total !== 1) throw new Error(`${where}: Current text found ${total} times (need exactly 1): ${JSON.stringify(current.slice(0, 80))}`);
  for (const n of nodes) {
    const c = collapse(n.data);
    const i = c.indexOf(current);
    if (i >= 0) {
      n.data = c.slice(0, i) + proposed + c.slice(i + current.length);
      return;
    }
  }
}

function pageSlugFor(spec: string): string | null {
  for (const p of PAGES) if (p.slug === spec || p.aliases.includes(spec)) return p.slug;
  return null;
}

export function validateApprovalRows(rows: ApprovalRow[]): void {
  for (const r of rows.filter((r) => isApproved(r) && r.location.startsWith("page:"))) {
    const spec = r.location.slice("page:".length).trim();
    if (!pageSlugFor(spec)) throw new Error(`Approval row ${r.id}: unknown page ${JSON.stringify(spec.slice(0, 40))}`);
  }
  for (const r of rows.filter((r) => isApproved(r) && r.location.startsWith("remove:"))) removalFor(r);
}

// ---------- removals ----------

// Approved `remove:page:<page>:<id>` rows: captured content that is no longer shown. The only target understood so far is a
// FAQ accordion item, named by its question: <id> is the leading "Qn" and Current text is the whole captured question. Anything
// that does not match exactly one item is a hard error.
const REMOVE_PAGE = /^remove:page:([a-z0-9_-]+):(Q\d+)$/;

function removalFor(r: ApprovalRow): { slug: string; id: string } {
  const m = REMOVE_PAGE.exec(r.location);
  const slug = m ? pageSlugFor(m[1]) : null;
  if (!m || !slug) throw new Error(`Approval row ${r.id}: unknown removal location ${JSON.stringify(r.location.slice(0, 60))}`);
  return { slug, id: m[2] };
}

function applyRemovals(slug: string, sections: Section[], rows: ApprovalRow[]): string[] {
  const applied: string[] = [];
  for (const r of rows.filter((r) => isApproved(r) && r.location.startsWith("remove:"))) {
    const target = removalFor(r);
    if (target.slug !== slug) continue;
    const hits: Array<{ items: unknown[]; at: number }> = [];
    for (const s of sections) {
      if (s.kind !== "faq") continue;
      const items = s["items"] as Array<{ questionHtml: string }>;
      items.forEach((it, at) => {
        const q = plainFromHtml(it.questionHtml);
        if (q === r.current && new RegExp(`^${target.id}(?!\\d)`).test(q)) hits.push({ items, at });
      });
    }
    if (hits.length !== 1) throw new Error(`Approval row ${r.id}: removal target found ${hits.length} times (need exactly 1): ${JSON.stringify(r.current.slice(0, 80))}`);
    hits[0].items.splice(hits[0].at, 1);
    applied.push(r.id);
  }
  return applied;
}

// ---------- pages ----------

function plainFromHtml(html: string): string {
  return trimAscii(
    collapse(
      html
        .replace(/<br>/g, " ")
        .replace(/<[^>]+>/g, "")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&"),
    ),
  );
}

export interface PageResult {
  json: Record<string, unknown>;
  stats: Stats;
  applied: string[];
}

function composeHome(ws: WidgetOut[]): Section[] {
  const out: Section[] = [];
  const panelParts = new Map<string, WidgetOut[]>();
  for (const w of ws) {
    if (!w.section) continue;
    if (w.layout.row === 1) {
      if (w.section.kind === "heading" && w.headingTag === "h2") out.push({ kind: "banner", html: w.section.html });
      else out.push(w.section);
      continue;
    }
    const key = `${w.layout.row}/${w.layout.column}`;
    let parts = panelParts.get(key);
    if (!parts) {
      parts = [];
      panelParts.set(key, parts);
      const idx = out.length;
      out.push({ kind: "panel", __key: key, __idx: idx });
    }
    parts.push(w);
  }
  for (const s of out) {
    if (s.kind !== "panel") continue;
    const parts = panelParts.get(s.__key as string) as WidgetOut[];
    const kinds = parts.map((p) => (p.section as Section).kind).join(",");
    if (kinds !== "heading,button,richtext") throw new Error(`Home panel ${String(s.__key)}: unexpected parts ${kinds}`);
    const [h, b, t] = parts.map((p) => p.section as Section);
    delete s.__key;
    delete s.__idx;
    s["position"] = { row: parts[0].layout.row, column: parts[0].layout.column, columns: parts[0].layout.columns };
    s["heading"] = { level: h.level, html: h.html };
    s["body"] = t.html;
    const { kind: _k, ...button } = b;
    s["button"] = button;
  }
  return out;
}

export function buildPage(cfg: PageConfig, rawDir: string, rows: ApprovalRow[]): PageResult {
  const stats: Stats = {};
  const applied: string[] = [];
  const $: Doc = loadDoc(join(rawDir, cfg.file));
  const contentRoots = $("#content > .ast-container > .elementor").toArray() as Element[];
  if (contentRoots.length !== 1) throw new Error(`${cfg.file}: expected one Elementor root, found ${contentRoots.length}`);
  const root = contentRoots[0];
  const documentTitle = $("title").first().text();

  // The WPForms honeypot is hidden by an inline script's CSS; remove it so it never counts as page text.
  for (const id of findHoneypotIds(root)) {
    const hp = descendants(root).find((e) => e.attribs["id"] === id);
    if (!hp) throw new Error(`${cfg.file}: honeypot ${id} not found`);
    removeNode(hp);
    bump(stats, "removed honeypot field");
  }

  for (const r of rows.filter((r) => isApproved(r) && r.location.startsWith("page:"))) {
    if (pageSlugFor(r.location.slice("page:".length).trim()) !== cfg.slug) continue;
    replaceInTextNodes(textNodes(root), r.current, r.proposed, `Approval row ${r.id} (${r.location.slice(0, 60)})`);
    applied.push(r.id);
  }

  const widgets = widgetsOf(root);
  const widgetSet = new Set<Element>(widgets);
  for (const t of textNodes(root)) {
    if (!hasText(t.data)) continue;
    let p = t.parent as Element | null;
    let inside = false;
    while (p && p !== root) {
      if (widgetSet.has(p)) {
        inside = true;
        break;
      }
      p = p.parent as Element | null;
    }
    if (!inside) throw new Error(`${cfg.file}: text outside any widget: ${JSON.stringify(t.data.slice(0, 40))}`);
  }

  const outs = widgets.map((w) => buildWidget(w, root, stats));
  const sections: Section[] = cfg.slug === "home" ? composeHome(outs) : outs.flatMap((o) => (o.section ? [o.section] : []));
  applied.push(...applyRemovals(cfg.slug, sections, rows));

  const headings = sections.filter((s) => s.kind === "heading");
  const h1 = headings.find((s) => s.level === 1);
  const titleSrc = h1 ?? (headings.length === 1 ? headings[0] : undefined);
  const title = titleSrc ? plainFromHtml(titleSrc.html as string) : null;

  return {
    json: { slug: cfg.slug, oldPath: cfg.oldPath, title, documentTitle, sections },
    stats,
    applied,
  };
}

// ---------- site header ----------

export interface HeaderResult {
  header: SiteHeader;
  applied: string[];
}

export function buildHeader(rawDir: string, files: string[], rows: ApprovalRow[]): HeaderResult {
  let first: SiteHeader | null = null;
  let firstName = "";
  for (const f of files) {
    const h = extractHeader(loadDoc(join(rawDir, f)), f);
    if (!first) {
      first = h;
      firstName = f;
    } else if (JSON.stringify(h) !== JSON.stringify(first)) {
      throw new Error(`Header of ${f} differs from header of ${firstName}`);
    }
  }
  if (!first) throw new Error("No pages");
  const applied: string[] = [];
  for (const r of rows.filter((r) => isApproved(r) && r.location.startsWith("menu:"))) {
    const where = `Approval row ${r.id} (${r.location.slice(0, 60)})`;
    const item: MenuItem = findMenuItem(first.menu, r.location.slice("menu:".length), where);
    const label = item.label;
    const n = countOccurrences(label, r.current);
    if (r.current === "" || n !== 1) throw new Error(`${where}: Current text found ${n} times in label (need exactly 1): ${JSON.stringify(r.current.slice(0, 80))}`);
    const i = label.indexOf(r.current);
    item.label = label.slice(0, i) + r.proposed + label.slice(i + r.current.length);
    applied.push(r.id);
  }
  return { header: first, applied };
}

