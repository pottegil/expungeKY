// @vitest-environment happy-dom
// The feedback screens (eligibility S23, petition S76): what is sent, when, and how a failure is handled.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Interview } from "../src/apps/Interview.tsx";
import { prepareApp } from "../src/apps/prepare.ts";
import type { App, State } from "../src/engine/index.ts";
import { eligibilityDef, petitionDef } from "../src/engine/index.ts";
import { FEEDBACK_ERROR, FEEDBACK_RETRY } from "../src/ui-strings.ts";
import { installFakeApi, json, removeFakeTurnstile, type FakeApi } from "./helpers/fake-api.ts";
import { settle, waitFor, watchPrivacy } from "./helpers/client-dom.ts";
import { loadEligibilityApp, loadPetitionApp } from "./helpers/replay.ts";

const elig = loadEligibilityApp();
const pet = loadPetitionApp();
const S = elig.content.strings as Record<string, string>;
const SECRET = "SECRET-FROM-EARLIER-SCREEN";

const eligAt: State = { screen: "S23", globals: { ___ivn_68: true }, items: [{ ___ivn_122: SECRET }], draftItem: null, history: ["S01", "S16"], ended: false };
const petAt: State = { screen: "S76", globals: { ___ivn_4: SECRET }, items: [], draftItem: null, history: ["S74"], ended: false };

let host: HTMLElement;
let api: FakeApi;
beforeEach(() => { api = installFakeApi(); });
afterEach(() => {
  if (host) {
    render(null, host);
    host.remove();
  }
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  removeFakeTurnstile();
});

async function mount(app: App, initial: State): Promise<void> {
  host = document.createElement("div");
  document.body.appendChild(host);
  await act(() => { render(h(Interview, { app, prepared: prepareApp(app.content as never), initial }), host); });
}
const q = <T extends Element = HTMLElement>(sel: string): T => host.querySelector<T>(sel)!;
const screenId = (): string => q(".screen").getAttribute("data-screen")!;
const click = (el: HTMLElement): Promise<void> => act(async () => { el.click(); await new Promise((r) => setTimeout(r, 0)); });
const typeInto = (sel: string, v: string): Promise<void> =>
  act(() => { const el = q<HTMLInputElement>(sel); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); });
const cont = (): Promise<void> => click(q("[data-action=continue]"));
const feedbackPosts = (): unknown[] => api.posts("/api/feedback").map((c) => JSON.parse(c.body));

// field ids
const E = { optIn: "#f-___ivn_127-0", message: "#f-___ivn_130", email: "#f-___ivn_131" };
const P = { yes: "#f-___ivn_226-0", no: "#f-___ivn_226-1", message: "#f-___ivn_240", email: "#f-___ivn_241" };

describe("the engine metadata", () => {
  it("names the feedback screens and variables", () => {
    expect(eligibilityDef.feedback).toEqual({ screen: "S23", message: "___ivn_130", email: "___ivn_131", optIn: { var: "___ivn_127", key: "YES" } });
    expect(petitionDef.feedback).toEqual({ screen: "S76", message: "___ivn_240", email: "___ivn_241", optIn: { var: "___ivn_226" } });
    for (const [app, def] of [[elig, eligibilityDef], [pet, petitionDef]] as const) {
      const vars = new Set(app.screenById[def.feedback!.screen]!.fields.map((f) => f.var));
      for (const v of [def.feedback!.message, def.feedback!.email, def.feedback!.optIn!.var]) expect(vars.has(v)).toBe(true);
    }
  });
});

describe("eligibility feedback", () => {
  it("sends nothing and loads no Turnstile when the box is not ticked", async () => {
    await mount(elig, eligAt);
    await cont();
    expect(screenId()).toBe("S29");
    expect(api.calls).toHaveLength(0);
    expect(api.turnstile.renders).toBe(0);
  });
  it("sends nothing when the box is ticked but there is no message, or when it is unticked after typing", async () => {
    await mount(elig, eligAt);
    await click(q(E.optIn));
    await typeInto(E.email, "me@example.com");
    await cont();
    expect(screenId()).toBe("S29");
    expect(api.calls).toHaveLength(0);

    render(null, host);
    host.remove();
    await mount(elig, eligAt);
    await click(q(E.optIn));
    await typeInto(E.message, "typed, then changed my mind");
    await click(q(E.optIn));
    await cont();
    expect(screenId()).toBe("S29");
    expect(api.calls.filter((c) => c.method === "POST")).toHaveLength(0); // (the widget asked for its site key while the text was there)
  });
  it("sends the message, email and app name once, then moves on; nothing else from the session leaks", async () => {
    await mount(elig, eligAt);
    expect(api.turnstile.renders).toBe(0);
    await click(q(E.optIn));
    await typeInto(E.message, "  The form is confusing  ");
    await settle();
    expect(api.turnstile.renders).toBe(1);
    await typeInto(E.email, "me@example.com");
    await cont();
    await waitFor(() => screenId() === "S29", "S29");
    const posts = api.posts("/api/feedback");
    expect(posts).toHaveLength(1);
    expect(JSON.parse(posts[0]!.body)).toEqual({ app: "eligibility", message: "The form is confusing", email: "me@example.com", turnstileToken: "tok-1" });
    expect(api.calls.map((c) => c.url).filter((u) => u !== "/api/config")).toEqual(["/api/feedback"]);
    expect(posts[0]!.body).not.toContain(SECRET);
    expect(api.turnstile.removes).toBe(1); // the widget is gone once the screen is left
  });
  it("while sending, Continue is aria-disabled (not disabled, so keyboard focus is not lost) and a second press sends nothing more", async () => {
    let release: (r: Response) => void = () => {};
    api.reply.feedback = () => new Promise<Response>((res) => { release = res; });
    await mount(elig, eligAt);
    await click(q(E.optIn));
    await typeInto(E.message, "hello");
    const btn = q<HTMLButtonElement>("[data-action=continue]");
    btn.focus();
    await cont();
    await waitFor(() => api.posts("/api/feedback").length === 1, "the request");
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    expect(btn.disabled).toBe(false);
    expect(document.activeElement).toBe(btn);
    await click(btn);
    expect(api.posts("/api/feedback")).toHaveLength(1);
    release(json({ ok: true }));
    await waitFor(() => screenId() === "S29", "S29");
  });
  it("sends an empty email as an empty string", async () => {
    await mount(elig, eligAt);
    await click(q(E.optIn));
    await typeInto(E.message, "hello");
    await cont();
    await waitFor(() => screenId() === "S29");
    expect(feedbackPosts()).toEqual([{ app: "eligibility", message: "hello", email: "", turnstileToken: "tok-1" }]);
  });
  it("on failure shows an alert with Try again and Continue; Continue goes on without sending, Try again sends again", async () => {
    api.reply.feedback = () => json({ ok: false, error: "send" }, 502);
    await mount(elig, eligAt);
    await click(q(E.optIn));
    await typeInto(E.message, "hello");
    await cont();
    await waitFor(() => !!q("[role=alert]"), "alert");
    expect(q("[role=alert]").textContent).toBe(FEEDBACK_ERROR);
    expect(screenId()).toBe("S23");
    expect(q("[data-action=retry]").textContent).toBe(FEEDBACK_RETRY);
    expect(q("[data-action=continue]").textContent).toBe(S["continue"]);
    expect(api.turnstile.resets).toBe(1);
    expect(q<HTMLTextAreaElement>(E.message).value).toBe("hello"); // typed text kept

    api.reply.feedback = () => json({ ok: true });
    await click(q("[data-action=retry]"));
    await waitFor(() => screenId() === "S29");
    expect(api.posts("/api/feedback")).toHaveLength(2);
  });
  it("after a failure, Continue goes on and sends nothing more", async () => {
    api.reply.feedback = () => { throw new TypeError("offline"); };
    await mount(elig, eligAt);
    await click(q(E.optIn));
    await typeInto(E.message, "hello");
    await cont();
    await waitFor(() => !!q("[role=alert]"), "alert");
    await cont();
    await waitFor(() => screenId() === "S29");
    expect(api.posts("/api/feedback")).toHaveLength(1);
  });
});

describe("petition feedback", () => {
  it("sends nothing for No or when there is no message", async () => {
    await mount(pet, petAt);
    await click(q(P.no));
    await cont();
    expect(screenId()).toBe("S77");
    render(null, host);
    host.remove();
    await mount(pet, petAt);
    await click(q(P.yes));
    await cont();
    expect(screenId()).toBe("S77");
    expect(api.calls).toHaveLength(0);
    expect(api.turnstile.renders).toBe(0);
  });
  it("sends message, email and app name for Yes", async () => {
    await mount(pet, petAt);
    await click(q(P.yes));
    await typeInto(P.message, "Please add a field");
    await typeInto(P.email, "a@b.co");
    await cont();
    await waitFor(() => screenId() === "S77");
    expect(feedbackPosts()).toEqual([{ app: "petition", message: "Please add a field", email: "a@b.co", turnstileToken: "tok-1" }]);
    expect(api.posts("/api/feedback")[0]!.body).not.toContain(SECRET);
  });
  it("does not send when the app's own check (400 characters at most) fails", async () => {
    await mount(pet, petAt);
    await click(q(P.yes));
    await typeInto(P.message, "x".repeat(401));
    await cont();
    expect(screenId()).toBe("S76");
    expect(api.posts("/api/feedback")).toHaveLength(0);
    expect(q(".field-error")).not.toBeNull();
  });
});

describe("privacy", () => {
  it("touches no storage, cookies, IndexedDB or console, and leaves the URL alone", async () => {
    const priv = watchPrivacy();
    await mount(elig, eligAt);
    await click(q(E.optIn));
    await typeInto(E.message, "hello");
    await typeInto(E.email, "me@example.com");
    await cont();
    await waitFor(() => screenId() === "S29");
    priv.expectUntouched(expect as never);
    expect(location.search + location.hash).toBe("");
  });
  it("does not request the Turnstile script on an ordinary screen", async () => {
    removeFakeTurnstile();
    const added: unknown[] = [];
    vi.spyOn(document.head, "appendChild").mockImplementation(((n: Node) => { added.push(n); return n; }) as never);
    await mount(elig, { ...eligAt, screen: "S29" });
    await cont();
    expect(added).toHaveLength(0);
  });
});
