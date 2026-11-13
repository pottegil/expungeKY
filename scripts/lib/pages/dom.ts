// Small DOM helpers shared by the page generator (cheerio/domhandler nodes).
//
// Whitespace normalisation (the one rule used everywhere, by the generator and the test):
//   - runs of ASCII whitespace (space, tab, LF, CR, FF) collapse to one space, as a browser does;
//   - U+00A0 (NBSP) and every other character is never touched;
//   - leading/trailing ASCII whitespace of a block's inline flow is dropped (the browser does not render it).

import { readFileSync } from "node:fs";
import * as cheerio from "cheerio";
import type { AnyNode, Element, Text } from "domhandler";

export type { AnyNode, Element, Text };
export type Doc = cheerio.CheerioAPI;

export const ASCII_WS_RUN = /[ \t\n\r\f]+/g;

export function collapse(s: string): string {
  return s.replace(ASCII_WS_RUN, " ");
}

export function trimAscii(s: string): string {
  return s.replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, "");
}

/** True when the string has any character other than ASCII whitespace (NBSP counts as text). */
export function hasText(s: string): boolean {
  return /[^ \t\n\r\f]/.test(s);
}

export function loadDoc(path: string): Doc {
  return cheerio.load(readFileSync(path, "utf8"));
}

export function isElement(n: AnyNode): n is Element {
  return n.type === "tag" || n.type === "script" || n.type === "style";
}

export function isText(n: AnyNode): n is Text {
  return n.type === "text";
}

export function classList(el: Element): string[] {
  const c = el.attribs["class"];
  return c ? c.split(/\s+/).filter(Boolean) : [];
}

export function hasClass(el: Element, name: string): boolean {
  return classList(el).includes(name);
}

export function childElements(el: Element): Element[] {
  return el.children.filter(isElement);
}

/** All descendant elements in document order. */
export function descendants(root: AnyNode): Element[] {
  const out: Element[] = [];
  const walk = (n: AnyNode): void => {
    if ("children" in n) {
      for (const c of n.children) {
        if (isElement(c)) out.push(c);
        walk(c);
      }
    }
  };
  walk(root);
  return out;
}

export function findFirst(root: AnyNode, pred: (el: Element) => boolean): Element | undefined {
  return descendants(root).find(pred);
}

/** All descendant text, raw (not collapsed), skipping script and style. */
export function rawText(node: AnyNode): string {
  if (isText(node)) return node.data;
  if (node.type === "script" || node.type === "style") return "";
  if ("children" in node) return node.children.map(rawText).join("");
  return "";
}

/** Descendant text nodes in document order, skipping script and style content. */
export function textNodes(root: AnyNode): Text[] {
  const out: Text[] = [];
  const walk = (n: AnyNode): void => {
    if (isText(n)) {
      out.push(n);
      return;
    }
    if (n.type === "script" || n.type === "style") return;
    if ("children" in n) n.children.forEach(walk);
  };
  walk(root);
  return out;
}

export function removeNode(n: AnyNode): void {
  const p = n.parent;
  if (!p) return;
  const i = p.children.indexOf(n as never);
  if (i >= 0) p.children.splice(i, 1);
}

export function clip(s: unknown): string {
  const t = String(s);
  return JSON.stringify(t.length > 80 ? t.slice(0, 80) + "..." : t);
}
