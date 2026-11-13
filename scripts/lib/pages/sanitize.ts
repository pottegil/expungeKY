// Turns captured Elementor/WordPress markup into SANITISED HTML fragments.
//
// Surviving tags: p, h1-h6, ul, ol, li, a[href], strong, b, em, i, u, br, blockquote, sup, sub,
// and span only as <span data-color="#rrggbb">. Everything else (wrappers, classes, ids, styles, scripts,
// icons, empty elements) is dropped; text is never reordered or edited. Unknown elements throw.
//
// Inline styles are only turned into emphasis when they carry it:
//   text-decoration(-line): underline -> <u>      font-weight: bold|bolder|>=600 -> <strong>
//   font-style: italic|oblique -> <em>            color: literal colour with channel spread > 48 -> span[data-color]
// (underline and colour on <a> are link styling, not emphasis, and are ignored there.)
// font-size, font-family, text-align, margins and neutral/theme colours (var(--...), greys) are dropped
// and counted in the stats so they can be reported.

import { collapse, hasText, isElement, isText, rawText } from "./dom.ts";
import type { AnyNode, Element } from "./dom.ts";

export type Stats = Record<string, number>;
export function bump(st: Stats, key: string, by = 1): void {
  st[key] = (st[key] ?? 0) + by;
}

interface El {
  tag: string;
  attrs: Array<[string, string]>;
  kids: N[];
}
type N = string | El;

const BLOCK_TAGS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote"]);
const FLOW_BLOCK_TAGS = new Set(["li", "blockquote"]); // block tags whose children may be blocks or inline
const CONTAINER_TAGS = new Set(["div", "section", "article", "header", "footer", "main", "aside"]);
const INLINE_KEEP = new Set(["a", "strong", "b", "em", "i", "u", "sup", "sub"]);

function isBlock(n: N): n is El {
  return typeof n !== "string" && BLOCK_TAGS.has(n.tag);
}
function isEl(n: N): n is El {
  return typeof n !== "string";
}

// ---------- inline style analysis ----------

export interface StyleInfo {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string | null; // "#rrggbb" only for an emphasis colour
}

function parseStyle(style: string): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const decl of style.split(";")) {
    const i = decl.indexOf(":");
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim().toLowerCase();
    const val = decl.slice(i + 1).trim().toLowerCase();
    if (prop) out.push([prop, val]);
  }
  return out;
}

function parseColor(v: string): [number, number, number] | null {
  let m = /^#([0-9a-f]{6})$/.exec(v);
  if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
  m = /^#([0-9a-f]{3})$/.exec(v);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16)) as [number, number, number];
  const r = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(v);
  if (r) return [Number(r[1]), Number(r[2]), Number(r[3])];
  return null;
}

export function analyseStyle(style: string | undefined, isAnchor: boolean, st: Stats): StyleInfo {
  const info: StyleInfo = { bold: false, italic: false, underline: false, color: null };
  if (!style) return info;
  for (const [prop, val] of parseStyle(style)) {
    if (prop === "text-decoration" || prop === "text-decoration-line") {
      if (val.includes("underline")) {
        if (isAnchor) bump(st, "style ignored: underline on <a>");
        else info.underline = true;
      }
    } else if (prop === "font-weight") {
      const n = Number(val);
      if (val === "bold" || val === "bolder" || (Number.isFinite(n) && n >= 600)) info.bold = true;
      else bump(st, `style dropped: font-weight: ${val}`);
    } else if (prop === "font-style") {
      if (val === "italic" || val === "oblique") info.italic = true;
      else bump(st, `style dropped: font-style: ${val}`);
    } else if (prop === "color") {
      if (isAnchor) {
        bump(st, "style ignored: color on <a>");
        continue;
      }
      const rgb = parseColor(val);
      if (rgb) {
        const spread = Math.max(...rgb) - Math.min(...rgb);
        if (spread > 48) {
          info.color = "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");
        } else bump(st, `style dropped: neutral color ${val}`);
      } else if (val.startsWith("var(") || ["inherit", "initial", "unset", "currentcolor", "black", "white"].includes(val)) {
        bump(st, `style dropped: color ${val.startsWith("var(") ? "var(--theme)" : val}`);
      } else {
        throw new Error(`Unrecognised colour value in inline style: ${val.slice(0, 40)}`);
      }
    } else if (prop === "caret-color") {
      bump(st, "style dropped: caret-color");
    } else {
      bump(st, `style dropped: ${prop}`);
    }
  }
  return info;
}

function wrapStyle(info: StyleInfo, kids: N[]): N[] {
  let cur = kids;
  if (info.underline) cur = [{ tag: "u", attrs: [], kids: cur }];
  if (info.italic) cur = [{ tag: "em", attrs: [], kids: cur }];
  if (info.bold) cur = [{ tag: "strong", attrs: [], kids: cur }];
  if (info.color) cur = [{ tag: "span", attrs: [["data-color", info.color]], kids: cur }];
  return cur;
}

// ---------- DOM -> mini AST ----------

function wrapRuns(nodes: N[]): N[] {
  if (!nodes.some(isBlock)) return nodes;
  const out: N[] = [];
  let run: N[] = [];
  const flush = (): void => {
    if (run.length && run.some((n) => (typeof n === "string" ? hasText(n) : true))) out.push({ tag: "p", attrs: [], kids: run });
    run = [];
  };
  for (const n of nodes) {
    if (isBlock(n)) {
      flush();
      out.push(n);
    } else run.push(n);
  }
  flush();
  return out;
}

function conv(nodes: AnyNode[], inline: boolean, st: Stats): N[] {
  const out: N[] = [];
  for (const node of nodes) {
    if (isText(node)) {
      out.push(node.data);
      continue;
    }
    if (!isElement(node)) continue; // comments, directives
    const name = node.name;
    if (name === "script" || name === "style") {
      bump(st, `dropped <${name}>`);
      continue;
    }
    if (name === "br") {
      out.push({ tag: "br", attrs: [], kids: [] });
      continue;
    }
    const style = analyseStyle(node.attribs["style"], name === "a", st);
    if (name === "i" && !hasText(rawText(node))) {
      bump(st, "dropped icon <i> (no text)");
      continue;
    }
    if (CONTAINER_TAGS.has(name)) {
      if (inline) throw new Error(`Block container <${name}> inside inline content`);
      const kids = conv(node.children, false, st);
      const inner = kids.some(isBlock) ? wrapRuns(kids) : [{ tag: "p", attrs: [] as Array<[string, string]>, kids } as El];
      out.push(...wrapStyle(style, inner));
      continue;
    }
    if (BLOCK_TAGS.has(name)) {
      if (inline) throw new Error(`Block <${name}> inside inline content`);
      let kids: N[];
      if (name === "ul" || name === "ol") kids = conv(node.children, false, st).filter((k) => isEl(k));
      else if (FLOW_BLOCK_TAGS.has(name)) kids = wrapRuns(conv(node.children, false, st));
      else kids = conv(node.children, true, st);
      out.push({ tag: name, attrs: [], kids: name === "ul" || name === "ol" ? kids : wrapStyle(style, kids) });
      continue;
    }
    if (INLINE_KEEP.has(name) || name === "span") {
      const kids = wrapStyle(style, conv(node.children, true, st));
      if (name === "span") {
        out.push(...kids);
      } else if (name === "a") {
        const href = node.attribs["href"];
        if (href === undefined) {
          bump(st, "unwrapped <a> without href");
          out.push(...kids);
        } else out.push({ tag: "a", attrs: [["href", href]], kids });
      } else out.push({ tag: name, attrs: [], kids });
      continue;
    }
    throw new Error(`Unsupported element <${name}> in page content`);
  }
  return out;
}

// ---------- normalisation ----------

function hasTextN(n: N): boolean {
  if (typeof n === "string") return hasText(n);
  return n.kids.some(hasTextN);
}

function pruneInline(kids: N[], st: Stats): N[] {
  const out: N[] = [];
  for (const k of kids) {
    if (typeof k === "string") out.push(k);
    else if (k.tag === "br") out.push(k);
    else if (hasTextN(k)) out.push({ ...k, kids: pruneInline(k.kids, st) });
    else bump(st, `dropped empty <${k.tag}>`);
  }
  return out;
}

interface FlowState {
  prevSpace: boolean;
  last: { holder: N[]; idx: number } | null;
}

function trimLast(s: FlowState): void {
  if (!s.last) return;
  const v = s.last.holder[s.last.idx];
  if (typeof v === "string") s.last.holder[s.last.idx] = v.replace(/ $/, "");
  s.last = null;
}

function visitFlow(kids: N[], s: FlowState): void {
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i];
    if (typeof k === "string") {
      let t = collapse(k);
      if (s.prevSpace && t.startsWith(" ")) t = t.slice(1);
      kids[i] = t;
      if (t !== "") {
        s.last = { holder: kids, idx: i };
        s.prevSpace = t.endsWith(" ");
      }
    } else if (k.tag === "br") {
      trimLast(s);
      s.prevSpace = true;
    } else visitFlow(k.kids, s);
  }
}

function dropEmptyStrings(kids: N[]): N[] {
  const out: N[] = [];
  for (const k of kids) {
    if (typeof k === "string") {
      if (k === "") continue;
      if (typeof out[out.length - 1] === "string") out[out.length - 1] = (out[out.length - 1] as string) + k;
      else out.push(k);
    } else out.push({ ...k, kids: k.tag === "br" ? [] : dropEmptyStrings(k.kids) });
  }
  return out;
}

function flow(kids: N[], st: Stats): N[] {
  let ks = pruneInline(kids, st);
  const s: FlowState = { prevSpace: true, last: null };
  visitFlow(ks, s);
  trimLast(s);
  ks = dropEmptyStrings(ks);
  const isBr = (n: N | undefined): boolean => n !== undefined && typeof n !== "string" && n.tag === "br";
  while (isBr(ks[0])) {
    ks.shift();
    bump(st, "stripped leading <br>");
  }
  while (isBr(ks[ks.length - 1])) {
    ks.pop();
    bump(st, "stripped trailing <br>");
  }
  return ks;
}

function normList(nodes: N[], st: Stats): N[] {
  if (nodes.some(isBlock)) {
    const out: N[] = [];
    for (const n of nodes) {
      if (typeof n === "string") continue; // whitespace between blocks
      if (!isBlock(n)) throw new Error(`Inline <${(n as El).tag}> next to blocks after wrapping`);
      const b = normBlock(n, st);
      if (b) out.push(b);
      else bump(st, `dropped empty <${n.tag}>`);
    }
    return out;
  }
  return flow(nodes, st);
}

function normBlock(el: El, st: Stats): El | null {
  let kids: N[];
  if (el.tag === "ul" || el.tag === "ol") kids = normList(el.kids, st);
  else if (FLOW_BLOCK_TAGS.has(el.tag)) kids = normList(el.kids, st);
  else kids = flow(el.kids, st);
  const out: El = { ...el, kids };
  return hasTextN(out) ? out : null;
}

// ---------- serialisation ----------

function escText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function ser(n: N): string {
  if (typeof n === "string") return escText(n);
  if (n.tag === "br") return "<br>";
  const attrs = n.attrs.map(([k, v]) => ` ${k}="${escAttr(v)}"`).join("");
  return `<${n.tag}${attrs}>${n.kids.map(ser).join("")}</${n.tag}>`;
}

// ---------- public API ----------

/** Block content (paragraphs, headings, lists...) from the children of a container element. */
export function blocksHtml(parent: Element, st: Stats): string {
  let nodes = conv(parent.children, false, st);
  if (!nodes.some(isBlock)) nodes = nodes.length ? [{ tag: "p", attrs: [], kids: nodes }] : [];
  else nodes = wrapRuns(nodes);
  return normList(nodes, st).map(ser).join("");
}

/** Inline content (text, br, a, emphasis) from the children of an element such as a heading. */
export function inlineHtml(parent: Element, st: Stats): string {
  const nodes = conv(parent.children, true, st);
  return flow(nodes, st).map(ser).join("");
}
