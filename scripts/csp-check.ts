// Repeatable Content-Security-Policy check in a real browser. Not part of `npm test`. Run: `npm run build:test && npm run csp`.
//
// Serves the built site with `wrangler dev` (started here and stopped afterwards, unless something already answers on the port; pass a
// base URL as the first argument to test another server instead, e.g. `npm run csp -- http://localhost:8787`), then drives Chromium
// through every page, a few screens of each interview app, the Continue later dialog, a PDF download and the mobile menu.
// FAILS on any `securitypolicyviolation` event, any CSP console message, any uncaught page error, and any console error.
// The local server uses Cloudflare's always-pass Turnstile TEST key, so the Turnstile widget really loads (it is checked below).
// Never types real data: only the literal "Test" and "Test text".
import { spawn, type ChildProcess } from "node:child_process";
import { chromium, type Browser, type Page } from "playwright";

const PORT = 8787;
const arg = process.argv.slice(2).find((a) => !a.startsWith("--"));
const base = arg ?? `http://localhost:${PORT}`;

const problems: string[] = [];
const log: string[] = [];
let where = "start";
let probing = false; // true during the deliberate violation of the positive control
const fail = (what: string): void => void problems.push(`[${where}] ${what}`);
const step = (name: string): void => {
  where = name;
  log.push(name);
  console.log(`-- ${name}`);
};
const expect = (cond: unknown, what: string): void => {
  if (!cond) fail(what);
};

// ---------------------------------------------------------------- server
async function up(): Promise<boolean> {
  try {
    return (await fetch(`${base}/robots.txt`)).ok;
  } catch {
    return false;
  }
}
async function startServer(): Promise<ChildProcess | undefined> {
  if (arg || (await up())) return undefined;
  // Top-level (dev) config on purpose: it carries Cloudflare's always-pass Turnstile test key, which also works on localhost.
  const child = spawn("npx", ["wrangler", "dev", "--port", String(PORT), "--ip", "127.0.0.1"], { stdio: "ignore", detached: true });
  for (let i = 0; i < 90; i++) {
    if (await up()) return child;
    await new Promise((r) => setTimeout(r, 1000));
  }
  stopServer(child);
  throw new Error("wrangler dev did not start");
}
function stopServer(child: ChildProcess | undefined): void {
  if (!child?.pid) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
}

// ---------------------------------------------------------------- driving the apps (same answer rules as scripts/a11y-audit.ts)
async function fill(page: Page, printout: boolean): Promise<void> {
  for (let pass = 0; pass < 2; pass++) {
    for (const g of await page.$$(".screen .q-field")) {
      const radios = await g.$$("input[type=radio]");
      if (radios.length) {
        let pick = 0;
        if (printout) {
          const sid = await page.evaluate(() => document.querySelector<HTMLElement>(".screen")?.dataset["screen"]);
          if (sid === "S15") pick = radios.length - 1; // convicted in the last 5 years? No
          if (sid === "S22") {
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
        for (const b of printout ? boxes : boxes.slice(0, 1)) await b.check({ force: true });
        continue;
      }
      const t = await g.$("textarea");
      if (t) await t.fill("Test text");
      else await (await g.$("input[type=text]"))?.fill("Test");
    }
  }
}

/** Presses Continue up to `max` times; stops early at a screen with documents (when `untilDocs`) or when there is no Continue. */
async function walk(page: Page, max: number, printout: boolean, untilDocs: boolean): Promise<number> {
  for (let i = 0; i < max; i++) {
    if (untilDocs && (await page.$(".doc-button"))) return i;
    if (await page.$(".loop-item, [data-action=add]")) {
      if (!(await page.$(".loop-item"))) await page.click("[data-action=add]");
      else await page.click("[data-action=continue]");
    } else {
      await fill(page, printout);
      const btn = await page.$("button[data-action=continue]");
      if (!btn) return i;
      await btn.click();
    }
    await page.waitForTimeout(70);
  }
  return max;
}

/**
 * The Turnstile widget rendered and the challenge frame ran: with Cloudflare's always-pass test key it hands out a token, which it
 * can only do if its script loaded (script-src) and its challenge iframe loaded (frame-src). The iframe itself sits in a closed shadow
 * root, so the token field is what is checked.
 */
async function expectTurnstile(page: Page, within: string): Promise<void> {
  try {
    await page.waitForFunction((sel) => [...document.querySelectorAll<HTMLInputElement>(`${sel} input[name="cf-turnstile-response"]`)].some((i) => i.value.length > 0), within, { timeout: 25_000 });
  } catch {
    fail(`Turnstile in ${within} produced no token (script or frame blocked?)`);
  }
}

// ---------------------------------------------------------------- main
async function main(): Promise<void> {
  const server = await startServer();
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    await context.exposeBinding("__cspViolation", (_src, d: string) => fail(`CSP violation: ${d}`));
    // Runs in every frame of every page before its scripts. Only the violated directive and URL are reported, never page content.
    await context.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", (e) => {
        const f = e as SecurityPolicyViolationEvent;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        void (window as any).__cspViolation(`${f.violatedDirective} blocked ${f.blockedURI || "inline"} (${f.sourceFile || "page"}:${f.lineNumber})`);
      });
    });
    const page = await context.newPage();
    page.on("console", (m) => {
      if (probing) return;
      if (m.type() === "error" || /content security policy|refused to/i.test(m.text())) fail(`console ${m.type()}: ${m.text().slice(0, 300)}`);
    });
    page.on("pageerror", (e) => fail(`uncaught error: ${e.message.slice(0, 300)}`));
    page.on("requestfailed", (r) => {
      const u = new URL(r.url());
      if (u.origin === new URL(base).origin || u.hostname === "challenges.cloudflare.com") fail(`request failed: ${u.pathname} ${r.failure()?.errorText ?? ""}`);
    });

    const go = async (path: string): Promise<void> => {
      step(path);
      const res = await page.goto(base + path, { waitUntil: "load" });
      expect(res?.ok(), `${path} returned ${res?.status()}`);
      const csp = res?.headers()["content-security-policy"] ?? "";
      expect(csp.includes("script-src") && !/unsafe-(inline|eval)/.test(csp), `${path} has no strict Content-Security-Policy header`);
    };

    // Plain pages
    await go("/");
    await go("/start-here/");
    await go("/faq/");
    const id = await page.evaluate(() => document.querySelector("details.faq-item[id]")?.id ?? "");
    expect(id, "no FAQ item with an id to open by #hash");
    step(`/faq/#${id}`);
    await page.goto(`${base}/faq/#${id}`);
    await page.reload();
    expect(await page.evaluate((i) => (document.getElementById(i) as HTMLDetailsElement | null)?.open === true, id), "FAQ item named in the URL hash did not open (open-hash.js blocked?)");

    // Mobile menu at 375 px (site-menu.js)
    step("mobile menu @375");
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(`${base}/`);
    const toggle = page.locator("button.menu-toggle");
    expect(await toggle.count(), "menu toggle was not created (site-menu.js blocked?)");
    await toggle.click();
    expect(await toggle.getAttribute("aria-expanded") === "true", "menu toggle did not open the menu");
    await toggle.click();
    expect(await toggle.getAttribute("aria-expanded") === "false", "menu toggle did not close the menu");
    await page.setViewportSize({ width: 1280, height: 900 });

    // Contact page with Turnstile
    await go("/contact/");
    await expectTurnstile(page, "form.contact-form");

    // Interview apps
    for (const app of ["eligibility", "petition"] as const) {
      await go(`/${app}/`);
      await page.waitForSelector(".screen");
      step(`${app}: walk screens`);
      const n = await walk(page, 6, false, false);
      expect(n >= 3, `${app}: only ${n} screens could be passed`);
      step(`${app}: Continue later dialog`);
      await page.click(".btn-later");
      await page.waitForSelector("dialog.later[open]");
      await expectTurnstile(page, "dialog.later");
      await page.keyboard.press("Escape");
      await page.waitForSelector("dialog.later", { state: "detached" });
    }

    // A PDF generated in the browser from the eligibility printout path, saved through a blob: URL
    await go("/eligibility/");
    await page.waitForSelector(".screen");
    step("eligibility: printout path");
    await walk(page, 60, true, true);
    if (await page.$(".doc-button")) {
      step("eligibility: generate and download PDF");
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 30_000 }), page.click(".doc-button")]);
      expect(download.suggestedFilename().endsWith(".pdf"), `download is ${download.suggestedFilename()}`);
      await page.waitForTimeout(500);
    } else fail("eligibility: the printout walk never reached a screen with documents");

    // Our own mirrored PDF is served with the policy and still downloadable/navigable
    step("mirrored PDF headers");
    const pdf = await context.request.get(`${base}/wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf`);
    expect(pdf.ok() && (pdf.headers()["content-type"] ?? "").includes("pdf"), `mirrored PDF status ${pdf.status()}`);
    expect(!!pdf.headers()["content-security-policy"], "mirrored PDF has no CSP header");
    // Positive control: the policy really is enforced (an injected inline script must be blocked), so "no violations" means something.
    step("control: injected inline script is blocked");
    await go("/");
    probing = true;
    const blocked = await page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          // The page-level reporter would count this deliberate violation as a failure; swallow it for the probe.
          document.addEventListener("securitypolicyviolation", (e) => { e.stopImmediatePropagation(); resolve(true); }, { capture: true, once: true });
          const s = document.createElement("script");
          s.textContent = "window.__probe = 1";
          document.head.appendChild(s);
          setTimeout(() => resolve(false), 1000);
        }),
    );
    await page.waitForTimeout(200);
    probing = false;
    expect(blocked, "an injected inline script was NOT blocked: the policy is not being enforced");
    step("API headers");
    const api = await context.request.get(`${base}/api/none`);
    expect(api.headers()["content-security-policy"] === "default-src 'none'; frame-ancestors 'none'", "API response lacks the minimal CSP");
  } finally {
    await browser?.close();
    stopServer(server);
  }
  console.log(`\n${log.length} steps run.`);
  if (problems.length > 0) {
    console.error(`\nFAILED: ${problems.length} problem(s)\n  ${[...new Set(problems)].join("\n  ")}`);
    process.exit(1);
  }
  console.log("No CSP violations, console errors or page errors.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
