// @vitest-environment happy-dom
// The contact form (src/components/ContactForm.astro + src/lib/client/contact-form.ts). The markup is taken from the built page
// (dist/contact/index.html, built by `npm run build:test`), so the real Astro output is what runs here.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import * as cheerio from "cheerio";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initContactForm } from "../src/lib/client/contact-form.ts";
import { CONTACT_ERROR, CONTACT_INVALID, CONTACT_REQUIRED, CONTACT_SENT } from "../src/ui-strings.ts";
import { installFakeApi, json, removeFakeTurnstile, type FakeApi } from "./helpers/fake-api.ts";
import { settle, waitFor, watchPrivacy } from "./helpers/client-dom.ts";

const DIST = process.env["DIST_DIR"] ?? join(import.meta.dirname, "..", "dist");
const formHtml = (): string => {
  const $ = cheerio.load(readFileSync(join(DIST, "contact", "index.html"), "utf8"));
  return $.html($("form.contact-form"));
};

let api: FakeApi;
let form: HTMLFormElement;
beforeEach(async () => {
  api = installFakeApi();
  document.body.innerHTML = formHtml();
  form = document.querySelector("form")!;
  initContactForm(form);
  await settle();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  removeFakeTurnstile();
  document.body.innerHTML = "";
});

const f = (role: string): HTMLInputElement => form.querySelector<HTMLInputElement>(`[data-field=${role}]`)!;
const fill = (name = "Pat", email = "pat@example.com", message = "Hello there"): void => {
  f("name").value = name;
  f("email").value = email;
  f("message").value = message;
};
const submit = async (): Promise<void> => {
  form.querySelector<HTMLButtonElement>("button[type=submit]")!.click();
  await settle();
};
const alertText = (): string => form.querySelector("[role=alert]")?.textContent ?? "";

describe("markup", () => {
  it("has the three captured fields, a honeypot hidden from people and assistive tech, and no leftover disabled state", () => {
    expect(form.hasAttribute("data-not-wired")).toBe(false);
    expect(form.querySelector("button[type=submit]")!.hasAttribute("disabled")).toBe(false);
    const hp = form.querySelector<HTMLInputElement>('input[name="website"]')!;
    expect(hp.closest("[aria-hidden=true]")).not.toBeNull();
    expect(hp.getAttribute("tabindex")).toBe("-1");
    expect(hp.getAttribute("autocomplete")).toBe("off");
    expect(hp.type).toBe("text");
    expect(form.querySelectorAll("label")).toHaveLength(3);
    expect(f("name").getAttribute("aria-required")).toBe("true");
    expect(f("message").getAttribute("aria-required")).toBe("true");
    expect(f("email").getAttribute("aria-required")).toBeNull();
  });
  it("renders the Turnstile widget in the form", () => {
    expect(api.turnstile.renders).toBe(1);
  });
});

describe("validation", () => {
  it("shows accessible inline errors for the two required fields, focuses the first, and sends nothing", async () => {
    f("email").value = "pat@example.com";
    await submit();
    for (const r of ["name", "message"]) {
      const err = form.querySelector<HTMLElement>(`[data-error-for=${r}]`)!;
      expect(err.hidden).toBe(false);
      expect(err.textContent).toBe(CONTACT_REQUIRED);
      expect(f(r).getAttribute("aria-invalid")).toBe("true");
      expect(f(r).getAttribute("aria-describedby")).toBe(err.id);
    }
    expect(form.querySelector<HTMLElement>("[data-error-for=email]")!.hidden).toBe(true);
    expect(document.activeElement).toBe(f("name"));
    expect(api.posts("/api/contact")).toHaveLength(0);
    // typing clears the error
    f("name").value = "P";
    f("name").dispatchEvent(new Event("input", { bubbles: true }));
    expect(f("name").getAttribute("aria-invalid")).toBeNull();
  });
  it("treats spaces only as empty", async () => {
    fill("   ", "", "  ");
    await submit();
    expect(api.posts("/api/contact")).toHaveLength(0);
  });
});

describe("sending", () => {
  it("posts { name, email, message, website, turnstileToken } to /api/contact", async () => {
    fill("  Pat ", "pat@example.com", "Hello\nthere");
    await submit();
    const posts = api.posts("/api/contact");
    expect(posts).toHaveLength(1);
    expect(JSON.parse(posts[0]!.body)).toEqual({ name: "Pat", email: "pat@example.com", message: "Hello\nthere", website: "", turnstileToken: "tok-1" });
  });
  it("sends what the honeypot holds (the server drops those)", async () => {
    fill();
    form.querySelector<HTMLInputElement>('input[name="website"]')!.value = "http://spam.example";
    await submit();
    expect(JSON.parse(api.posts("/api/contact")[0]!.body).website).toBe("http://spam.example");
  });
  it("while sending, the button shows the captured sending label and is aria-disabled (not disabled, so focus stays); a second press does nothing", async () => {
    let release!: (r: Response) => void;
    api.reply.contact = () => new Promise<Response>((r) => (release = r));
    fill();
    await submit();
    const btn = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
    expect(btn.textContent).toBe("Sending...");
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    expect(btn.disabled).toBe(false);
    btn.focus();
    btn.click();
    await settle();
    expect(document.activeElement).toBe(btn);
    expect(form.getAttribute("aria-busy")).toBe("true");
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    await settle();
    expect(api.posts("/api/contact")).toHaveLength(1);
    release(json({ ok: true }));
    await settle();
  });
  it("on success replaces the form with the confirmation in a status region and moves focus to it", async () => {
    fill();
    await submit();
    expect(document.querySelector("form")).toBeNull();
    const done = document.querySelector<HTMLElement>("[role=status]")!;
    expect(done.textContent).toBe(CONTACT_SENT);
    expect(document.activeElement).toBe(done);
    expect(api.turnstile.removes).toBe(1);
  });

  const failures: Array<[string, () => Response | Promise<Response>, string]> = [
    ["turnstile rejected", () => json({ ok: false, error: "turnstile" }, 400), CONTACT_ERROR],
    ["mail could not be sent (502)", () => json({ ok: false, error: "send" }, 502), CONTACT_ERROR],
    ["too many requests (429)", () => json({ ok: false, error: "rate" }, 429), CONTACT_ERROR],
    ["too large (413)", () => new Response("too big", { status: 413 }), CONTACT_ERROR],
    ["server error (500)", () => new Response("", { status: 500 }), CONTACT_ERROR],
    ["network down", () => { throw new TypeError("offline"); }, CONTACT_ERROR],
  ];
  for (const [name, reply, text] of failures) {
    it(`${name}: shows a role=alert error, keeps everything typed, resets Turnstile, and a retry works`, async () => {
      api.reply.contact = reply;
      fill("Pat", "pat@example.com", "A long message");
      await submit();
      expect(alertText()).toBe(text);
      expect(f("name").value).toBe("Pat");
      expect(f("email").value).toBe("pat@example.com");
      expect(f("message").value).toBe("A long message");
      const btn = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
      expect(btn.disabled).toBe(false);
      expect(btn.hasAttribute("aria-disabled")).toBe(false);
      expect(btn.textContent).toBe("Submit");
      expect(api.turnstile.resets).toBe(1);
      api.reply.contact = () => json({ ok: true });
      await submit();
      expect(api.posts("/api/contact")).toHaveLength(2);
      expect(JSON.parse(api.posts("/api/contact")[1]!.body).turnstileToken).toBe("tok-2"); // a fresh token
      expect(document.querySelector("[role=status]")!.textContent).toBe(CONTACT_SENT);
    });
  }
  it("marks the fields the server found invalid", async () => {
    api.reply.contact = () => json({ ok: false, error: "invalid", fields: ["email", "bogus"] }, 400);
    fill();
    await submit();
    const err = form.querySelector<HTMLElement>("[data-error-for=email]")!;
    expect(err.textContent).toBe(CONTACT_INVALID);
    expect(f("email").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(f("email"));
    expect(alertText()).toBe("");
  });
  it("shows the error when no Turnstile widget could be made", async () => {
    removeFakeTurnstile();
    vi.spyOn(document.head, "appendChild").mockImplementation(((n: Node) => { (n as HTMLScriptElement).onerror?.(new Event("error")); return n; }) as never);
    document.body.innerHTML = formHtml();
    form = document.querySelector("form")!;
    initContactForm(form);
    await settle();
    fill();
    await submit();
    expect(alertText()).toBe(CONTACT_ERROR);
    expect(api.posts("/api/contact")).toHaveLength(0);
  });
});

describe("privacy", () => {
  it("touches no storage, cookies, IndexedDB or console, and puts nothing typed in a URL", async () => {
    const priv = watchPrivacy();
    fill("Pat", "pat@example.com", "private words");
    await submit();
    await waitFor(() => !document.querySelector("form"));
    priv.expectUntouched(expect as never);
    for (const c of api.calls) expect(c.url).not.toMatch(/Pat|pat@|private/);
    expect(location.search + location.hash).toBe("");
  });
});

describe("the built site loads Turnstile only on the contact page", () => {
  it("no other page has the contact script or names the Turnstile host", () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((e) => (statSync(join(d, e)).isDirectory() ? walk(join(d, e)) : e.endsWith(".html") ? [join(d, e)] : []));
    const withScript: string[] = [];
    for (const file of walk(DIST)) {
      const html = readFileSync(file, "utf8");
      expect(html).not.toContain("challenges.cloudflare.com");
      if (/ContactForm\.astro/.test(html)) withScript.push(file.replace(DIST, ""));
    }
    expect(withScript).toEqual(["/contact/index.html"]);
  });
});
