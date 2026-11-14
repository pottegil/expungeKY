// @vitest-environment happy-dom
// Continue later (dialog, one link per session, mail draft) and resuming from a link, in both apps.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Interview } from "../src/apps/Interview.tsx";
import { ResumableInterview } from "../src/apps/ResumableInterview.tsx";
import { prepareApp } from "../src/apps/prepare.ts";
import type { App, State } from "../src/engine/index.ts";
import { loadEligibilityApp, loadPetitionApp } from "./helpers/replay.ts";
import { installFakeApi, removeFakeTurnstile, type FakeApi } from "./helpers/fake-api.ts";
import { setUrl, settle, waitFor, watchPrivacy } from "./helpers/client-dom.ts";
import { mail } from "../src/lib/client/mail.ts";
import { open, seal } from "../src/lib/client/resume-crypto.ts";
import { RESUME_INVALID } from "../src/ui-strings.ts";

const elig = loadEligibilityApp();
const pet = loadPetitionApp();
const S = elig.content.strings as Record<string, string>;
const SECRET = "TYPED-SECRET-ANSWER-4711";

const choice0 = (app: App, screen: string): string => app.screenById[screen]!.fields[0]!.choices[0]!.value;
const choice1 = (app: App, screen: string): string => app.screenById[screen]!.fields[0]!.choices[1]!.value;

/** Eligibility, part-way through the second loop item (S02 answered for it, now on S03). */
const eligState = (): State => ({
  screen: "S03",
  globals: { ___ivn_68: true },
  items: [{ ___ivn_122: choice0(elig, "S02"), ___ivn_110: true }],
  draftItem: { index: 1, answers: { ___ivn_122: choice1(elig, "S02") }, isNew: true },
  history: ["S01", "S02"],
  ended: false,
});
/** Petition, on the review screen with two items; a typed answer on S02. */
const petState = (): State => ({
  screen: "S47",
  globals: { ___ivn_4: SECRET },
  items: [{ ___ivn_620: { a: true } }, { ___ivn_620: { b: true } }],
  draftItem: null,
  history: ["S01", "S02", "S03", "S04"],
  ended: false,
});

let host: HTMLElement;
let api: FakeApi;
const spies: Array<{ mockRestore(): void }> = [];

beforeEach(() => {
  api = installFakeApi();
  setUrl("http://localhost:3000/eligibility/");
});
afterEach(() => {
  render(null, host);
  host?.remove();
  spies.splice(0).forEach((s) => s.mockRestore());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  removeFakeTurnstile();
  document.head.querySelectorAll("script").forEach((s) => s.remove());
});

async function mountInterview(app: App, initial?: State): Promise<void> {
  host = document.createElement("div");
  document.body.appendChild(host);
  await act(() => {
    render(h(Interview, { app, prepared: prepareApp(app.content as never), initial }), host);
  });
}
async function mountResumable(app: App): Promise<void> {
  host = document.createElement("div");
  document.body.appendChild(host);
  await act(() => {
    render(h(ResumableInterview, { app, prepared: prepareApp(app.content as never) }), host);
  });
  await settle(40);
}
const q = <T extends Element = HTMLElement>(sel: string): T => host.querySelector<T>(sel)!;
const screenId = (): string => q(".screen").getAttribute("data-screen")!;
const click = (el: HTMLElement): Promise<void> => act(async () => { el.click(); await new Promise((r) => setTimeout(r, 0)); });
const typeInto = (sel: string, v: string): Promise<void> =>
  act(() => {
    const el = q<HTMLInputElement>(sel);
    el.value = v;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
const buttonByText = (t: string): HTMLButtonElement => [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === t) as HTMLButtonElement;
const dialog = (): HTMLDialogElement | null => host.querySelector("dialog.later");
const openLater = async (): Promise<void> => { await click(q(".btn-later")); await settle(); };
const linkFrom = (): string => {
  const copy = api.stored.size; // sanity: something was stored
  expect(copy).toBeGreaterThan(0);
  return clipboard.mock.calls.at(-1)![0] as string;
};
let clipboard: ReturnType<typeof vi.fn>;
beforeEach(() => {
  clipboard = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText: clipboard }, configurable: true });
});

describe("Continue later button", () => {
  it("is on every screen of both apps, with the platform string, and the Turnstile script is not requested", async () => {
    removeFakeTurnstile();
    const appended = vi.spyOn(document.head, "appendChild");
    spies.push(appended);
    await mountInterview(elig);
    expect(q(".btn-later").textContent).toBe(S["save-and-continue.continue-later"]);
    render(null, host);
    await mountInterview(pet);
    expect(q(".btn-later").textContent).toBe(S["save-and-continue.continue-later"]);
    expect(appended.mock.calls.filter(([n]) => (n as HTMLScriptElement).tagName === "SCRIPT")).toHaveLength(0);
    expect(api.calls).toHaveLength(0);
  });
  it("opens the Turnstile script only when the dialog opens", async () => {
    removeFakeTurnstile();
    const added: HTMLScriptElement[] = [];
    spies.push(vi.spyOn(document.head, "appendChild").mockImplementation(((n: Node) => { added.push(n as HTMLScriptElement); return n; }) as never));
    await mountInterview(elig, eligState());
    expect(added).toHaveLength(0);
    await openLater();
    expect(added).toHaveLength(1);
    expect(added[0]!.src).toBe("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
  });
});

describe("the dialog", () => {
  it("is a labelled modal dialog built from platform strings; Escape closes it and focus returns", async () => {
    await mountInterview(elig, eligState());
    expect(dialog()).toBeNull();
    const trigger = q(".btn-later");
    trigger.focus();
    await openLater();
    const d = dialog()!;
    expect(d.getAttribute("role")).toBe("dialog");
    expect(d.getAttribute("aria-modal")).toBe("true");
    expect(d.querySelector(`#${d.getAttribute("aria-labelledby")}`)!.textContent).toBe(S["save-and-continue.continue-later"]);
    const text = d.textContent!;
    for (const k of ["description", "warning", "email-address", "send-link", "copy-link-beginning", "copy-link-link-portion"]) expect(text).toContain(S[`save-and-continue.${k}`]);
    expect(text).not.toContain(S["save-and-continue.email-sent"]);
    expect(d.querySelector("label")!.textContent).toBe(S["save-and-continue.email-address"]);
    expect(d.contains(document.activeElement)).toBe(true);
    await act(() => { d.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    expect(dialog()).toBeNull();
    await settle();
    expect(document.activeElement).toBe(trigger);
  });
  it("traps Tab inside the dialog", async () => {
    await mountInterview(elig, eligState());
    await openLater();
    const d = dialog()!;
    const items = [...d.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled])")];
    items[items.length - 1]!.focus();
    await act(() => { d.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true })); });
    expect(document.activeElement).toBe(items[0]);
    await act(() => { d.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true })); });
    expect(document.activeElement).toBe(items[items.length - 1]);
  });
  it("shows platform validation messages for an empty or invalid address and makes no request", async () => {
    await mountInterview(elig, eligState());
    await openLater();
    await click(buttonByText(S["save-and-continue.send-link"]!));
    expect(q(".field-error").textContent).toBe(S["validations.required"]);
    expect(q("#cl-email").getAttribute("aria-invalid")).toBe("true");
    await typeInto("#cl-email", "not-an-address");
    await click(buttonByText(S["save-and-continue.send-link"]!));
    expect(q(".field-error").textContent).toBe(S["validations.invalid-email"]);
    expect(api.posts("/api/resume")).toHaveLength(0);
  });
});

describe("making the link", () => {
  it("writes nothing to the server until a button is pressed; then one POST serves Send link and copy together", async () => {
    const draft = vi.spyOn(mail, "open").mockImplementation(() => {});
    spies.push(draft);
    const priv = watchPrivacy();
    const state = { ...petState() };
    await mountInterview(pet, state);
    await openLater();
    await settle(50);
    expect(api.posts("/api/resume")).toHaveLength(0);

    await typeInto("#cl-email", "me@example.com");
    await click(buttonByText(S["save-and-continue.send-link"]!));
    await waitFor(() => draft.mock.calls.length === 1, "mail draft");
    await click(buttonByText(S["save-and-continue.copy-link-link-portion"]!));
    await waitFor(() => clipboard.mock.calls.length === 1, "clipboard");
    expect(api.posts("/api/resume")).toHaveLength(1);

    const link = linkFrom();
    expect(link).toMatch(/^http:\/\/localhost:3000\/petition\/#r=id1\.[A-Za-z0-9_-]{43}$/);
    const key = link.split(".").pop()!;
    // the key never goes to the server: not in any URL, body (or the stored ciphertext), and the answers are not in clear either
    for (const c of api.calls) {
      expect(c.url).not.toContain(key);
      expect(c.body).not.toContain(key);
      expect(c.body).not.toContain(SECRET);
    }
    expect(JSON.stringify([...api.stored.values()])).not.toContain(SECRET);
    // the stored data opens with the key from the link
    const stored = api.stored.get("id1")!;
    expect(stored.app).toBe("petition");
    expect((await open(stored.data, key)).state).toEqual(state);
    const bodyOfPost = JSON.parse(api.posts("/api/resume")[0]!.body) as Record<string, string>;
    expect(Object.keys(bodyOfPost).sort()).toEqual(["app", "data", "turnstileToken"]);
    expect(bodyOfPost["turnstileToken"]).toBe("tok-1");

    // the mail draft: opened in the user's mail program, nothing sent by the server
    const href = draft.mock.calls[0]![0];
    expect(href.startsWith("mailto:me@example.com?subject=")).toBe(true);
    const params = new URLSearchParams(href.split("?")[1]);
    const title = (pet.content.app as unknown as { title: string }).title;
    expect(params.get("subject")).toBe(title);
    expect(params.get("body")).toBe(S["save-and-continue.email.click-link"]!.replace("%{interview_name}", title).replace("%{interview_url}", link));
    expect(params.get("body")).not.toContain("generated automatically");
    expect(api.calls.filter((c) => c.method === "POST").map((c) => c.url)).toEqual(["/api/resume"]);

    // copy shows the platform confirmation in a live region
    expect(q("[role=status]").textContent).toBe(S["save-and-continue.link-copied"]);
    expect(q("[role=status]").getAttribute("aria-live")).toBe("polite");
    priv.expectUntouched(expect as never);
  });
  it("copy alone makes the link; a failed save shows an error and a retry works", async () => {
    api.reply.resume = () => new Response(JSON.stringify({ ok: false, error: "storage" }), { status: 503 });
    await mountInterview(elig, eligState());
    await openLater();
    await click(buttonByText(S["save-and-continue.copy-link-link-portion"]!));
    await waitFor(() => !!q("[role=alert]"), "alert");
    expect(q("[role=alert]").textContent).not.toBe("");
    expect(clipboard).not.toHaveBeenCalled();
    const resets = api.turnstile.resets;
    expect(resets).toBeGreaterThan(0);
    api.reply.resume = null;
    await click(buttonByText(S["save-and-continue.copy-link-link-portion"]!));
    await waitFor(() => clipboard.mock.calls.length === 1, "clipboard");
    expect(api.posts("/api/resume")).toHaveLength(2);
    expect(q("[role=alert]")).toBeNull();
  });
  it("a second dialog for an unchanged session reuses the link (no new write)", async () => {
    await mountInterview(elig, eligState());
    await openLater();
    await click(buttonByText(S["save-and-continue.copy-link-link-portion"]!));
    await waitFor(() => clipboard.mock.calls.length === 1);
    await click(buttonByText(S["cancel"]!));
    await openLater();
    await click(buttonByText(S["save-and-continue.copy-link-link-portion"]!));
    await waitFor(() => clipboard.mock.calls.length === 2);
    expect(api.posts("/api/resume")).toHaveLength(1);
    expect(clipboard.mock.calls[1]![0]).toBe(clipboard.mock.calls[0]![0]);
  });
});

describe("resuming", () => {
  async function save(app: App, state: State): Promise<string> {
    const { data, key } = await seal(app.def.key, state);
    api.stored.set("saved1", { app: app.def.key, data });
    return `#r=saved1.${key}`;
  }
  it("restores an eligibility session in the middle of the loop, strips the fragment, and keeps the draft item", async () => {
    const hash = await save(elig, eligState());
    setUrl(`http://localhost:3000/eligibility/${hash}`);
    const replace = vi.spyOn(history, "replaceState");
    spies.push(replace);
    await mountResumable(elig);
    expect(location.hash).toBe("");
    expect(replace).toHaveBeenCalled();
    expect(api.calls.map((c) => `${c.method} ${c.url}`)).toEqual(["GET /api/resume/saved1"]);
    expect(screenId()).toBe("S03");
    expect(q(".resume-notice")).toBeNull();
    await click(q(".btn-back"));
    expect(screenId()).toBe("S02");
    expect(q<HTMLInputElement>('input[type="radio"]:checked').id).toMatch(/-1$/); // the second choice, saved in the draft item
  });
  it("restores a petition session with two items", async () => {
    setUrl("http://localhost:3000/petition/");
    const hash = await save(pet, petState());
    setUrl(`http://localhost:3000/petition/${hash}`);
    await mountResumable(pet);
    expect(screenId()).toBe("S47");
    expect(host.querySelectorAll(".loop-item")).toHaveLength(2);
  });
  async function expectInvalid(hash: string): Promise<void> {
    setUrl(`http://localhost:3000/eligibility/${hash}`);
    await mountResumable(elig);
    expect(location.hash).toBe("");
    expect(q(".resume-notice").textContent).toBe(RESUME_INVALID);
    expect(q(".resume-notice").getAttribute("role")).toBe("alert");
    expect(screenId()).toBe("S01");
  }
  it("rejects a 404 / expired link", async () => {
    const { key } = await seal("eligibility", eligState());
    await expectInvalid(`#r=gone.${key}`);
  });
  it("rejects a link for the other app", async () => {
    const { data, key } = await seal("petition", petState());
    api.stored.set("x", { app: "petition", data });
    await expectInvalid(`#r=x.${key}`);
    // the server says eligibility but the encrypted payload says petition
    api.stored.set("y", { app: "eligibility", data });
    await expectInvalid(`#r=y.${key}`);
  });
  it("rejects a wrong key, a damaged link, a bad version and malformed states", async () => {
    const good = await seal("eligibility", eligState());
    api.stored.set("a", { app: "eligibility", data: good.data });
    await expectInvalid(`#r=a.${(await seal("eligibility", {})).key}`);
    await expectInvalid("#r=a.tooshort");
    await expectInvalid("#r=");

    // a payload with another version, made with a valid key
    const raw = crypto.getRandomValues(new Uint8Array(32));
    const { b64urlEncode } = await import("../src/lib/client/resume-crypto.ts");
    const encryptRaw = async (payload: unknown): Promise<{ data: string; key: string }> => {
      const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(payload))));
      const all = new Uint8Array(12 + ct.length);
      all.set(iv);
      all.set(ct, 12);
      return { data: b64urlEncode(all), key: b64urlEncode(raw) };
    };
    const st = eligState();
    const bad: unknown[] = [
      { v: 2, app: "eligibility", state: st },
      { v: 1, app: "eligibility", state: { ...st, screen: "S999" } },
      { v: 1, app: "eligibility", state: { ...st, extra: 1 } },
      { v: 1, app: "eligibility", state: { ...st, globals: { notAVariable: true } } },
      { v: 1, app: "eligibility", state: { ...st, globals: { ___ivn_68: { evil: 1 } } } },
      { v: 1, app: "eligibility", state: { ...st, history: ["S01", "S404"] } },
      { v: 1, app: "eligibility", state: { ...st, items: "no" } },
      { v: 1, app: "eligibility", state: { ...st, draftItem: { index: 9, answers: {}, isNew: true } } },
      { v: 1, app: "eligibility", state: JSON.parse('{"screen":"S03","globals":{"__proto__":{"x":true}},"items":[],"draftItem":null,"history":[],"ended":false}') },
      { v: 1, app: "eligibility", state: [] },
      { v: 1, app: "eligibility", state: null },
      [],
    ];
    for (const p of bad) {
      const e = await encryptRaw(p);
      api.stored.set("m", { app: "eligibility", data: e.data });
      render(null, host);
      host.remove();
      await expectInvalid(`#r=m.${e.key}`);
    }
    expect(({} as Record<string, unknown>)["x"]).toBeUndefined();
  });
  it("leaves the normal start alone when there is no fragment, and makes no request", async () => {
    await mountResumable(elig);
    expect(screenId()).toBe("S01");
    expect(api.calls).toHaveLength(0);
    expect(q(".resume-notice")).toBeNull();
  });
  it("touches no storage, cookies, IndexedDB or console during a resume", async () => {
    const priv = watchPrivacy();
    const hash = await save(elig, eligState());
    setUrl(`http://localhost:3000/eligibility/${hash}`);
    await mountResumable(elig);
    expect(screenId()).toBe("S03");
    priv.expectUntouched(expect as never);
  });
});
