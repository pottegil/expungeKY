// Repeatable accessibility audit (WCAG 2.2 AA). Not part of `npm test`. Run: `npm run build:test && npm run a11y`.
//
// What it does, against the BUILT site (dist/) served from a throw-away local server (no network beyond localhost; every
// other host is blocked, so Turnstile and the Worker API are absent, which is what we want):
//   1. axe-core (wcag2a/aa, wcag21a/aa, wcag22aa, best-practice) on every page and on many interview states, at 375 and 1280 px.
//   2. Structural checks axe does not make: one h1, heading order, landmarks, lang, title, skip link, reflow at 320 px, text
//      resized to 200 %, reduced motion, visible focus on every tab stop, decorative SVGs, FAQ keyboard use.
//   3. Interview behaviour: focus after a screen change, after a validation error, dialog open/close/Escape/focus trap,
//      error association (aria-invalid, aria-describedby), required exposure, group names.
//   4. Colour contrast of every token pair actually used in src/styles/*.css (computed, not sampled).
// Exit code 1 on any serious/critical axe violation or any failed check below. Moderate/minor axe findings are printed as notes.
// Never types real data: only the literal "Test" and "Test text".
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { createRequire } from "node:module";
import { extname, join, resolve } from "node:path";
import { chromium, type Browser, type Page } from "playwright";

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve("axe-core/axe.min.js");
const ROOT = resolve(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");

const PAGES = ["/", "/start-here/", "/about/", "/faq/", "/contact/", "/find-out-what-your-charge-is/", "/eligibility/", "/petition/", "/404.html"];
const WIDTHS = [375, 1280];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

interface Finding {
  where: string;
  id: string;
  impact: string;
  help: string;
  nodes: string[];
}
const findings: Finding[] = [];
const checkFailures: string[] = [];
const notes: string[] = [];
const states: string[] = [];
// Pages whose captured content has no heading at all: a heading cannot be added without new text, so this is reported, not failed.
const NO_HEADING_IN_CONTENT = new Set(["/contact/"]);
let checksRun = 0;

function fail(where: string, what: string): void {
  checkFailures.push(`${where}: ${what}`);
}
function expect(cond: unknown, where: string, what: string): void {
  checksRun++;
  if (!cond) fail(where, what);
}

// ---------------------------------------------------------------- static server for dist/
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2",
  ".json": "application/json", ".pdf": "application/pdf", ".txt": "text/plain",
};
function serve(): Promise<{ server: Server; origin: string }> {
  const server = createServer((req, res) => {
    const path = decodeURIComponent((req.url ?? "/").split("?")[0]!);
    if (path.startsWith("/api/")) {
      res.statusCode = 404;
      return void res.end("{}");
    }
    let file = join(DIST, path);
    if (!file.startsWith(DIST)) return void res.end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) {
      res.statusCode = 404;
      return void res.end("not found");
    }
    res.setHeader("content-type", MIME[extname(file)] ?? "application/octet-stream");
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ server, origin: `http://127.0.0.1:${(server.address() as { port: number }).port}` })));
}

// ---------------------------------------------------------------- axe
async function runAxe(page: Page, where: string): Promise<void> {
  states.push(where);
  if (!(await page.evaluate(() => "axe" in window))) await page.addScriptTag({ path: AXE_PATH });
  const result = await page.evaluate(async (tags) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = await (window as any).axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] });
    return r.violations.map((v: { id: string; impact: string; help: string; nodes: Array<{ target: unknown[]; html: string }> }) => ({
      id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")}  ${n.html.slice(0, 110).replace(/\s+/g, " ")}`),
      count: v.nodes.length,
    }));
  }, TAGS);
  for (const v of result as Array<Finding & { count: number }>) findings.push({ where, id: v.id, impact: v.impact, help: `${v.help} (${v.count} node${v.count === 1 ? "" : "s"})`, nodes: v.nodes });
}

// ---------------------------------------------------------------- structural checks (any page or app state)
async function structure(page: Page, where: string, opts: { wantH1?: boolean } = {}): Promise<void> {
  const s = await page.evaluate(() => {
    const hs = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter((h) => h.getAttribute("role") !== "presentation" && ((h as HTMLElement).offsetParent !== null || getComputedStyle(h).position === "fixed"));
    const levels = hs.map((h) => Number(h.tagName[1]));
    const skips: string[] = [];
    for (let i = 1; i < levels.length; i++) if (levels[i]! > levels[i - 1]! + 1) skips.push(`h${levels[i - 1]} -> h${levels[i]} ("${hs[i]!.textContent!.trim().slice(0, 40)}")`);
    const svgs = [...document.querySelectorAll("svg")].filter((v) => !v.closest("[aria-hidden='true']") && !v.getAttribute("aria-label") && !v.querySelector("title")).length;
    return {
      lang: document.documentElement.lang, title: document.title.trim(),
      h1: levels.filter((l) => l === 1).length, skips,
      main: document.querySelectorAll("main, [role=main]").length, banner: document.querySelectorAll("header#site-header, [role=banner]").length,
      navs: [...document.querySelectorAll("nav")].map((n) => !!(n.getAttribute("aria-label") || n.getAttribute("aria-labelledby"))),
      unnamedSvgs: svgs,
      imgNoAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
    };
  });
  expect(s.lang === "en", where, `html lang is "${s.lang}"`);
  expect(s.title !== "", where, "empty <title>");
  const pagePath = where.split(" ")[0]!;
  if (NO_HEADING_IN_CONTENT.has(pagePath) && s.h1 === 0) notes.push(`${where}: no h1 (the captured page has no heading; adding one needs new text)`);
  else if (opts.wantH1 !== false) expect(s.h1 === 1, where, `${s.h1} h1 elements (want 1)`);
  else expect(s.h1 <= 1, where, `${s.h1} h1 elements (want at most 1)`);
  expect(s.skips.length === 0, where, `heading levels skipped: ${s.skips.join("; ")}`);
  expect(s.main === 1, where, `${s.main} main landmarks`);
  expect(s.banner === 1, where, `${s.banner} banner landmarks`);
  expect(s.navs.every(Boolean), where, "a <nav> has no accessible name");
  expect(s.unnamedSvgs === 0, where, `${s.unnamedSvgs} SVG(s) neither aria-hidden nor labelled`);
  expect(s.imgNoAlt === 0, where, `${s.imgNoAlt} <img> without alt`);
}

/** Focus indicator + order: tab through the page, every stop must show an indicator and be at least 24x24 CSS px (or inline in text). */
async function keyboard(page: Page, where: string, max = 120): Promise<number> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.evaluate(() => window.scrollTo(0, 0));
  const problems: string[] = [];
  let stops = 0;
  const seen = new Set<string>();
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const r = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const outline = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2;
      const shadow = cs.boxShadow !== "none";
      // The visible choice cards draw the indicator on the label (via :has(input:focus-visible)), the real input is transparent.
      const card = el.closest("label.choice");
      const cardCs = card ? getComputedStyle(card) : null;
      const cardOutline = !!cardCs && cardCs.outlineStyle !== "none" && parseFloat(cardCs.outlineWidth) >= 2;
      const box = (card ?? el).getBoundingClientRect();
      const inText = cs.display === "inline" && !!el.closest("p, li, .prose, summary span");
      const id = el.id || el.tagName.toLowerCase() + ":" + (el.textContent ?? "").trim().slice(0, 30) + ":" + (el.getAttribute("href") ?? el.getAttribute("name") ?? "");
      return { id, indicator: outline || shadow || cardOutline, w: box.width, h: box.height, inText, tag: el.tagName, visible: box.width > 0 && box.height > 0 };
    });
    if (r === null) break;
    if (seen.has(r.id) && seen.size > 3) break; // wrapped round
    seen.add(r.id);
    stops++;
    if (!r.indicator) problems.push(`no visible focus indicator on ${r.id}`);
    if (!r.visible) problems.push(`focus landed on an invisible element ${r.id}`);
    else if (!r.inText && (r.w < 24 || r.h < 24)) problems.push(`target ${r.id} is ${Math.round(r.w)}x${Math.round(r.h)} (min 24x24)`);
  }
  expect(problems.length === 0, where, problems.slice(0, 6).join("; "));
  return stops;
}

async function overflowAt(page: Page, where: string, width: number, extraCss = ""): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  const style = extraCss ? await page.addStyleTag({ content: extraCss }) : null;
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(o.sw <= o.cw + 1, where, `horizontal scroll at ${width}px${extraCss ? " with text at 200%" : ""}: content ${o.sw}px wide, viewport ${o.cw}px`);
  if (style) await style.evaluate((n) => (n as Element).remove());
}

// ---------------------------------------------------------------- the interview apps
async function screenInfo(page: Page): Promise<{ id: string; type: string; sig: string; docs: number } | null> {
  return page.evaluate(() => {
    const s = document.querySelector<HTMLElement>(".screen");
    if (!s) return null;
    const kinds = [...new Set([...s.querySelectorAll("input, textarea")].map((e) => (e as HTMLInputElement).type))].sort().join("+");
    const docs = s.querySelectorAll(".doc-button").length;
    return {
      id: s.dataset["screen"]!, type: s.dataset["type"]!, docs,
      sig: `${s.dataset["type"]}|${kinds}|notes:${s.querySelectorAll(".note").length > 0}|docs:${docs > 0}|h1:${!!s.querySelector("h1")}|ack:${!s.querySelector("input,textarea") && !!s.querySelector("form")}|items:${s.querySelectorAll(".loop-item").length > 0}`,
    };
  });
}

// "first"/"last": always the first/last choice. A number seeds a pseudo-random walk. "printout": the eligibility path that ends on a
// document screen (felony, pardoned, sentence over 5 years ago, no conviction in 5 years, no pending case, printout box ticked).
type Policy = "first" | "last" | "printout" | number;
function rng(seed: number): () => number {
  let x = seed * 2654435761 >>> 0 || 1;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
async function fillScreen(page: Page, policy: Policy, rand: () => number = Math.random): Promise<void> {
  // Two passes: answering a question can reveal further fields (the printout box on the eligibility app).
  const seed = Math.floor(rand() * 1000000);
  await fillPass(page, policy, rand);
  await fillPass(page, policy, rng(seed + 1));
}
async function fillPass(page: Page, policy: Policy, rand: () => number): Promise<void> {
  for (const g of await page.$$(".screen .q-field")) {
    const radios = await g.$$("input[type=radio]");
    if (radios.length) {
      let pick = policy === "first" || policy === "printout" ? 0 : policy === "last" ? radios.length - 1 : Math.floor(rand() * radios.length);
      if (policy === "printout") {
        const sid = await page.evaluate(() => document.querySelector<HTMLElement>(".screen")?.dataset["screen"]);
        if (sid === "S15") pick = radios.length - 1; // convicted in the last 5 years? No
        if (sid === "S22") { // pending charges? No (the choices are not always in the same order)
          const labels = await Promise.all(radios.map((r) => r.evaluate((el) => (el.closest("label")?.textContent ?? "").trim().toLowerCase())));
          const no = labels.findIndex((l) => l.startsWith("no"));
          if (no >= 0) pick = no;
        }
      }
      await radios[pick]!.check({ force: true });
      continue;
    }
    const boxes = await g.$$("input[type=checkbox]");
    if (boxes.length) {
      if (policy === "printout") for (const b of boxes) await b.check({ force: true });
      else await boxes[typeof policy === "number" ? Math.floor(rand() * boxes.length) : 0]!.check({ force: true });
      continue;
    }
    const t = await g.$("textarea");
    if (t) await t.fill("Test text");
    else {
      const i = await g.$("input[type=text]");
      if (i) await i.fill("Test");
    }
  }
}

/** Pressing Continue on a screen with required fields left empty: summary announced, focus on the first bad control, message associated. */
async function errorState(page: Page, label: string, audit: (l: string) => Promise<void>): Promise<boolean> {
  await page.click("button[data-action=continue]");
  await page.waitForTimeout(80);
  const err = await page.evaluate(() => {
    const summary = document.querySelector("[data-part=summary]");
    const bad = document.querySelector<HTMLElement>("[aria-invalid=true]");
    const field = bad?.closest(".q-field");
    const msg = field?.querySelector(".field-error");
    const refd = [bad?.getAttribute("aria-describedby"), field?.getAttribute("aria-describedby")].join(" ").split(" ").filter(Boolean);
    const named = field?.tagName === "FIELDSET" || field?.getAttribute("role") === "group"
      ? !!field.querySelector("legend")?.textContent?.trim() || !!field.getAttribute("aria-labelledby") || !!field.getAttribute("aria-label")
      : true;
    return {
      summary: !!summary, summaryAlert: summary?.getAttribute("role") === "alert", hasInvalid: !!bad, focused: !!bad && document.activeElement === bad,
      associated: !!msg && refd.includes(msg.id), named,
      requiredExposed: !!field && !!field.querySelector("[aria-required=true], [required]"),
    };
  });
  if (!err.summary) return false;
  expect(err.summaryAlert, label, "error summary is not role=alert");
  expect(err.hasInvalid, label, "no control has aria-invalid=true");
  expect(err.focused, label, "focus did not move to the first invalid control");
  expect(err.associated, label, "field message not referenced by aria-describedby");
  expect(err.named, label, "the group has no accessible name");
  expect(err.requiredExposed, label, "required not exposed on the invalid field");
  await audit(`validation error (${label})`);
  return true;
}

async function appChecks(page: Page, origin: string, app: "eligibility" | "petition", width: number): Promise<void> {
  const tag = (s: string): string => `${app} @${width}: ${s}`;
  const done = new Set<string>();
  const audit = async (label: string, wantH1 = false): Promise<void> => {
    await runAxe(page, tag(label));
    await structure(page, tag(label), { wantH1 });
  };

  // Reduced motion: the interview scrolls smoothly after a screen change otherwise, which makes scripted clicks land on moving targets.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${origin}/${app}/`);
  await page.waitForSelector(".screen");

  // ---- first screen: keyboard, plus the whole-page checks
  await audit("first screen", true);
  const stops = await keyboard(page, tag("first screen keyboard"));
  expect(stops >= 3, tag("first screen keyboard"), `only ${stops} tab stops`);

  // ---- Continue later dialog: open, focus inside, trap, Escape, focus returns
  const later = page.locator(".btn-later");
  await later.focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector("dialog.later[open]");
  await audit("Continue later dialog");
  expect(await page.evaluate(() => !!document.activeElement?.closest("dialog.later")), tag("Continue later"), "focus did not move into the dialog");
  let escaped = true;
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    if (!(await page.evaluate(() => !!document.activeElement?.closest("dialog.later")))) escaped = false;
  }
  expect(escaped, tag("Continue later"), "Tab left the dialog (focus not trapped)");
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("dialog.later")), tag("Continue later"), "Shift+Tab left the dialog");
  // validation inside the dialog
  await page.click("dialog.later button[type=submit]");
  const em = await page.evaluate(() => {
    const i = document.getElementById("cl-email") as HTMLInputElement;
    const d = i.getAttribute("aria-describedby");
    return { focused: document.activeElement === i, invalid: i.getAttribute("aria-invalid"), described: !!d && !!document.getElementById(d)?.textContent, required: i.getAttribute("aria-required") ?? String(i.required) };
  });
  expect(em.focused && em.invalid === "true" && em.described, tag("Continue later email error"), `focus/invalid/describedby wrong: ${JSON.stringify(em)}`);
  expect(em.required === "true", tag("Continue later email"), "required not exposed");
  await audit("Continue later dialog with error");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog.later", { state: "detached" });
  expect(await page.evaluate(() => document.activeElement?.classList.contains("btn-later")), tag("Continue later"), "focus did not return to the Continue later button");

  // ---- Back from the first looped screen asks for confirmation (native dialog: trapped, Escape closes, focus returns to Back)
  await page.goto(`${origin}/${app}/`);
  await page.waitForSelector(".screen");
  for (let i = 0; i < 3 && !(await page.$(".btn-back")); i++) {
    await fillScreen(page, "first");
    await page.click("button[data-action=continue]");
    await page.waitForTimeout(80);
  }
  await confirmDialogCheck(page, tag);

  // ---- walk the interview with a few answer policies, auditing each new kind of screen
  const want = (): boolean => [...done].some((k) => k.includes("docs:true")) && [...done].some((k) => k.includes("items:true"));
  for (const policy of (app === "eligibility" ? ["first", "last", "printout", 1, 2, 3, 4] : ["first", "last", 1, 2, 3, 4]) as Policy[]) {
    if (typeof policy === "number" && want()) break; // random walks only until documents and a loop with items were seen
    await page.goto(`${origin}/${app}/`);
    await page.waitForSelector(".screen");
    const pname = typeof policy === "number" ? `random ${policy}` : policy;
    const rand = rng(typeof policy === "number" ? policy : 7);
    let added = false;
    const trail: string[] = [];
    let prevFocusOk = 0;
    let moves = 0;
    for (let step = 0; step < 140; step++) {
      const info = await screenInfo(page);
      if (!info) break;
      if (trail[trail.length - 1] !== info.id) trail.push(info.id);
      const key = `${info.sig}`;
      if (!done.has(key)) {
        done.add(key);
        await audit(`${pname} walk: screen ${info.id} (${info.type}${info.docs ? ", documents" : ""})`);
        if (info.type === "loop_review") await keyboard(page, tag("loop review keyboard"), 30);
        if (info.docs) await keyboard(page, tag("documents keyboard"), 30);
      }
      // feedback screen (turnstile box + checkboxes)
      if (info.type === "loop_review") {
        const items = await page.$$(".loop-item");
        if (items.length === 0 && !added) {
          added = true;
          await page.click("[data-action=add]");
        } else {
          if (items.length > 0 && !done.has("confirm-dialog")) {
            done.add("confirm-dialog");
            await confirmDialogCheck(page, tag);
          }
          await page.click("[data-action=continue]");
        }
      } else {
        const needs = await page.$("[aria-required=true], input[required]");
        const errKey = `err|${info.sig}`;
        if (needs && !done.has(errKey)) {
          done.add(errKey);
          await errorState(page, tag(`${pname} walk: ${info.id} empty submit`), audit);
        }
        await fillScreen(page, policy, rand);
        const btn = await page.$("button[data-action=continue]");
        if (!btn) break;
        await btn.click();
      }
      await page.waitForTimeout(70);
      moves++;
      // focus management after each screen change: focus must sit on the screen heading or the screen itself
      const f = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        return !!a && !!a.closest(".screen") && (a.matches("h1") || a.matches(".screen") || a.matches("[aria-invalid=true]"));
      });
      if (f) prevFocusOk++;
      if (await page.$("[data-part=summary]")) {
        // e.g. a text longer than the form allows; the walk uses short values, so this is only reached by a required choice we left empty
        notes.push(tag(`${pname} walk stopped on a validation error at ${info.id}`));
        break;
      }
    }
    if (process.env["A11Y_STATES"]) notes.push(tag(`${pname} walk path: ${trail.join(" > ")}`));
    expect(moves > 3 && prevFocusOk >= moves - 2, tag(`${pname} walk focus management`), `focus was on the heading/screen after only ${prevFocusOk} of ${moves} screen changes`);
  }
}

async function confirmDialogCheck(page: Page, tag: (s: string) => string): Promise<void> {
  // Back from a loop review would undo the loop: that opens the confirm dialog.
  const back = page.locator(".btn-back");
  if (!(await back.count())) return;
  await back.focus();
  await page.keyboard.press("Enter");
  const opened = await page.waitForSelector("dialog.confirm[open]", { timeout: 1500 }).catch(() => null);
  if (!opened) return; // this back does not need confirming
  await runAxe(page, tag("confirm dialog"));
  expect(await page.evaluate(() => !!document.activeElement?.closest("dialog.confirm")), tag("confirm dialog"), "focus did not move into the dialog");
  let trapped = true;
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    // the page behind a modal <dialog> is inert, so Tab may only go on to the browser's own controls (document.body), never to the page
    if (!(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog.confirm")))) trapped = false;
  }
  expect(trapped, tag("confirm dialog"), "focus reached the page behind the dialog");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog.confirm", { state: "detached" });
  expect(await page.evaluate(() => document.activeElement?.classList.contains("btn-back")), tag("confirm dialog"), "focus did not return to Back after Escape");
}

/** A feedback screen with the Turnstile box (no widget offline) and the Delete confirmation on the loop review. */
async function loopDeleteFocus(page: Page, origin: string, tag: (s: string) => string): Promise<void> {
  await page.goto(`${origin}/eligibility/`);
  await page.waitForSelector(".screen");
  for (let i = 0; i < 40; i++) {
    const info = await screenInfo(page);
    if (!info || info.type === "loop_review") break;
    await fillScreen(page, "first");
    await page.click("button[data-action=continue]");
    await page.waitForTimeout(60);
  }
  if (!(await page.$("[data-action=add]"))) return;
  const before = await page.$$(".loop-item");
  if (before.length === 0) {
    await page.click("[data-action=add]");
    for (let i = 0; i < 40; i++) {
      const info = await screenInfo(page);
      if (!info || info.type === "loop_review") break;
      await fillScreen(page, "first");
      await page.click("button[data-action=continue]");
      await page.waitForTimeout(60);
    }
  }
  const del = page.locator(".loop-item button").nth(1);
  if (await del.count()) {
    await del.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(80);
    expect(await page.evaluate(() => !!document.activeElement && document.activeElement !== document.body), tag("loop delete"), "focus fell to <body> after deleting a loop item");
  }
}

// ---------------------------------------------------------------- static pages
async function pageChecks(page: Page, origin: string, path: string, width: number): Promise<void> {
  const where = `${path} @${width}`;
  await page.setViewportSize({ width, height: 900 });
  await page.goto(origin + path);
  await page.waitForLoadState("load");
  const isApp = path === "/eligibility/" || path === "/petition/";
  if (isApp) return; // apps are audited state by state
  await runAxe(page, where);
  await structure(page, where);
  const stops = await keyboard(page, where, 150);
  expect(stops >= 3, where, `only ${stops} tab stops`);
  if (width === 375) {
    // skip link: first Tab stop on a fresh load, Enter moves focus to <main>
    await page.goto(origin + path);
    await page.keyboard.press("Tab");
    const first = await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.className ?? "");
    expect(first.includes("skip-link"), where, "skip link is not the first tab stop");
    await page.keyboard.press("Enter");
    const landed = await page.evaluate(() => document.activeElement?.id);
    expect(landed === "main", where, `skip link moved focus to "${landed}", not #main`);
  }
}

async function faqChecks(page: Page, origin: string): Promise<void> {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto(`${origin}/faq/`);
  const s = page.locator("details.faq-item > summary").first();
  await s.focus();
  const was = await page.evaluate(() => (document.querySelector("details.faq-item") as HTMLDetailsElement).open);
  await page.keyboard.press("Enter");
  const is1 = await page.evaluate(() => (document.querySelector("details.faq-item") as HTMLDetailsElement).open);
  await page.keyboard.press("Space");
  const is2 = await page.evaluate(() => (document.querySelector("details.faq-item") as HTMLDetailsElement).open);
  expect(was !== is1 && is1 !== is2, "/faq/", "FAQ <summary> does not toggle with Enter and Space");
  const n = await page.evaluate(() => document.querySelectorAll("details.faq-item > summary").length);
  expect(n > 3, "/faq/", "FAQ items missing");
  // open all, audit the open state
  await page.evaluate(() => document.querySelectorAll("details.faq-item").forEach((d) => ((d as HTMLDetailsElement).open = true)));
  await runAxe(page, "/faq/ all items open @375");
  await structure(page, "/faq/ all items open");
}

async function menuChecks(page: Page, origin: string): Promise<void> {
  // narrow: toggle exposes expanded state; wide: a group opens with the keyboard
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto(`${origin}/`);
  const toggle = page.locator("button.menu-toggle");
  expect(await toggle.getAttribute("aria-expanded") === "false", "menu @375", "toggle lacks aria-expanded=false");
  await toggle.focus();
  await page.keyboard.press("Enter");
  expect(await toggle.getAttribute("aria-expanded") === "true", "menu @375", "toggle does not open with Enter");
  await runAxe(page, "/ menu open @375");
  await keyboard(page, "menu open @375", 60);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${origin}/`);
  await page.evaluate(() => (document.querySelector(".menu-root details > summary") as HTMLElement).focus());
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => !!document.querySelector(".menu-root > li > details[open]")), "menu @1280", "group does not open with Enter");
  await runAxe(page, "/ menu group open @1280");
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => !document.querySelector(".menu-root > li > details[open]")), "menu @1280", "Escape does not close the group");
}

async function contactChecks(page: Page, origin: string): Promise<void> {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto(`${origin}/contact/`);
  await page.click("form.contact-form button[type=submit]");
  await page.waitForTimeout(100);
  const r = await page.evaluate(() => {
    const bad = document.querySelector<HTMLElement>("form.contact-form [aria-invalid=true]");
    const d = bad?.getAttribute("aria-describedby");
    return { focused: !!bad && document.activeElement === bad, described: !!d && !!document.getElementById(d)?.textContent?.trim(), req: bad?.getAttribute("aria-required") };
  });
  expect(r.focused && r.described, "/contact/ validation", `focus/aria-describedby wrong: ${JSON.stringify(r)}`);
  expect(r.req === "true", "/contact/ validation", "required not exposed");
  await runAxe(page, "/contact/ validation error @375");
}

async function motionChecks(page: Page, origin: string): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${origin}/`);
  const r = await page.evaluate(() => {
    const els = [...document.querySelectorAll(".btn, .panel-button, summary, .menu-link")] as HTMLElement[];
    const moving = els.filter((e) => parseFloat(getComputedStyle(e).transitionDuration) > 0).length;
    return { moving, scroll: getComputedStyle(document.documentElement).scrollBehavior };
  });
  expect(r.moving === 0 && r.scroll !== "smooth", "reduced motion", `${r.moving} elements still transition; scroll-behavior ${r.scroll}`);
  await page.emulateMedia({ reducedMotion: "no-preference" });
}

// ---------------------------------------------------------------- colour contrast of the design tokens
function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
const ratio = (a: string, b: string): number => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};
function blend(fg: string, bg: string, alpha: number): string {
  const ch = (i: number): string => Math.round(parseInt(fg.slice(i, i + 2), 16) * alpha + parseInt(bg.slice(i, i + 2), 16) * (1 - alpha)).toString(16).padStart(2, "0");
  return `#${ch(1)}${ch(3)}${ch(5)}`;
}

export function tokenPairs(): Array<{ fg: string; bg: string; min: number; use: string }> {
  const css = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
  const t: Record<string, string> = {};
  for (const m of css.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) t[m[1]!] = m[2]!.toLowerCase();
  const T = (n: string): string => t[n] ?? (n.startsWith("#") ? n : "#ff00ff");
  const P: Array<[string, string, number, string]> = [];
  // text (4.5:1)
  for (const bg of ["cream", "white", "yellow", "mint", "sky", "blue-pale", "yellow-pale", "#ffd666"]) P.push(["ink", bg, 4.5, "body / button text"]);
  for (const bg of ["white", "cream", "blue-pale", "yellow-pale", "red-tint", "mint"]) {
    P.push(["blue", bg, 4.5, "links"], ["blue-dark", bg, 4.5, "link hover"], ["visited", bg, 4.5, "visited links"]);
  }
  P.push(["white", "blue", 4.5, "contact button, first panel button"], ["white", "blue-dark", 4.5, "contact button hover"]);
  for (const bg of ["white", "cream", "blue-pale"]) P.push(["muted", bg, 4.5, "tagline / secondary text"]);
  P.push(["muted", "#e6e2d6", 4.5, "disabled button text"]);
  for (const bg of ["red-tint", "white", "cream"]) P.push(["red", bg, 4.5, "error / banner text"]);
  P.push(["white", "green", 3, "second panel button icon (graphic)"], ["ink", "yellow", 3, "third panel button icon (graphic)"]);
  // UI components and graphics (3:1)
  for (const bg of ["white", "cream", "blue-pale", "yellow-pale", "yellow", "mint", "sky"]) P.push(["ink", bg, 3, "borders, focus ring, icons"]);
  for (const bg of ["white", "cream", "red-tint"]) P.push(["red-border", bg, 3, "error borders"]);
  P.push(["yellow", "ink", 3, "checked mark on filled choice mark"]);
  P.push(["blue", "white", 3, "link-button underline / panel button edge"], ["green", "white", 3, "panel button edge"]);
  const out = P.map(([f, b, min, use]) => ({ fg: T(f), bg: T(b), min, use: `${use} (${f} on ${b})` }));
  // .doc-static: ink at 0.85 opacity on mint (a non-interactive item, shown for completeness)
  out.push({ fg: blend(T("ink"), T("mint"), 0.85), bg: T("mint"), min: 4.5, use: "static document item, opacity .85 (ink on mint)" });
  return out;
}

function contrastReport(): void {
  const rows = tokenPairs().map((p) => ({ ...p, r: ratio(p.fg, p.bg) }));
  for (const r of rows) {
    checksRun++;
    if (r.r < r.min) fail("colour contrast", `${r.use}: ${r.fg} on ${r.bg} is ${r.r.toFixed(2)}:1, needs ${r.min}:1`);
  }
  const lowest = [...rows].sort((a, b) => a.r / a.min - b.r / b.min).slice(0, 3);
  notes.push(`contrast: ${rows.length} token pairs checked; tightest: ${lowest.map((l) => `${l.use} ${l.r.toFixed(2)} (needs ${l.min})`).join("; ")}`);
}

// ---------------------------------------------------------------- link purpose (captured text: reported, never changed)
const VAGUE = /^(here|click here|click|this|this link|this page|link|more|read more|it|that)$/i;
function linkPurposeReport(): void {
  const hits = new Map<string, number>();
  const perFile = new Map<string, number>();
  let total = 0;
  const visit = (v: unknown, file: string, where: string): void => {
    if (typeof v === "string") {
      const texts = [...v.matchAll(/<a\s[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => m[1]!.replace(/<[^>]*>/g, ""), )
        .concat([...v.matchAll(/\[([^\]]*)\]\([^)]*\)/g)].map((m) => m[1]!));
      for (const t of texts) {
        total++;
        const clean = t.replace(/[\s\u00a0]+/g, " ").replace(/[.,:;!?"“”]+$/g, "").trim();
        if (VAGUE.test(clean)) perFile.set(file, (perFile.get(file) ?? 0) + 1);
        if (VAGUE.test(clean)) hits.set(`${file} ${where}: "${clean}"`, (hits.get(`${file} ${where}: "${clean}"`) ?? 0) + 1);
      }
    } else if (Array.isArray(v)) v.forEach((x, i) => visit(x, file, where === "" ? `[${i}]` : where));
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      const here = typeof o["id"] === "string" && /^S\d+$/.test(o["id"]) ? String(o["id"]) : typeof o["anchor"] === "string" ? `faq#${o["anchor"]}` : where;
      for (const k of Object.keys(o)) visit(o[k], file, here);
    }
  };
  for (const f of ["pages/home", "pages/start-here", "pages/about", "pages/faq", "pages/contact", "apps/eligibility", "apps/petition"]) {
    visit(JSON.parse(readFileSync(join(ROOT, `content/${f}.json`), "utf8")), f, "");
  }
  const n = [...hits.values()].reduce((a, b) => a + b, 0);
  notes.push(`link purpose (captured text, not changed): ${n} of ${total} links read "here"/"click here"/similar; by file: ${[...perFile].map(([k, c]) => `${k} ${c}`).join(", ") || "none"} (${hits.size} distinct places; run with A11Y_LINKS=1 to list them)`);
  if (process.env["A11Y_LINKS"]) for (const [k, c] of hits) notes.push(`  vague link: ${k} x${c}`);
}

// ---------------------------------------------------------------- main
async function main(): Promise<void> {
  if (!existsSync(join(DIST, "index.html"))) {
    console.error("dist/ is missing. Run `npm run build:test` first.");
    process.exit(2);
  }
  const { server, origin } = await serve();
  const browser: Browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
    // Only the local server is reachable.
    await ctx.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
    const page = await ctx.newPage();

    contrastReport();
    linkPurposeReport();
    for (const w of WIDTHS) for (const p of PAGES) await pageChecks(page, origin, p, w);
    await faqChecks(page, origin);
    await menuChecks(page, origin);
    await contactChecks(page, origin);
    await motionChecks(page, origin);
    // reflow at 320 px (100 % text) and text at 200 % (18px root -> 36px) at 1280 and 640 px, on every page including the apps
    for (const p of PAGES) {
      await page.goto(origin + p);
      await page.waitForLoadState("load");
      await overflowAt(page, `${p} reflow`, 320);
      await overflowAt(page, `${p} text 200%`, 1280, "html{font-size:36px !important}");
      await overflowAt(page, `${p} text 200% @640`, 640, "html{font-size:36px !important}");
    }
    for (const app of ["eligibility", "petition"] as const) for (const w of WIDTHS) await appChecks(page, origin, app, w);
    await loopDeleteFocus(page, origin, (s) => `eligibility: ${s}`);
  } finally {
    await browser.close();
    server.close();
  }

  // ---- report
  const bad = findings.filter((f) => f.impact === "serious" || f.impact === "critical");
  const minor = findings.filter((f) => !(f.impact === "serious" || f.impact === "critical"));
  const byWhere = new Map<string, Finding[]>();
  for (const f of findings) byWhere.set(f.where, [...(byWhere.get(f.where) ?? []), f]);
  console.log(`\naxe-core: ${findings.length} violation(s) (${bad.length} serious/critical) across all pages and states`);
  for (const [where, fs] of byWhere) {
    console.log(`\n  ${where}`);
    for (const f of fs) {
      console.log(`    [${f.impact}] ${f.id}: ${f.help}`);
      for (const n of f.nodes) console.log(`        ${n}`);
    }
  }
  const appStates = states.filter((x) => /^(eligibility|petition) /.test(x));
  console.log(`\nStates audited with axe: ${states.length} (${states.length - appStates.length} page states, ${appStates.length} interview states)`);
  if (process.env["A11Y_STATES"]) for (const x of states) console.log(`    ${x}`);
  console.log(`\nChecks: ${checksRun} run, ${checkFailures.length} failed`);
  for (const f of checkFailures) console.log(`  FAIL ${f}`);
  for (const n of notes) console.log(`  note ${n}`);
  console.log(minor.length ? `\n${minor.length} moderate/minor axe finding(s) listed above (do not fail the run).` : "");
  const failed = bad.length > 0 || checkFailures.length > 0;
  console.log(failed ? "\nA11Y AUDIT FAILED" : "\nA11Y AUDIT PASSED");
  process.exit(failed ? 1 : 0);
}

void main();
