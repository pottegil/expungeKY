// @vitest-environment happy-dom
// src/lib/client/api.ts and turnstile.ts: request shapes, error mapping, and that the Turnstile script is added only on demand.
import { afterEach, describe, expect, it, vi } from "vitest";
import { getResume, postContact, postFeedback, postResume } from "../src/lib/client/api.ts";
import { loadTurnstile, mountTurnstile } from "../src/lib/client/turnstile.ts";
import { installFakeApi, json, removeFakeTurnstile } from "./helpers/fake-api.ts";
import { settle } from "./helpers/client-dom.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  removeFakeTurnstile();
});

describe("api", () => {
  it("POSTs JSON to the fixed paths and maps results", async () => {
    const api = installFakeApi();
    expect((await postContact({ name: "a", email: "", message: "m", website: "", turnstileToken: "t" })).ok).toBe(true);
    expect((await postFeedback({ app: "petition", message: "m", email: "", turnstileToken: "t" })).ok).toBe(true);
    expect(api.calls.map((c) => `${c.method} ${c.url}`)).toEqual(["POST /api/contact", "POST /api/feedback"]);
    expect(JSON.parse(api.calls[1]!.body)).toEqual({ app: "petition", message: "m", email: "", turnstileToken: "t" });
  });
  it("maps 400 invalid, 404, 503 and a network error", async () => {
    const api = installFakeApi();
    api.reply.contact = () => json({ ok: false, error: "invalid", fields: ["name", 5] }, 400);
    expect(await postContact({ name: "", email: "", message: "", website: "", turnstileToken: "" })).toEqual({ ok: false, status: 400, error: "invalid", fields: ["name"] });
    api.reply.resume = () => json({ ok: false, error: "storage" }, 503);
    expect(await postResume({ app: "petition", data: "x", turnstileToken: "t" })).toMatchObject({ ok: false, status: 503, error: "storage" });
    expect(await getResume("nope")).toMatchObject({ ok: false, status: 404 });
    vi.stubGlobal("fetch", async () => { throw new TypeError("offline"); });
    expect(await getResume("x")).toMatchObject({ ok: false, status: 0 });
  });
  it("puts only the id in the GET address (escaped)", async () => {
    const api = installFakeApi();
    await getResume("a/b c");
    expect(api.calls[0]!.url).toBe("/api/resume/a%2Fb%20c");
  });
});

describe("turnstile", () => {
  it("adds the script only when asked, once, and rejects if it fails to load", async () => {
    removeFakeTurnstile();
    const added: HTMLScriptElement[] = [];
    vi.spyOn(document.head, "appendChild").mockImplementation(((n: Node) => { added.push(n as HTMLScriptElement); return n; }) as never);
    expect(added).toHaveLength(0);
    const p = loadTurnstile();
    const p2 = loadTurnstile();
    expect(added).toHaveLength(1);
    expect(added[0]!.src).toBe("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
    p.catch(() => {});
    p2.catch(() => {});
    added[0]!.onerror?.(new Event("error"));
    await expect(p).rejects.toThrow();
  });
  it("uses an already present widget API without adding a script", async () => {
    installFakeApi();
    const added = vi.spyOn(document.head, "appendChild");
    await loadTurnstile();
    expect(added).not.toHaveBeenCalled();
  });
  it("gives a token per cycle and rejects a wait that times out", async () => {
    const api = installFakeApi();
    const el = document.createElement("div");
    const h = await mountTurnstile(el);
    expect(await h.getToken()).toBe("tok-1");
    h.reset();
    expect(await h.getToken()).toBe("tok-2");
    expect(api.turnstile.resets).toBe(1);
    // a widget that never answers
    (window as unknown as { turnstile: { render: () => string } }).turnstile.render = () => "silent";
    const h2 = await mountTurnstile(el);
    await expect(h2.getToken(20)).rejects.toThrow("timeout");
    h2.destroy();
    h.destroy();
    await settle();
  });
});
