// Rendered-output link audit (build instructions §6 item 4, rule 1.5 and 1.6).
// Compares the built dist/ with the RAW captured links. The rule-1.5 audit (b) classifies every raw -> rendered change with
// its own tables below, independent of src/shared/links.ts (resolveLink is only used for the straight equality check (a)).
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { mirroredFiles } from "../scripts/copy-files.ts";
import { ROUTES, resolveLink } from "../src/shared/links.ts";
import {
  ALL_ROUTES, CHARGE_ROUTE, PAGES, chargeBody, clip, dist, distHtmlFiles, distExists, linkRows, listFiles, loadHtml, loadRoute,
  norm, proposedRows, rawHeader, rawPage, routeOfHtml, stripMarkdown, type Link,
} from "./helpers/text.ts";
import { HOME_BUTTON_ELIGIBILITY, HOME_BUTTON_FORMS, HOME_BUTTON_PETITION, OPENS_NEW_WINDOW } from "../src/ui-strings.ts";

// ---------- independent tables (rule 1.5 / 1.6) ----------

/** Old Afterpattern apps -> in-site routes (path on john-potter.app.law, no trailing slash). */
const APP_ROUTE: Record<string, string> = {
  "/kentucky-expungement-eligibility-app": "/eligibility/",
  "/kentucky-create-a-petition-1-1": "/petition/",
  "/find-out-what-your-charge-is": "/find-out-what-your-charge-is/",
};
/** Old WordPress page paths on expungeky.com (lower case, no trailing slash) -> new routes (rule 1.6, owner decisions 07 §B). */
const PAGE_ROUTE: Record<string, string> = {
  "": "/",
  "/start_here_4-29-26": "/start-here/",
  "/faq": "/faq/",
  "/about": "/about/",
  "/contact": "/contact/",
  "/contact-from-memo": "/contact/",
  "/stage/contact": "/contact/",
  "/ufaqs/how-much-does-an-expungement-cost": "/faq/",
};
/**
 * Known-broken originals, 07 §A, that are site-internal after same-path rewriting and whose replacement rows are still
 * `proposed` (so they must stay as captured): FAQ In Forma Pauperis (L16) and Petition S08 checklist (L17).
 */
const KNOWN_BROKEN_PATHS = new Set([
  "/stage/wp-content/uploads/2020/08/AOC-026-Rev-10-18-In_Forma_Pauperis.pdf",
  "/wp-content/uploads/2020/06/APP-MISDEMEANOR-CHECK-LIST.pdf",
]);

/** Captured as-is in docs/02-wordpress-site/link-inventory.md item 49 ("508.032", href "n/a"): a WordPress editor placeholder. */
const KNOWN_BROKEN_RELATIVE = new Set(["_wp_link_placeholder"]);

const parse = (u: string): URL | null => {
  try {
    return /^https?:\/\//i.test(u) ? new URL(u) : null;
  } catch {
    return null;
  }
};
const trimPath = (p: string): string => p.replace(/\/+$/, "");

/** What rules 1.5(app link), 1.5(file) and 1.6(page) allow for this URL; null when none applies. */
function allowedRewrite(raw: string): { kind: string; to: string } | null {
  const u = parse(raw);
  if (!u) return null;
  const host = u.hostname.toLowerCase();
  const path = trimPath(u.pathname);
  if (host === "john-potter.app.law" && path in APP_ROUTE) return { kind: "app route", to: APP_ROUTE[path]! + u.hash };
  if (host === "expungeky.com" || host === "www.expungeky.com") {
    if (/^\/(stage\/)?wp-content\/uploads\//.test(u.pathname)) return { kind: "uploads file", to: u.pathname + u.hash };
    const page = PAGE_ROUTE[path.toLowerCase()];
    if (page !== undefined && u.search === "") return { kind: "page", to: page + u.hash };
  }
  return null;
}

/** Classify a raw -> rendered change, or return a failure text. */
function classify(raw: string, rendered: string): { ok: true; kind: string } | { ok: false; why: string } {
  const row = linkRows.find((r) => r.current === raw);
  if (row) {
    // an approved link:all row applies; the proposed URL then gets the same-path rules
    const w = allowedRewrite(row.proposed);
    if (rendered === row.proposed || (w && rendered === w.to)) return { ok: true, kind: `approved ${row.id}` };
    return { ok: false, why: `approved ${row.id} not applied: got ${clip(rendered)}` };
  }
  if (rendered === raw) return { ok: true, kind: "unchanged" };
  const w = allowedRewrite(raw);
  if (w && rendered === w.to) return { ok: true, kind: w.kind };
  return { ok: false, why: `${clip(raw)} -> ${clip(rendered)}` };
}

// ---------- collecting raw and rendered links ----------

interface Pair {
  where: string;
  raw: string;
  rendered: string;
}
const renderedLinks = (route: string): Link[] => {
  const $ = loadRoute(route);
  // The home panel buttons have no captured text; their approved visible labels (N19-N21) are checked, then set aside.
  const labels = $("main#main a.panel-button > span");
  if (route === "/") expect(labels.toArray().map((e) => norm($(e).text()))).toEqual([HOME_BUTTON_ELIGIBILITY, HOME_BUTTON_PETITION, HOME_BUTTON_FORMS]);
  labels.remove();
  return $("main#main a[href]").toArray().map((a) => ({ href: $(a).attr("href")!, text: norm($(a).text()) }));
};
const chargeLinks = (): Link[] => stripMarkdown(chargeBody()).links.map((l) => ({ href: l.url, text: l.text }));
const contentPages: Array<{ name: string; route: string; raw: () => Link[] }> = [
  ...PAGES.map((p) => ({ name: p.slug, route: p.route, raw: () => rawPage(p).links })),
  { name: "charge-lookup", route: CHARGE_ROUTE, raw: chargeLinks },
];

function allPairs(): Pair[] {
  const pairs: Pair[] = [];
  for (const p of contentPages) {
    const raw = p.raw();
    const got = renderedLinks(p.route);
    raw.forEach((l, i) => got[i] && pairs.push({ where: `${p.name} link ${i + 1}`, raw: l.href, rendered: got[i]!.href }));
  }
  return pairs;
}

if (!distExists()) throw new Error("dist/index.html missing: run npm run build:test (or let tests/global-setup.ts build it)");

// ---------- (a) ----------

describe("(a) rendered links equal the captured links, in order", () => {
  for (const p of contentPages) {
    it(`${p.name}: <a href> inside main equal resolveLink(raw href), same anchor text`, () => {
      const raw = p.raw();
      const got = renderedLinks(p.route);
      expect(got.length, `${p.name}: link count`).toBe(raw.length);
      raw.forEach((l, i) => {
        if (got[i]!.href !== resolveLink(l.href)) throw new Error(`${p.name}: link ${i + 1} href: ${clip(l.href)} -> ${clip(got[i]!.href)}`);
        if (got[i]!.text !== l.text) throw new Error(`${p.name}: link ${i + 1} text: expected ${clip(l.text)}, got ${clip(got[i]!.text)}`);
      });
    });
  }

  for (const route of [...ALL_ROUTES, "/404.html"]) {
    it(`${route}: header links equal resolveLink of the raw header links`, () => {
      const h = rawHeader();
      const $ = loadRoute(route);
      const navHrefs = $("nav#site-nav a[href]").toArray().map((a) => $(a).attr("href")!).filter((x) => x !== "#" && x !== "");
      const want = h.menu.filter((m) => m.href !== null).map((m) => resolveLink(m.href!));
      expect(navHrefs.length, "menu link count").toBe(want.length);
      want.forEach((w, i) => {
        if (navHrefs[i] !== w) throw new Error(`${route}: menu link ${i + 1}: expected ${clip(w)}, got ${clip(navHrefs[i])}`);
      });
      const others = $("header#site-header a[href]").toArray().filter((a) => $(a).closest("nav#site-nav").length === 0);
      const contact = resolveLink(h.contactHref);
      const home = resolveLink(h.homeHref);
      const contactLinks = others.filter((a) => norm($(a).text()) === h.contact);
      expect(contactLinks.length, "CONTACT link").toBe(1);
      expect($(contactLinks[0]!).attr("href")).toBe(contact);
      for (const a of others) expect([home, contact], `${route}: header link ${clip($(a).attr("href"))}`).toContain($(a).attr("href"));
      expect(others.some((a) => $(a).attr("href") === home), "home link").toBe(true);
    });
  }
});

// ---------- (b) ----------

describe("(b) rule 1.5 audit, independent of resolveLink", () => {
  it("every raw -> rendered change is one of the allowed kinds", () => {
    const bad: string[] = [];
    const kinds = new Map<string, number>();
    for (const p of allPairs()) {
      const r = classify(p.raw, p.rendered);
      if (r.ok) kinds.set(r.kind, (kinds.get(r.kind) ?? 0) + 1);
      else bad.push(`${p.where}: ${r.why}`);
    }
    expect(bad).toEqual([]);
    expect([...kinds.values()].reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  it("every approved link:all row that occurs on a page was applied; every approved row is a documented rule-1.5 change", () => {
    expect(linkRows.length).toBeGreaterThanOrEqual(9);
    const pairs = allPairs();
    const rawHrefs = new Set(pairs.map((p) => p.raw));
    for (const r of linkRows) {
      // not applied to the apps' links here (they are not rendered yet), so only rows seen on these pages are checked
      if (!rawHrefs.has(r.current)) continue;
      for (const p of pairs.filter((x) => x.raw === r.current)) expect(classify(p.raw, p.rendered).ok, `${p.where} (${r.id})`).toBe(true);
    }
  });

  it("proposed rows are NOT applied: the original (same-path) form is rendered", () => {
    const pairs = allPairs();
    const onPages = new Set<string>();
    for (const r of proposedRows.filter((x) => x.location === "link:all")) {
      const hits = pairs.filter((p) => p.raw === r.current);
      if (hits.length) onPages.add(r.id);
      const w = allowedRewrite(r.current);
      for (const h of hits) expect(h.rendered, `${h.where} (${r.id})`).toBe(w ? w.to : r.current);
    }
    // Which rows are still "proposed" changes as the owner signs off (all of L10-L18 were approved on 2026-11-13),
    // so the set is not pinned here; every proposed row found on a page is checked by the loop above.
    expect(onPages.size).toBeLessThanOrEqual(proposedRows.length);
  });

  it("no href anywhere in dist is a proposed (unapproved) replacement", () => {
    // values that are legitimately linked anyway (the menu already links the newest guidebook, every page links home, ...)
    const approvedTargets = new Set(linkRows.flatMap((r) => [r.proposed, allowedRewrite(r.proposed)?.to ?? r.proposed]));
    const h = rawHeader();
    for (const raw of [...allPairs().map((p) => p.raw), ...h.menu.flatMap((m) => (m.href ? [m.href] : [])), h.homeHref, h.contactHref]) {
      approvedTargets.add(allowedRewrite(raw)?.to ?? raw);
    }
    const forbidden = new Set<string>();
    for (const r of proposedRows.filter((x) => x.location === "link:all")) {
      for (const v of [r.proposed, allowedRewrite(r.proposed)?.to ?? r.proposed]) if (!approvedTargets.has(v)) forbidden.add(v);
    }
    const hits: string[] = [];
    for (const f of distHtmlFiles()) {
      const $ = loadHtml(readFileSync(f, "utf8"));
      $("a[href]").each((_i, a) => {
        if (forbidden.has($(a).attr("href")!)) hits.push(`${routeOfHtml(f)} ${clip($(a).attr("href"))}`);
      });
    }
    expect(hits).toEqual([]);
  });
});

// ---------- (c) ----------

describe("(c) every internal link resolves", () => {
  const exists = (path: string): boolean => {
    const p = join(dist, decodeURIComponent(path));
    if (path.endsWith("/")) return existsSync(join(p, "index.html"));
    return existsSync(p) && statSync(p).isFile();
  };

  it("anchors, stylesheets, scripts, images and forms point to a dist file/page, a documented broken original, or a placeholder route", () => {
    const bad: string[] = [];
    for (const f of distHtmlFiles()) {
      const here = routeOfHtml(f);
      const $ = loadHtml(readFileSync(f, "utf8"));
      const refs: Array<{ tag: string; url: string }> = [];
      $("[href], [src], form[action]").each((_i, el) => {
        const e = $(el);
        const tag = (el as unknown as { name: string }).name;
        const url = tag === "form" ? e.attr("action") : (e.attr("href") ?? e.attr("src"));
        if (url !== undefined) refs.push({ tag, url });
      });
      for (const { tag, url } of refs) {
        if (/^(mailto:|tel:|data:|javascript:)/i.test(url)) continue;
        if (/^(https?:)?\/\//i.test(url)) {
          const u = parse(url.startsWith("//") ? "https:" + url : url);
          // a remaining expungeky.com / app.law link is a link rule 1.5 says must have been rewritten
          if (u && /(^|\.)expungeky\.com$|(^|\.)app\.law$/i.test(u.hostname)) bad.push(`${here} ${tag} not rewritten: ${clip(url)}`);
          continue;
        }
        if (url.startsWith("#")) {
          if (url.length > 1 && $(`[id="${url.slice(1)}"], a[name="${url.slice(1)}"]`).length === 0) bad.push(`${here} dangling fragment ${clip(url)}`);
          continue;
        }
        if (!url.startsWith("/")) {
          if (KNOWN_BROKEN_RELATIVE.has(url) && tag === "a") continue;
          bad.push(`${here} ${tag} relative url ${clip(url)}`);
          continue;
        }
        const [pathAndQuery, hash = ""] = url.split("#");
        const path = pathAndQuery!.split("?")[0]!;
        if (KNOWN_BROKEN_PATHS.has(path) && tag === "a") continue; // 07 §A: stays as captured until the owner approves L16/L17
        if (!exists(path)) {
          bad.push(`${here} ${tag} broken ${clip(url)}`);
        } else if (hash && path.endsWith("/")) {
          const t = loadHtml(readFileSync(join(dist, decodeURIComponent(path), "index.html"), "utf8"));
          if (t(`[id="${hash}"], a[name="${hash}"]`).length === 0) bad.push(`${here} fragment missing on target ${clip(url)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("the placeholder app routes exist and ROUTES lists every page route", () => {
    for (const r of ["/eligibility/", "/petition/"]) expect(exists(r), r).toBe(true);
    expect(Object.values(ROUTES).sort()).toEqual(["/", "/about/", "/contact/", "/eligibility/", "/faq/", "/find-out-what-your-charge-is/", "/petition/", "/start-here/"]);
  });
});

// ---------- (d) ----------

describe("(d) mirrored documents", () => {
  const files = mirroredFiles();
  it("there are 30", () => expect(files.length).toBe(30));
  for (const f of files) {
    it(`${f.urlPath} is in dist with matching size and SHA-256 prefix`, () => {
      const p = join(dist, f.urlPath);
      expect(existsSync(p), "exists").toBe(true);
      const data = readFileSync(p);
      expect(data.length, "bytes").toBe(f.bytes);
      expect(createHash("sha256").update(data).digest("hex").startsWith(f.sha256Prefix), "sha256").toBe(true);
    });
  }
});

// ---------- (e) ----------

describe("(e) redirects and old pages", () => {
  const rules = readFileSync(join(dist, "_redirects"), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"))
    .map((l) => l.split(/\s+/));
  const OLD: Array<[string, string]> = [
    ["/start_here_4-29-26/", "/start-here/"],
    ["/contact-from-memo/", "/contact/"],
    ["/ufaqs/how-much-does-an-expungement-cost/", "/faq/"],
    ["/stage/contact", "/contact/"],
    ["/stage/contact/", "/contact/"],
  ];
  for (const [from, to] of OLD) {
    it(`${from} -> 301 ${to}, an existing page`, () => {
      const r = rules.find((x) => x[0] === from);
      expect(r, "rule exists").toBeDefined();
      expect(r![2]).toBe("301");
      expect(r![1]).toBe(to);
      expect(existsSync(join(dist, to, "index.html")), "target page exists").toBe(true);
    });
  }
  it("every redirect rule in the file points to an existing page and is a 301", () => {
    for (const r of rules) {
      expect(r[2], `${r[0]} status`).toBe("301");
      expect(existsSync(join(dist, r[1]!, "index.html")), `${r[0]} target`).toBe(true);
    }
  });
  for (const r of ["/", "/faq/", "/about/", "/contact/"]) {
    it(`${r} exists as a page`, () => expect(existsSync(join(dist, r, "index.html"))).toBe(true));
  }
});

// ---------- (f) ----------

describe("(f) new windows only where the owner asked; no third-party loads", () => {
  // Change requests CR-003 to CR-008: every link inside a menu pull-down, and the FAQ link.
  const h = rawHeader();
  const expected = h.menu.filter((m) => m.href !== null).map((m) => ({ label: m.label, newWindow: m.depth > 0 || m.label === "FAQ" }));

  for (const route of [...ALL_ROUTES, "/404.html"]) {
    it(`${route}: menu links open a new window (with rel noopener and the N24 text) exactly where requested`, () => {
      const $ = loadRoute(route);
      const links = $("nav#site-nav a[href]").toArray();
      expect(links.length).toBe(expected.length);
      expect(expected.filter((e) => !e.newWindow).map((e) => e.label)).toEqual(["About"]);
      links.forEach((a, i) => {
        const el = $(a);
        const want = expected[i]!;
        const hidden = el.find("span.sr-only");
        expect([el.attr("target"), el.attr("rel"), norm(hidden.text())], want.label).toEqual(
          want.newWindow ? ["_blank", "noopener", OPENS_NEW_WINDOW] : [undefined, undefined, ""],
        );
        expect(norm(el.text())).toBe(want.newWindow ? `${want.label} ${OPENS_NEW_WINDOW}` : want.label);
      });
      expect($("header#site-header a.btn-contact").attr("target"), "CONTACT stays").toBeUndefined();
    });
  }

  it("no other anchor anywhere has target=", () => {
    const bad: string[] = [];
    for (const f of distHtmlFiles()) {
      const $ = loadHtml(readFileSync(f, "utf8"));
      // App pages open their links in a new tab on purpose (answers live in memory only); mailto: links never do.
      // tests/rendered-app-petition.test.ts checks both rules on every screen.
      const isApp = ["/eligibility/", "/petition/"].includes(routeOfHtml(f));
      $("a[target], area[target], form[target]").each((_i, el) => {
        if (el.tagName === "a" && $(el).closest("nav#site-nav").length === 1) return; // checked above
        if (isApp && el.tagName === "a" && $(el).attr("target") === "_blank" && ($(el).attr("rel") ?? "").includes("noopener") && !($(el).attr("href") ?? "").startsWith("mailto:")) return;
        bad.push(routeOfHtml(f));
      });
    }
    expect(bad).toEqual([]);
  });

  it("no script, stylesheet, font, image or other resource comes from another origin", () => {
    const external = /^(https?:)?\/\//i;
    const bad: string[] = [];
    const cssUrls = (css: string, where: string): void => {
      for (const m of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)|@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)/gi)) {
        const u = (m[2] ?? m[3] ?? "").trim();
        if (external.test(u)) bad.push(`${where} css ${clip(u)}`);
      }
    };
    for (const f of distHtmlFiles()) {
      const where = routeOfHtml(f);
      const $ = loadHtml(readFileSync(f, "utf8"));
      $("link[href], script[src], img[src], source[src], iframe[src], video[src], audio[src], embed[src], track[src], object[data], input[src]").each((_i, el) => {
        const e = $(el);
        const u = e.attr("href") ?? e.attr("src") ?? e.attr("data") ?? "";
        if (external.test(u)) bad.push(`${where} ${(el as unknown as { name: string }).name} ${clip(u)}`);
      });
      $("[srcset]").each((_i, el) => {
        for (const part of $(el).attr("srcset")!.split(",")) if (external.test(part.trim())) bad.push(`${where} srcset ${clip(part.trim())}`);
      });
      $("[poster]").each((_i, el) => {
        if (external.test($(el).attr("poster")!)) bad.push(`${where} poster`);
      });
      $("form[action]").each((_i, el) => {
        if (external.test($(el).attr("action")!)) bad.push(`${where} form action`);
      });
      $("style").each((_i, s) => cssUrls($(s).text(), where));
      $("[style]").each((_i, e) => cssUrls($(e).attr("style")!, where));
    }
    for (const f of listFiles(dist).filter((x) => x.endsWith(".css"))) cssUrls(readFileSync(f, "utf8"), f.slice(dist.length));
    expect(bad).toEqual([]);
  });
});
