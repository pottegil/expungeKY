// Shared helpers for tests/rendered-*.test.ts.
//
// The raw-side extraction (text nodes of the captured WordPress `#content`, link list, emphasis counts,
// header menu) is a copy of the logic in tests/pages-fidelity.test.ts, so these tests stay independent of
// scripts/lib/pages and src/. Normalisation (one rule, both sides): runs of ASCII whitespace
// [ \t\n\r\f] collapse to one space; a text node is trimmed of ASCII whitespace at its edges;
// U+00A0 and every other character are untouched. Block elements and <br> are word boundaries.
// Raw side excludes <script>, <style>, <noscript> (except `.wpforms-error-noscript`) and the WPForms honeypot.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";
import { isApproved, loadApprovals, type ApprovalRow } from "../../scripts/lib/approvals.ts";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const dist = process.env["DIST_DIR"] ? resolve(process.env["DIST_DIR"]) : join(root, "dist");
export const RAW = join(root, "docs", "02-wordpress-site", "raw-html");

export const PAGES = [
  { slug: "home", file: "home.full.html", route: "/", aliases: [] as string[] },
  { slug: "start-here", file: "start_here_4-29-26.full.html", route: "/start-here/", aliases: ["start_here_4-29-26"] },
  { slug: "faq", file: "faq.full.html", route: "/faq/", aliases: [] as string[] },
  { slug: "about", file: "about.full.html", route: "/about/", aliases: [] as string[] },
  { slug: "contact", file: "contact.full.html", route: "/contact/", aliases: [] as string[] },
];
export type PageDef = (typeof PAGES)[number];
export const CHARGE_ROUTE = "/find-out-what-your-charge-is/";
export const PLACEHOLDER_ROUTES = ["/eligibility/", "/petition/"];
export const ALL_ROUTES = [...PAGES.map((p) => p.route), CHARGE_ROUTE, ...PLACEHOLDER_ROUTES];

// ---------- small string helpers ----------

export interface Nd {
  type: string;
  name?: string;
  data?: string;
  children?: Nd[];
  attribs?: Record<string, string>;
}
export const clip = (s: unknown): string => {
  const t = String(s);
  return JSON.stringify(t.length > 80 ? t.slice(0, 80) + "..." : t);
};
export const collapseWs = (s: string): string => s.replace(/[ \t\n\r\f]+/g, " ");
export const trimWs = (s: string): string => s.replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, "");
export const norm = (s: string): string => trimWs(collapseWs(s));
export const hasTxt = (s: string): boolean => /[^ \t\n\r\f]/.test(s);
export const tokens = (s: string): string[] => s.split(/[ \t\n\r\f]+/).filter((t) => t !== "");
export const countOcc = (t: string, n: string): number => {
  let c = 0;
  for (let i = t.indexOf(n); i !== -1; i = t.indexOf(n, i + 1)) c++;
  return c;
};
export const cls = (n: Nd): string[] => (n.attribs?.["class"] ?? "").split(/\s+/).filter(Boolean);

export const BLOCKS = new Set([
  "p", "div", "section", "article", "header", "footer", "main", "aside", "h1", "h2", "h3", "h4", "h5", "h6",
  "ul", "ol", "li", "blockquote", "form", "label", "button", "textarea", "noscript", "nav", "table", "tr", "td",
]);
/** Rendered side: also the elements the rendered markup uses as structure (still word boundaries only). */
export const RENDER_BLOCKS = new Set([
  ...BLOCKS, "details", "summary", "dl", "dt", "dd", "th", "thead", "tbody", "fieldset", "legend", "figure",
  "figcaption", "hr", "pre", "select", "option", "output", "address", "template", "svg", "title", "img",
]);

export type Item = { text: string } | "B";

/** Walk nodes in document order into text items and block boundaries. */
export function walk(nodes: Nd[], out: Item[], skip: (n: Nd) => boolean, blocks: Set<string> = BLOCKS): void {
  for (const n of nodes) {
    if (n.type === "text") {
      out.push({ text: collapseWs(n.data ?? "") });
    } else if (n.type === "tag") {
      if (skip(n)) continue;
      const nm = n.name ?? "";
      const boundary = blocks.has(nm) || nm === "br";
      if (boundary) out.push("B");
      walk(n.children ?? [], out, skip, blocks);
      if (boundary) out.push("B");
    }
  }
}
export const streamOf = (items: Item[]): string => items.map((i) => (i === "B" ? " " : i.text)).join("");

/** Non-empty trimmed text nodes of a walk, in order. */
export function textNodes(items: Item[]): string[] {
  return items.filter((i): i is { text: string } => i !== "B").map((i) => trimWs(i.text)).filter((t) => t !== "");
}

// ---------- raw side ----------

export function skipRaw(honeypotIds: string[]): (n: Nd) => boolean {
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
    for (const m of $(s).text().matchAll(/#(wpforms-\d+-field_\d+-container)\s*\{[^}]*position:\s*absolute/g)) ids.push(m[1]!);
  });
  return ids;
}

const approvalsAll = loadApprovals(join(root, "docs", "owner-approvals.md"));
export const approvedRows: ApprovalRow[] = approvalsAll.filter((r) => isApproved(r));
export const proposedRows: ApprovalRow[] = approvalsAll.filter((r) => r.status.replace(/[*\s]/g, "").toLowerCase() === "proposed");
export const pageRows = (p: PageDef): ApprovalRow[] =>
  approvedRows.filter((r) => r.location.startsWith("page:") && [p.slug, ...p.aliases].includes(r.location.slice(5).trim()));
export const menuRows = approvedRows.filter((r) => r.location.startsWith("menu:"));
export const linkRows = approvedRows.filter((r) => r.location === "link:all");

function applyToItems(items: Item[], rows: ApprovalRow[]): void {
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

export interface Link {
  href: string;
  text: string;
}
function linksOfNodes(nodes: Nd[], skip: (n: Nd) => boolean, out: Link[]): void {
  for (const n of nodes) {
    if (n.type !== "tag" || skip(n)) continue;
    if (n.name === "a" && n.attribs?.["href"] !== undefined) {
      const items: Item[] = [];
      walk(n.children ?? [], items, skip);
      out.push({ href: n.attribs["href"], text: norm(streamOf(items)) });
    }
    linksOfNodes(n.children ?? [], skip, out);
  }
}

export interface Emph {
  bold: number;
  italic: number;
  underline: number;
}
function textOfNode(n: Nd): string {
  if (n.type === "text") return n.data ?? "";
  if (n.type !== "tag") return "";
  return (n.children ?? []).map(textOfNode).join("");
}
function styleEmph(style: string | undefined, isA: boolean): Emph {
  const e: Emph = { bold: 0, italic: 0, underline: 0 };
  if (!style) return e;
  for (const d of style.split(";")) {
    const i = d.indexOf(":");
    if (i < 0) continue;
    const p = d.slice(0, i).trim().toLowerCase();
    const v = d.slice(i + 1).trim().toLowerCase();
    if ((p === "text-decoration" || p === "text-decoration-line") && v.includes("underline") && !isA) e.underline++;
    if (p === "font-weight" && (v === "bold" || v === "bolder" || Number(v) >= 600)) e.bold++;
    if (p === "font-style" && (v === "italic" || v === "oblique")) e.italic++;
  }
  return e;
}
/** Counts elements with text: strong/b, em/i, u (plus, raw side only, inline CSS that makes text bold/italic/underlined). */
export function countEmph(nodes: Nd[], skip: (n: Nd) => boolean, e: Emph, fromRendered: boolean): void {
  for (const n of nodes) {
    if (n.type !== "tag" || skip(n)) continue;
    const nm = n.name ?? "";
    if (hasTxt(textOfNode(n))) {
      if (nm === "strong" || nm === "b") e.bold++;
      if (nm === "em" || nm === "i") e.italic++;
      if (nm === "u") e.underline++;
      if (!fromRendered) {
        const s = styleEmph(n.attribs?.["style"], nm === "a");
        e.bold += s.bold;
        e.italic += s.italic;
        e.underline += s.underline;
      }
    }
    countEmph(n.children ?? [], skip, e, fromRendered);
  }
}
/** <br> that has text before and after it inside its nearest block element. */
export function countInnerBrs(nodes: Nd[], skip: (n: Nd) => boolean, blocks: Set<string> = BLOCKS): number {
  let total = 0;
  const visitBlock = (block: Nd): void => {
    const ev: Array<"t" | "br"> = [];
    const scan = (ns: Nd[]): void => {
      for (const n of ns) {
        if (n.type === "text") {
          if (hasTxt(n.data ?? "")) ev.push("t");
        } else if (n.type === "tag" && !skip(n)) {
          if (n.name === "br") ev.push("br");
          else if (blocks.has(n.name ?? "")) visitBlock(n);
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

export interface RawPage {
  items: Item[];
  links: Link[];
  emph: Emph;
  brs: number;
}
/** Approved `remove:page:` rows drop a FAQ item; a heading that is only a link to "#" keeps its words and loses the link. */
function applyOwnerChanges($: cheerio.CheerioAPI, p: PageDef): void {
  for (const r of approvedRows.filter((x) => x.location.startsWith(`remove:page:${p.slug}:`))) {
    const hits = $("#content .elementor-accordion-item").filter((_i, el) => norm($(el).find("a.elementor-accordion-title").text()) === r.current);
    if (hits.length !== 1) throw new Error(`Approval ${r.id}: removal target found ${hits.length} times: ${clip(r.current)}`);
    hits.remove();
  }
  $("#content").find("h1,h2,h3,h4,h5,h6").each((_i, h) => {
    const kids = $(h).contents().toArray().filter((n) => !(n.type === "text" && !hasTxt(n.data)));
    if (kids.length !== 1 || !$(kids[0] as never).is('a[href="#"]')) return;
    const a = $(kids[0] as never);
    a.replaceWith(a.contents());
  });
}

/** Captured content region of a page, with approved `page:` and `remove:page:` rows applied. */
export function rawPage(p: PageDef): RawPage {
  const $ = cheerio.load(readFileSync(join(RAW, p.file), "utf8"));
  applyOwnerChanges($, p);
  const content = $("#content")[0] as unknown as Nd;
  const skip = skipRaw(honeypotIdsOf($));
  const items: Item[] = [];
  walk([content], items, skip);
  applyToItems(items, pageRows(p));
  const links: Link[] = [];
  linksOfNodes([content], skip, links);
  const rows = pageRows(p);
  for (const l of links) for (const r of rows) if (l.text.includes(r.current)) l.text = l.text.replace(r.current, r.proposed);
  const emph: Emph = { bold: 0, italic: 0, underline: 0 };
  countEmph([content], skip, emph, false);
  return { items, links, emph, brs: countInnerBrs([content], skip) };
}

// ---------- raw header ----------

export interface RawMenu {
  label: string;
  href: string | null;
  depth: number;
}
export interface RawHeader {
  title: string;
  tagline: string;
  contact: string;
  contactHref: string;
  homeHref: string;
  logoAlt: string;
  menu: RawMenu[]; // labels with approved menu: rows applied
}
export function rawHeader(file = "home.full.html"): RawHeader {
  const $ = cheerio.load(readFileSync(join(RAW, file), "utf8"));
  const d = "#ast-desktop-header";
  const out: RawMenu[] = [];
  const rec = (ul: Nd, depth: number): void => {
    for (const li of (ul.children ?? []).filter((c) => c.type === "tag" && c.name === "li")) {
      const a = (li.children ?? []).find((c) => c.type === "tag" && c.name === "a") as Nd;
      const label = norm($(a as never).find(".menu-text").text());
      const href = a.attribs?.["href"] ?? "";
      out.push({ label, href: href === "#" ? null : href, depth });
      const sub = (li.children ?? []).find((c) => c.type === "tag" && c.name === "ul");
      if (sub) rec(sub, depth + 1);
    }
  };
  rec($(`${d} ul.main-header-menu`)[0] as unknown as Nd, 0);
  for (const r of menuRows) {
    const last = r.location.slice(5).split(">").pop()!.trim();
    const hits = out.filter((x) => x.label === last);
    if (hits.length !== 1 || countOcc(hits[0]!.label, r.current) !== 1) throw new Error(`menu row ${r.id} does not match exactly one label`);
    hits[0]!.label = hits[0]!.label.replace(r.current, r.proposed);
  }
  const text = (sel: string): string => norm($(`${d} ${sel}`).first().text());
  return {
    title: text(".site-title a"),
    tagline: text(".site-description"),
    contact: text(".ast-custom-button"),
    contactHref: $(`${d} .ast-custom-button-link`).attr("href") ?? "",
    homeHref: $(`${d} .site-title a`).attr("href") ?? "",
    logoAlt: $(`${d} img.custom-logo`).attr("alt") ?? "",
    menu: out,
  };
}

// ---------- charge lookup (Markdown body) ----------

export interface MdLink {
  text: string;
  url: string;
}
/** Raw body of the charge-lookup screen S01 from docs/05 raw blocks.json, \r\n -> \n, approved charge-lookup:S01:body rows applied. */
export function chargeBody(): string {
  const dir = join(root, "docs", "05-charge-lookup-app", "raw");
  const blocks = JSON.parse(readFileSync(join(dir, "blocks.json"), "utf8"));
  const index = JSON.parse(readFileSync(join(dir, "screen_index.json"), "utf8"));
  let body: string = String(blocks[index["S01"]].subquestion ?? "").replace(/\r\n/g, "\n");
  for (const r of approvedRows.filter((x) => x.location === "charge-lookup:S01:body")) {
    if (countOcc(body, r.current) !== 1) throw new Error(`Approval ${r.id}: current text not found exactly once`);
    body = body.replace(r.current, () => r.proposed);
  }
  return body;
}
/**
 * Plain text of this screen's Markdown, by a deliberately small rule set (the body only uses these):
 *   [anchor](url) -> anchor;  ** removed;  leading "#" heading markers (and one following space) removed.
 * Returns the plain text and the ordered list of links.
 */
export function stripMarkdown(md: string): { plain: string; links: MdLink[] } {
  const links: MdLink[] = [];
  const noLinks = md.replace(/\[([^\]]*)\]\(([^)\s]*)\)/g, (_m, text: string, url: string) => {
    links.push({ text: norm(text), url });
    return text;
  });
  const plain = noLinks
    .split("\n")
    .map((line) => line.replace(/^#+ ?/, "").replace(/\*\*/g, ""))
    .join("\n");
  return { plain, links };
}

// ---------- dist (rendered) ----------

export function distFile(route: string): string {
  if (route === "/404.html") return join(dist, "404.html");
  return join(dist, route.replace(/^\//, ""), route.endsWith("/") ? "index.html" : "");
}
/** Parse with scripting disabled so <noscript> content becomes elements, like a browser without JS. */
export function loadHtml(html: string): cheerio.CheerioAPI {
  return cheerio.load(html, { scriptingEnabled: false });
}
export function loadRoute(route: string): cheerio.CheerioAPI {
  return loadHtml(readFileSync(distFile(route), "utf8"));
}
export const nodeOf = (el: unknown): Nd => el as Nd;

export function listFiles(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) listFiles(p, out);
    else out.push(p);
  }
  return out;
}
export function distHtmlFiles(): string[] {
  return listFiles(dist).filter((f) => f.endsWith(".html"));
}
export const routeOfHtml = (file: string): string => "/" + file.slice(dist.length + 1).replace(/index\.html$/, "");

// ---------- ui-strings.ts ----------

/** Every string exported (directly or nested in arrays/objects) from src/ui-strings.ts, normalised. */
export async function loadUiStrings(): Promise<Set<string>> {
  const out = new Set<string>();
  const mod = (await import("../../src/ui-strings.ts")) as Record<string, unknown>;
  const rec = (v: unknown): void => {
    if (typeof v === "string") out.add(norm(v));
    else if (Array.isArray(v)) v.forEach(rec);
    else if (v && typeof v === "object") Object.values(v).forEach(rec);
  };
  Object.values(mod).forEach(rec);
  out.delete("");
  return out;
}

/** Throws a short, clipped message for the first difference between two token lists. */
export function expectSameTokens(label: string, want: string[], got: string[]): void {
  const n = Math.min(want.length, got.length);
  for (let i = 0; i < n; i++) {
    if (want[i] !== got[i]) throw new Error(`${label}: word ${i + 1} differs: expected ${clip(want[i])}, got ${clip(got[i])}`);
  }
  if (want.length !== got.length) {
    throw new Error(`${label}: expected ${want.length} words, got ${got.length} (first extra: ${clip((want.length > got.length ? want : got)[n])})`);
  }
}

export const distExists = (): boolean => existsSync(join(dist, "index.html"));
