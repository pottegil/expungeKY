// Extracts the shared site header (title, tagline, CONTACT button, logo, dropdown menu) from a raw page.
// Astra renders the header twice (desktop and mobile); both copies must agree and every page must agree.

import { childElements, collapse, descendants, hasClass, trimAscii, rawText } from "./dom.ts";
import type { Doc, Element } from "./dom.ts";

export interface MenuItem {
  label: string;
  href: string | null; // original href verbatim; null for "#" dropdown parents
  children: MenuItem[];
}

export interface SiteHeader {
  siteTitle: string;
  homeHref: string;
  tagline: string;
  contactButton: { label: string; href: string };
  logo: { src: string; alt: string; displaySrc: string; width: number; height: number };
  menu: MenuItem[];
}

const txt = (el: Element): string => trimAscii(collapse(rawText(el)));

function one(root: Element, pred: (e: Element) => boolean, what: string): Element {
  const found = descendants(root).filter(pred);
  if (found.length !== 1) throw new Error(`Header: expected exactly 1 ${what}, found ${found.length}`);
  return found[0];
}

function parseMenu(ul: Element): MenuItem[] {
  const items: MenuItem[] = [];
  for (const li of childElements(ul)) {
    if (li.name !== "li") throw new Error("Header menu: unexpected child of <ul>");
    const a = childElements(li).find((c) => c.name === "a");
    if (!a) throw new Error("Header menu: <li> without <a>");
    const label = txt(one(a, (e) => hasClass(e, "menu-text"), "menu-text"));
    const href = a.attribs["href"];
    if (href === undefined) throw new Error(`Header menu: item without href (${label.slice(0, 40)})`);
    const sub = childElements(li).find((c) => c.name === "ul" && hasClass(c, "sub-menu"));
    items.push({ label, href: href === "#" ? null : href, children: sub ? parseMenu(sub) : [] });
  }
  return items;
}

function extractFrom(container: Element): SiteHeader {
  const titleA = one(container, (e) => hasClass(e, "site-title"), "site-title");
  const a = childElements(titleA).find((c) => c.name === "a");
  if (!a) throw new Error("Header: site-title without link");
  const desc = one(container, (e) => hasClass(e, "site-description"), "site-description");
  const btn = one(container, (e) => hasClass(e, "ast-custom-button-link"), "CONTACT button link");
  const btnLabel = txt(one(btn, (e) => hasClass(e, "ast-custom-button"), "CONTACT button label"));
  const btnHref = btn.attribs["href"];
  const dup = childElements(btn.parent as Element).find((c) => c.name === "a" && hasClass(c, "menu-link"));
  if (!dup) throw new Error("Header: CONTACT menu-link copy missing");
  if (txt(dup) !== btnLabel || dup.attribs["href"] !== btnHref) throw new Error("Header: CONTACT button copies differ");
  const img = one(container, (e) => e.name === "img" && hasClass(e, "custom-logo"), "logo image");
  const srcset = (img.attribs["srcset"] ?? "")
    .split(",")
    .map((s) => s.trim().split(/\s+/))
    .filter((p) => p.length === 2)
    .map((p) => ({ url: p[0], w: parseInt(p[1], 10) }))
    .sort((x, y) => y.w - x.w);
  const displaySrc = img.attribs["src"];
  const logoLink = one(container, (e) => hasClass(e, "custom-logo-link"), "logo link");
  if (logoLink.attribs["href"] !== a.attribs["href"]) throw new Error("Header: logo link and title link differ");
  const ul = one(container, (e) => e.name === "ul" && hasClass(e, "main-header-menu"), "main menu");
  return {
    siteTitle: txt(a),
    homeHref: a.attribs["href"],
    tagline: txt(desc),
    contactButton: { label: btnLabel, href: btnHref },
    logo: {
      src: srcset.length ? srcset[0].url : displaySrc,
      alt: img.attribs["alt"] ?? "",
      displaySrc,
      width: parseInt(img.attribs["width"], 10),
      height: parseInt(img.attribs["height"], 10),
    },
    menu: parseMenu(ul),
  };
}

/** Header of one page; throws if the desktop and mobile copies differ. */
export function extractHeader($: Doc, pageName: string): SiteHeader {
  const d = $("#ast-desktop-header")[0] as Element | undefined;
  const m = $("#ast-mobile-header")[0] as Element | undefined;
  if (!d || !m) throw new Error(`${pageName}: desktop or mobile header missing`);
  const hd = extractFrom(d);
  const hm = extractFrom(m);
  if (JSON.stringify(hd) !== JSON.stringify(hm)) throw new Error(`${pageName}: desktop and mobile headers differ`);
  return hd;
}

function allItems(items: MenuItem[], path: string[], out: Array<{ item: MenuItem; path: string[] }>): void {
  for (const it of items) {
    const p = [...path, it.label];
    out.push({ item: it, path: p });
    allItems(it.children, p, out);
  }
}

/**
 * Resolve a `menu:` location (`Label` or `Parent > Child > Label`) to exactly one menu item.
 * A bare label must match exactly one item in the whole menu.
 */
export function findMenuItem(menu: MenuItem[], spec: string, where: string): MenuItem {
  const wanted = spec.split(">").map((s) => s.trim());
  const all: Array<{ item: MenuItem; path: string[] }> = [];
  allItems(menu, [], all);
  const hits = all.filter(({ path }) => path.length >= wanted.length && wanted.every((w, i) => path[path.length - wanted.length + i] === w));
  if (hits.length !== 1) throw new Error(`${where}: menu location matched ${hits.length} items (need exactly 1): ${JSON.stringify(spec.slice(0, 80))}`);
  return hits[0].item;
}
