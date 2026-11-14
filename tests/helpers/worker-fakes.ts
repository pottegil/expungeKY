import { vi, beforeEach, afterEach, expect } from "vitest";
import worker, { type Env } from "../../src/worker/index.ts";

export interface Sent {
  from: unknown;
  to: unknown;
  subject: string;
  text?: string;
  replyTo?: string;
}

export function makeKv() {
  const store = new Map<string, string>();
  const puts: { key: string; value: string; opts: { expirationTtl?: number } | undefined }[] = [];
  return {
    store,
    puts,
    failPut: false,
    async put(key: string, value: string, opts?: { expirationTtl?: number }) {
      if (this.failPut) throw new Error("KV put() limit exceeded for the day.");
      puts.push({ key, value, opts });
      store.set(key, value);
    },
    async get(key: string) {
      return store.get(key) ?? null;
    },
  };
}

export function makeEmail() {
  const sent: Sent[] = [];
  return {
    sent,
    fail: false,
    async send(m: Sent) {
      if (this.fail) throw Object.assign(new Error("boom"), { code: "E_DELIVERY_FAILED" });
      sent.push(m);
      return { messageId: "m1" };
    },
  };
}

export const SECRET_TO = "tester@example.test";

export function makeEnv(over: Record<string, unknown> = {}) {
  const kv = makeKv();
  const email = makeEmail();
  const env = {
    ASSETS: { fetch: async () => new Response("ok") },
    SITE_ENV: "test",
    RESUME: kv,
    EMAIL: email,
    CONTACT_TO: SECRET_TO,
    MAIL_FROM: "ExpungeKY test site <noreply@gill-potter.com>",
    TURNSTILE_SECRET: "secret-xyz",
    TURNSTILE_SITE_KEY: "site-key-abc",
    ...over,
  };
  return { env: env as unknown as Env, kv, email };
}

export const call = (env: Env, path: string, init: RequestInit = {}) =>
  worker.fetch(new Request(`https://example.test${path}`, init), env);

export const post = (env: Env, path: string, body: unknown, headers: Record<string, string> = {}) =>
  call(env, path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

/** Stubs Turnstile siteverify. Returns the recorded calls. */
export function stubTurnstile(result: "pass" | "fail" | "throw" | "http500") {
  const calls: { url: string; body: URLSearchParams }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), body: new URLSearchParams(String(init.body)) });
    if (result === "throw") throw new TypeError("network down");
    if (result === "http500") return new Response("err", { status: 500 });
    return Response.json(result === "pass" ? { success: true } : { success: false, "error-codes": ["invalid-input-response"] });
  });
  return calls;
}

/** Fails any test in which anything was written to the console. */
export function guardConsole() {
  const spies = (["log", "info", "warn", "error", "debug", "trace"] as const).map((m) => vi.spyOn(console, m));
  beforeEach(() => spies.forEach((s) => s.mockClear()));
  afterEach(() => {
    vi.unstubAllGlobals();
    for (const s of spies) expect(s).not.toHaveBeenCalled();
  });
}
