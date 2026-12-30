// End-to-end check that what a person types and clicks ends up in the PDFs they download. Not part of `npm test`.
//
//   npm run build:test && npm run e2e
//   node scripts/e2e-documents.ts [baseUrl] [--out <dir>] [--only <scenario>] [--skip-turnstile]
//
// Without a base URL it runs `wrangler dev` on the already built dist/ (started here, stopped afterwards). Scenarios are
// tests/fixtures/e2e/*.json (plus a phone-width run and a Continue later run of scenario c). Every step goes through the UI.
// Every downloaded PDF is (1) compared with the same document built in Node from the same answers and (2) searched for the
// typed answers. Nothing is ever sent from the contact or feedback forms. Answer values are never printed.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import type { Answers, App, State } from "../src/engine/index.ts";
import { formatPrintoutDate } from "../src/pdf/eligibility-printout.ts";
import { templateKeyFor } from "../src/pdf/petition/templates.ts";
import { downloadName } from "../src/apps/documents.ts";
import { INSTALLMENT_BLOCK } from "./lib/added-screens.ts";
import { comparePdfs, extractedText } from "./lib/e2e/compare.ts";
import {
  clickAndMove, continueButton, currentScreenId, downloadButtons, expectScreen, fillScreen, screenForBlock, screenSection,
} from "./lib/e2e/driver.ts";
import { buildInNode, loadApp, nodeState, offeredAt, root, type AppKey, type Step } from "./lib/e2e/replay.ts";
import { CAPTION_VARS, GLOBAL_VARS, checkTyped, type Typed } from "./lib/e2e/typed.ts";

const PORT = 8799;

// ---- arguments ---------------------------------------------------------------------------------------------------------
const args = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const outArg = option("--out");
const only = option("--only");
const skipTurnstile = args.includes("--skip-turnstile");
const remote = args.find((a) => !a.startsWith("--"));
const base = (remote ?? `http://127.0.0.1:${PORT}`).replace(/\/$/, "");
const out = outArg ?? mkdtempSync(join(tmpdir(), "e2e-documents-"));
mkdirSync(out, { recursive: true });

// ---- scenarios ---------------------------------------------------------------------------------------------------------
interface Scenario {
  name: string;
  app: AppKey;
  steps: Step[];
  viewport: { width: number; height: number };
  /** Use Continue later after this many steps and finish in a new browser context. */
  resumeAfter?: number;
}

const DESKTOP = { width: 1280, height: 900 };

function scenarios(): Scenario[] {
  const dir = join(root, "tests/fixtures/e2e");
  const list: Scenario[] = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const d = JSON.parse(readFileSync(join(dir, f), "utf8")) as { app?: AppKey; steps: Step[] };
      return { name: f.replace(/\.json$/, ""), app: d.app ?? "petition", steps: d.steps, viewport: DESKTOP };
    });
  const c = list.find((s) => s.name.startsWith("c-"))!;
  list.push({ ...c, name: "l-phone-390x800", viewport: { width: 390, height: 800 } });
  if (!skipTurnstile) list.push({ ...c, name: "n-continue-later", resumeAfter: Math.floor(c.steps.length / 2) });
  list.sort((a, b) => a.name.localeCompare(b.name));
  return only ? list.filter((s) => s.name === only || s.name.startsWith(`${only}-`)) : list;
}

// ---- what has been typed so far ------------------------------------------------------------------------------------------
/** A model of the session from the driver's own keystrokes (not from the engine). */
class Model {
  globals = new Map<string, string>();
  items: Map<string, string>[] = [];
  current: Map<string, string> | null = null;
  superseded: Typed[] = [];

  record(answers: Answers): void {
    for (const [v, value] of Object.entries(answers)) {
      if (typeof value !== "string") continue;
      let into = this.globals;
      if (!GLOBAL_VARS.has(v)) {
        if (!this.current) this.items.push((this.current = new Map()));
        into = this.current;
      }
      const old = into.get(v);
      if (old !== undefined && old !== value) this.superseded.push({ var: v, value: old });
      into.set(v, value);
    }
  }

  expected(documentKey: string): { present: Typed[]; absent: Typed[] } {
    const list = (m: Map<string, string>): Typed[] => [...m].map(([v, value]) => ({ var: v, value }));
    const absent = [...this.superseded];
    let item: Map<string, string> | null = this.current;
    if (documentKey === "in-forma-pauperis") item = this.items.length === 1 ? this.items[0]! : null;
    if (documentKey === "redocket" || documentKey === "sample-petition") item = null;
    for (const other of this.items) {
      if (other === item) continue;
      for (const t of list(other)) if (documentKey !== "in-forma-pauperis" || CAPTION_VARS.includes(t.var)) absent.push(t);
    }
    return { present: [...list(this.globals), ...(item ? list(item) : [])], absent };
  }
}

// ---- one scenario ------------------------------------------------------------------------------------------------------
interface Result {
  name: string;
  documents: number;
  passed: number;
  failures: string[];
}

interface Saved {
  scenario: string;
  screen: string;
  button: string;
  suggested: string;
  file: string;
}
const index: Saved[] = [];
/** The documents of each scenario's last screen with documents, for the Continue later equality check. */
const finals = new Map<string, Uint8Array[]>();

async function downloadAll(app: App, page: Page, sc: Scenario, state: State, model: Model, result: Result): Promise<void> {
  const offered = offeredAt(app, state);
  const screen = await currentScreenId(page);
  const buttons = downloadButtons(page);
  const shown = await buttons.count();
  if (shown !== offered.length) result.failures.push(`${screen}: ${shown} download buttons, expected ${offered.length}`);
  else if (shown > 0) result.passed++;
  if (shown === 0 || offered.length === 0) return;
  const bytesHere: Uint8Array[] = [];
  for (let i = 0; i < Math.min(shown, offered.length); i++) {
    const o = offered[i]!;
    const button = buttons.nth(i);
    const label = ((await button.textContent()) ?? "").trim();
    const key = sc.app === "petition" ? templateKeyFor(o.globalTemplateId) : `eligibility-${o.globalTemplateId.replace("*", "-")}`;
    const at = `${screen} ${key}`;
    let downloaded: Uint8Array;
    let suggested: string;
    try {
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 30_000 }), button.click()]);
      suggested = download.suggestedFilename();
      const nth = String(index.filter((s) => s.scenario === sc.name).length + 1).padStart(2, "0");
      const file = join(sc.name, `${nth}-${screen}-${key}.pdf`);
      mkdirSync(join(out, sc.name), { recursive: true });
      await download.saveAs(join(out, file));
      downloaded = new Uint8Array(readFileSync(join(out, file)));
      index.push({ scenario: sc.name, screen, button: label, suggested, file });
    } catch {
      const alerts = await screenSection(page).getByRole("alert").allTextContents();
      result.failures.push(`${at}: no download. ${alerts.join(" | ")}`);
      continue;
    }
    result.documents++;
    bytesHere.push(downloaded);
    const check = (problems: string[]): void => {
      if (problems.length === 0) result.passed++;
      else result.failures.push(...problems.slice(0, 12).map((p) => `${at}: ${p}`), ...(problems.length > 12 ? [`${at}: ${problems.length - 12} more`] : []));
    };
    // Chromium may rewrite characters of the offered name, so only compare what both keep.
    const plain = (s: string) => s.replace(/[^A-Za-z0-9.]/g, "");
    check(plain(suggested) === plain(downloadName(o.filename)) ? [] : ["suggested file name differs from the one offered"]);

    const expected = await buildInNode(app, state, o);
    check(await comparePdfs(downloaded, expected.bytes));

    if (sc.app === "petition") {
      const { present, absent } = model.expected(key);
      const report = checkTyped(downloaded, key, present, absent);
      result.passed += report.checked - report.failures.length;
      result.failures.push(...report.failures.map((f) => `${at}: ${f}`));
    } else {
      const text = extractedText(downloaded, ["-layout"]).replace(/\s+/g, " ");
      const typed = [...model.current?.values() ?? []];
      check(typed.every((t) => text.includes(t)) && typed.length > 0 ? [] : ["typed label not found in the PDF text"]);
      check(text.includes(formatPrintoutDate(new Date())) ? [] : ["today's date not found in the PDF text"]);
    }
    // PLACEMENT-ORACLE HOOK: each downloaded PDF (`downloaded`, `key`, `model.expected(key)`) can be passed to
    // tests/helpers/placement.ts here once it exists, to check that every answer sits in its own blank.
  }
  finals.set(sc.name, bytesHere);
}

/** Open Continue later, copy the link, and open it in a new browser context. */
async function resume(app: App, browser: Browser, page: Page, sc: Scenario, screen: string): Promise<Page> {
  const s = app.content.strings;
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  await page.getByRole("button", { name: s["save-and-continue.continue-later"]!, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: s["save-and-continue.copy-link-link-portion"]!, exact: true }).click();
  await dialog.getByText(s["save-and-continue.link-copied"]!).waitFor({ timeout: 40_000 });
  const link = await page.evaluate(() => navigator.clipboard.readText());
  if (!link.includes("#r=")) throw new Error("Continue later did not copy a link");
  await page.context().close();
  const next = await newPage(browser, sc);
  await next.goto(link, { waitUntil: "load" });
  await hydrated(next);
  await expectScreen(next, screen);
  return next;
}

const pageErrors: string[] = [];

/**
 * The page is server-rendered, so its buttons are visible before the app's script has taken over; a click before that does
 * nothing. Astro removes the `ssr` attribute from the island once it is hydrated. On a remote site this takes noticeably longer
 * than on localhost.
 */
async function hydrated(page: Page): Promise<void> {
  await page.locator("astro-island:not([ssr])").first().waitFor({ state: "attached", timeout: 30_000 });
}

async function newPage(browser: Browser, sc: Scenario): Promise<Page> {
  const context: BrowserContext = await browser.newContext({ viewport: sc.viewport, acceptDownloads: true });
  const page = await context.newPage();
  page.on("pageerror", (e) => pageErrors.push(`${sc.name}: uncaught page error ${e.name}`));
  return page;
}

async function run(browser: Browser, sc: Scenario): Promise<Result> {
  const app = loadApp(sc.app);
  const result: Result = { name: sc.name, documents: 0, passed: 0, failures: [] };
  const model = new Model();
  let page = await newPage(browser, sc);
  let at = "start";
  try {
    await page.goto(`${base}/${sc.app}/`, { waitUntil: "load" });
    await hydrated(page);
    await screenSection(page).waitFor();
    for (let i = 0; i < sc.steps.length; i++) {
      const [block, answers] = sc.steps[i]!;
      at = `step ${i + 1} (${block})`;
      // The added installment screen: a scenario without a step for it just presses Continue.
      const added = app.content.screens.find((x) => x.blockId === INSTALLMENT_BLOCK);
      if (added && block !== INSTALLMENT_BLOCK && block !== "BACK" && (await currentScreenId(page)) === added.id) {
        await clickAndMove(page, continueButton(app, page));
      }
      const strings = app.content.strings;
      const button = (name: string) => screenSection(page).getByRole("button", { name, exact: true });
      if (block === "BACK") {
        await clickAndMove(page, page.getByRole("button", { name: strings["back"]!, exact: true }));
        const dialog = page.getByRole("dialog");
        if (await dialog.count()) throw new Error("unexpected confirmation on Back");
      } else if (block === "REPEAT_LOOP") {
        model.current = null;
        await clickAndMove(page, button(strings["loops.add"]!));
      } else if (block === "TERMINATE_LOOP") {
        await clickAndMove(page, button(strings["loops.continue"]!));
      } else if (block.startsWith("EDIT_LOOP")) {
        const n = Number(block.split(" ")[1]);
        model.current = model.items[n]!;
        await clickAndMove(page, button(`${strings["loops.edit"]} ${n + 1}`));
      } else if (answers === null) {
        await expectScreen(page, screenForBlock(app, block).id);
        await clickAndMove(page, button(strings["loops.continue"]!));
      } else {
        const screen = screenForBlock(app, block);
        await expectScreen(page, screen.id);
        result.passed++;
        await fillScreen(app, page, screen, answers);
        // Only what was typed: choices are clicked, not typed.
        model.record(Object.fromEntries(Object.entries(answers).filter(([v]) => screen.fields.some((f) => f.var === v && (f.datatype === "text" || f.datatype === "area")))));
        await clickAndMove(page, continueButton(app, page));
      }
      const state = nodeState(app, sc.steps, i + 1);
      // replayPath passes the added screen on its own; the page is still showing it until the next step.
      const shown = await currentScreenId(page);
      if (shown !== state.screen && shown !== added?.id) throw new Error(`the page shows ${shown}, the engine replay ${state.screen}`);
      // On the added screen itself there is nothing to download (the Node state is already past it).
      if (shown !== added?.id) await downloadAll(app, page, sc, state, model, result);
      if (i + 1 === sc.resumeAfter) page = await resume(app, browser, page, sc, state.screen);
    }
  } catch (e) {
    // First line only: Playwright's call log repeats typed values.
    result.failures.push(`${at}: ${(e instanceof Error ? e.message : String(e)).split("\n")[0]}`);
  } finally {
    await page.context().close().catch(() => {});
  }
  return result;
}

// ---- server ------------------------------------------------------------------------------------------------------------
async function up(): Promise<boolean> {
  try {
    return (await fetch(`${base}/robots.txt`)).ok;
  } catch {
    return false;
  }
}
async function startServer(): Promise<ChildProcess | undefined> {
  if (remote) return undefined;
  if (await up()) throw new Error(`something already answers on port ${PORT}; stop it or pass its URL`);
  const child = spawn("npx", ["wrangler", "dev", "--port", String(PORT), "--ip", "127.0.0.1"], { cwd: root, stdio: "ignore", detached: true });
  for (let i = 0; i < 90; i++) {
    if (await up()) return child;
    await new Promise((r) => setTimeout(r, 1000));
  }
  stopServer(child);
  throw new Error("wrangler dev did not start (run `npm run build:test` first)");
}
/** Only the process group started here. */
function stopServer(child: ChildProcess | undefined): void {
  if (!child?.pid) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
}

/** A deployed site must serve exactly the repository's templates. */
async function checkDeployedTemplates(): Promise<string[]> {
  const failures: string[] = [];
  for (const dir of ["petition", "petition/official", "eligibility", "fonts"]) {
    for (const f of readdirSync(join(root, "templates", dir))) {
      if (!(f.endsWith(".pdf") || f === "index.json" || f === "NotoSans-Regular.ttf")) continue;
      const res = await fetch(`${base}/app-files/${dir}/${f}`);
      const same = res.ok && Buffer.from(await res.arrayBuffer()).equals(readFileSync(join(root, "templates", dir, f)));
      if (!same) failures.push(`/app-files/${dir}/${f} is not byte-identical to the repository (status ${res.status})`);
    }
  }
  return failures;
}

// ---- main --------------------------------------------------------------------------------------------------------------
async function main(): Promise<void> {
  const started = Date.now();
  const list = scenarios();
  if (list.length === 0) throw new Error(`no scenario matches ${only}`);
  const server = await startServer();
  let browser: Browser | undefined;
  const results: Result[] = [];
  try {
    if (remote) {
      const failures = await checkDeployedTemplates();
      results.push({ name: "deployed-templates", documents: 0, passed: failures.length === 0 ? 1 : 0, failures });
    }
    browser = await chromium.launch();
    for (const sc of list) {
      console.log(`-- ${sc.name}`);
      const r = await run(browser, sc);
      if (sc.resumeAfter !== undefined) {
        // The resumed run must end with the same documents as the uninterrupted scenario c.
        const whole = list.find((s) => s.name.startsWith("c-"));
        const a = whole && finals.get(whole.name);
        const b = finals.get(sc.name);
        if (a && b) {
          if (a.length !== b.length) r.failures.push(`resumed run ends with ${b.length} documents, uninterrupted with ${a.length}`);
          else {
            for (let i = 0; i < a.length; i++) {
              const d = await comparePdfs(b[i]!, a[i]!);
              if (d.length === 0) r.passed++;
              else r.failures.push(...d.slice(0, 8).map((p) => `resumed vs uninterrupted, document ${i + 1}: ${p}`));
            }
          }
        } else if (whole) r.failures.push("no final documents to compare with the uninterrupted run");
      }
      for (const f of r.failures) console.log(`   FAIL ${f}`);
      results.push(r);
    }
  } finally {
    await browser?.close();
    stopServer(server);
  }
  for (const e of new Set(pageErrors)) results.push({ name: e, documents: 0, passed: 0, failures: [e] });
  writeFileSync(join(out, "index.json"), `${JSON.stringify(index, null, 1)}\n`);

  const width = Math.max(...results.map((r) => r.name.length));
  console.log(`\n${"scenario".padEnd(width)}  documents  passed  failed`);
  for (const r of results) console.log(`${r.name.padEnd(width)}  ${String(r.documents).padStart(9)}  ${String(r.passed).padStart(6)}  ${String(r.failures.length).padStart(6)}`);
  const sum = (f: (r: Result) => number) => results.reduce((n, r) => n + f(r), 0);
  console.log(`${"total".padEnd(width)}  ${String(sum((r) => r.documents)).padStart(9)}  ${String(sum((r) => r.passed)).padStart(6)}  ${String(sum((r) => r.failures.length)).padStart(6)}`);
  console.log(`\nPDFs and index.json: ${out}\n${Math.round((Date.now() - started) / 1000)} s`);
  process.exit(sum((r) => r.failures.length) > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message.split("\n")[0] : e);
  process.exit(1);
});
