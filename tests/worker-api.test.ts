import { describe, it, expect } from "vitest";
import { API_CSP, SECURITY_HEADERS } from "../src/shared/headers.ts";
import { call, guardConsole, makeEnv, post, stubTurnstile, SECRET_TO } from "./helpers/worker-fakes.ts";

guardConsole();

const contact = (o: Record<string, unknown> = {}) => ({
  name: "Pat Doe", email: "pat@example.org", message: "Hello", website: "", turnstileToken: "tok", ...o,
});
const day = 24 * 60 * 60;

describe("common response rules", () => {
  it("every API response is JSON, no-store, with site headers and no CORS headers", async () => {
    stubTurnstile("pass");
    const { env } = makeEnv();
    const responses = [
      await post(env, "/api/contact", contact()),
      await post(env, "/api/contact", "not json"),
      await post(env, "/api/feedback", { app: "petition", message: "m", turnstileToken: "t" }),
      await post(env, "/api/resume", { app: "eligibility", data: "abc", turnstileToken: "t" }),
      await call(env, "/api/resume/short"),
      await call(env, "/api/nothing"),
      await call(env, "/api/contact"),
    ];
    for (const r of responses) {
      expect(r.headers.get("Content-Type")).toContain("application/json");
      expect(r.headers.get("Cache-Control")).toBe("no-store, no-transform");
      expect(r.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) expect(r.headers.get(k)).toBe(v);
      expect(r.headers.get("Content-Security-Policy")).toBe(API_CSP);
      expect(r.headers.get("Access-Control-Allow-Origin")).toBeNull();
    }
  });

  it("rejects cross-site Origin with 403 and accepts same origin", async () => {
    stubTurnstile("pass");
    const { env, email } = makeEnv();
    const r = await post(env, "/api/contact", contact(), { Origin: "https://evil.test" });
    expect(r.status).toBe(403);
    expect(email.sent).toHaveLength(0);
    expect((await post(env, "/api/contact", contact(), { Origin: "https://example.test" })).status).toBe(200);
    expect((await call(env, "/api/config", { headers: { "Sec-Fetch-Site": "cross-site" } })).status).toBe(403);
  });

  it("unknown /api paths are 404 and wrong methods are 405", async () => {
    const { env } = makeEnv();
    expect((await call(env, "/api/zzz")).status).toBe(404);
    expect((await call(env, "/api/contact")).status).toBe(405);
    expect((await call(env, "/api/resume", { method: "GET" })).status).toBe(405);
    expect((await post(env, "/api/resume/abcdefghijklmnopqrstuv", {})).status).toBe(405);
    expect((await post(env, "/api/config", {})).status).toBe(405);
  });

  it("/api/config returns only the public site key, cacheable for 5 minutes", async () => {
    const { env } = makeEnv();
    const r = await call(env, "/api/config");
    expect(r.status).toBe(200);
    expect(r.headers.get("Cache-Control")).toBe("public, max-age=300, no-transform");
    expect(await r.json()).toEqual({ turnstileSiteKey: "site-key-abc" });
  });
});

describe("body limits and parsing", () => {
  it("413 above the cap (contact 20 KB, resume 300 KB), checked before parsing", async () => {
    stubTurnstile("pass");
    const { env } = makeEnv();
    expect((await post(env, "/api/contact", "x".repeat(20 * 1024 + 1))).status).toBe(413);
    expect((await post(env, "/api/feedback", "x".repeat(20 * 1024 + 1))).status).toBe(413);
    expect((await post(env, "/api/resume", "x".repeat(300 * 1024 + 1))).status).toBe(413);
    // lying Content-Length is caught too
    expect((await post(env, "/api/contact", "{}", { "Content-Length": "99999" })).status).toBe(413);
  });

  it("non-JSON and non-object bodies are 400", async () => {
    const { env } = makeEnv();
    for (const body of ["hello", "[1]", "null", "", "{"]) {
      const r = await post(env, "/api/contact", body);
      expect(r.status).toBe(400);
    }
  });
});

describe("contact and feedback", () => {
  it("success sends one plain-text email with labelled lines and Reply-To", async () => {
    const t = stubTurnstile("pass");
    const { env, email } = makeEnv();
    const r = await post(env, "/api/contact", contact(), { "CF-Connecting-IP": "203.0.113.9", Referer: "https://example.test/contact/?q=secret" });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true });
    expect(email.sent).toHaveLength(1);
    const m = email.sent[0]!;
    expect(m.to).toBe(SECRET_TO);
    expect(m.subject).toBe("[TEST] ExpungeKY contact form");
    expect(m.replyTo).toBe("pat@example.org");
    expect(m.text).toContain("Name: Pat Doe\nEmail: pat@example.org\nMessage:\nHello");
    expect(m.text).toContain("/contact/");
    expect(m.text).not.toContain("secret");
    expect(t[0]!.url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(t[0]!.body.get("remoteip")).toBe("203.0.113.9");
    expect(t[0]!.body.get("secret")).toBe("secret-xyz");
    expect(t[0]!.body.get("response")).toBe("tok");
  });

  it("feedback subject carries the app; email optional", async () => {
    stubTurnstile("pass");
    const { env, email } = makeEnv();
    const r = await post(env, "/api/feedback", { app: "petition", message: "Great", email: "", turnstileToken: "t" });
    expect(r.status).toBe(200);
    expect(email.sent[0]!.subject).toBe("[TEST] ExpungeKY feedback (petition)");
    expect(email.sent[0]!.text).toContain("App: petition\nEmail: (not given)\nFeedback:\nGreat");
    expect(email.sent[0]!.replyTo).toBeUndefined();
  });

  it("production has no [TEST] prefix", async () => {
    stubTurnstile("pass");
    const { env, email } = makeEnv({ SITE_ENV: "production", CONTACT_TO: "ExpungeKY@gmail.com" });
    expect((await post(env, "/api/contact", contact())).status).toBe(200);
    expect(email.sent[0]!.subject).toBe("ExpungeKY contact form");
  });

  it("honeypot returns ok without sending or even checking Turnstile", async () => {
    const t = stubTurnstile("pass");
    const { env, email } = makeEnv();
    const r = await post(env, "/api/contact", contact({ website: "http://spam" }));
    expect(await r.json()).toEqual({ ok: true });
    expect(email.sent).toHaveLength(0);
    expect(t).toHaveLength(0);
    await post(env, "/api/feedback", { app: "petition", message: "x", website: "y", turnstileToken: "t" });
    expect(email.sent).toHaveLength(0);
  });

  it("validation failures list the fields", async () => {
    stubTurnstile("pass");
    const { env, email } = makeEnv();
    const cases: [string, Record<string, unknown>, string[]][] = [
      ["/api/contact", contact({ name: "  " }), ["name"]],
      ["/api/contact", contact({ message: "" }), ["message"]],
      ["/api/contact", contact({ email: "not-an-email" }), ["email"]],
      ["/api/contact", contact({ name: "x".repeat(201) }), ["name"]],
      ["/api/contact", contact({ message: "x".repeat(10_001) }), ["message"]],
      ["/api/contact", contact({ name: 5, message: undefined }), ["message", "name"]],
      ["/api/feedback", { app: "other", message: "m", turnstileToken: "t" }, ["app"]],
      ["/api/feedback", { app: "petition", message: "x".repeat(5_001), turnstileToken: "t" }, ["message"]],
    ];
    for (const [path, body, fields] of cases) {
      const r = await post(env, path, body);
      expect(r.status).toBe(400);
      const j = (await r.json()) as { error: string; fields: string[] };
      expect(j.error).toBe("invalid");
      expect([...j.fields].sort()).toEqual(fields);
    }
    expect(email.sent).toHaveLength(0);
  });

  it("limits are inclusive at the boundary", async () => {
    stubTurnstile("pass");
    const { env } = makeEnv();
    const ok = contact({ name: "n".repeat(200), message: "m".repeat(10_000), email: "" });
    // 10 KB message fits the 20 KB body cap
    expect((await post(env, "/api/contact", ok)).status).toBe(200);
    expect((await post(env, "/api/feedback", { app: "eligibility", message: "m".repeat(5000), turnstileToken: "t" })).status).toBe(200);
  });

  it("CR/LF in name or email never reaches a header", async () => {
    stubTurnstile("pass");
    const { env, email } = makeEnv();
    const bad = await post(env, "/api/contact", contact({ email: "a@example.org\r\nBcc: x@evil.test" }));
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { fields: string[] }).fields).toContain("email");
    const inj = await post(env, "/api/contact", contact({ name: "Pat\r\nBcc: x@evil.test", email: "" }));
    expect(inj.status).toBe(200);
    const m = email.sent[0]!;
    // name only appears in the body, flattened to one line; no header field carries it
    expect(JSON.stringify([m.from, m.to, m.subject, m.replyTo])).not.toMatch(/Pat|evil|[\r\n]/);
    expect(m.text).toContain("Name: Pat Bcc: x@evil.test\n");
  });

  it("Turnstile failure paths all give 400 turnstile and send nothing", async () => {
    const { env, email } = makeEnv();
    for (const mode of ["fail", "throw", "http500"] as const) {
      stubTurnstile(mode);
      const r = await post(env, "/api/contact", contact());
      expect(r.status).toBe(400);
      expect(await r.json()).toEqual({ ok: false, error: "turnstile" });
    }
    stubTurnstile("pass");
    for (const token of [undefined, "", 7, "x".repeat(3000)]) {
      expect((await post(env, "/api/contact", contact({ turnstileToken: token }))).status).toBe(400);
    }
    const noSecret = makeEnv({ TURNSTILE_SECRET: undefined });
    expect((await post(noSecret.env, "/api/contact", contact())).status).toBe(400);
    expect(email.sent).toHaveLength(0);
  });

  it("send failures are 502 send, never a crash", async () => {
    stubTurnstile("pass");
    const a = makeEnv();
    a.email.fail = true;
    const r = await post(a.env, "/api/contact", contact());
    expect(r.status).toBe(502);
    expect(await r.json()).toEqual({ ok: false, error: "send" });
    for (const over of [{ CONTACT_TO: undefined }, { EMAIL: undefined }, { MAIL_FROM: undefined }]) {
      const x = makeEnv(over);
      expect((await post(x.env, "/api/feedback", { app: "petition", message: "m", turnstileToken: "t" })).status).toBe(502);
    }
  });
});

describe("resume", () => {
  const save = (env: ReturnType<typeof makeEnv>["env"], data = "QUJD-_9") =>
    post(env, "/api/resume", { app: "eligibility", data, turnstileToken: "t" });

  it("stores only app/data/v with a 30-day TTL and round-trips", async () => {
    stubTurnstile("pass");
    const { env, kv } = makeEnv();
    const before = Date.now();
    const r = await save(env);
    expect(r.status).toBe(200);
    const j = (await r.json()) as { ok: boolean; id: string; expiresAt: string };
    expect(j.ok).toBe(true);
    expect(j.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(Math.abs(Date.parse(j.expiresAt) - (before + 30 * day * 1000))).toBeLessThan(5000);
    expect(kv.puts).toHaveLength(1);
    expect(kv.puts[0]!.opts).toEqual({ expirationTtl: 30 * day });
    expect(JSON.parse(kv.puts[0]!.value)).toEqual({ app: "eligibility", data: "QUJD-_9", v: 1 });
    const g = await call(env, `/api/resume/${j.id}`);
    expect(g.status).toBe(200);
    expect(await g.json()).toEqual({ ok: true, app: "eligibility", data: "QUJD-_9" });
  });

  it("ids are unguessable: 128-bit base64url, no collisions in 1,000", async () => {
    stubTurnstile("pass");
    const { env } = makeEnv();
    const ids = new Set<string>();
    for (let i = 0; i < 1000; i++) ids.add(((await (await save(env)).json()) as { id: string }).id);
    expect(ids.size).toBe(1000);
  });

  it("validates data and app; 280,000 chars allowed, more is not", async () => {
    stubTurnstile("pass");
    const { env } = makeEnv();
    for (const data of ["", "has space", "a+b/c=", "é", 5, undefined]) {
      const r = await post(env, "/api/resume", { app: "petition", data, turnstileToken: "t" });
      expect(r.status).toBe(400);
      expect(await r.json()).toEqual({ ok: false, error: "invalid", fields: ["data"] });
    }
    expect((await post(env, "/api/resume", { app: "x", data: "a", turnstileToken: "t" })).status).toBe(400);
    expect((await save(env, "a".repeat(280_000))).status).toBe(200);
    expect((await save(env, "a".repeat(280_001))).status).toBe(400);
  });

  it("requires Turnstile on POST, none on GET", async () => {
    stubTurnstile("fail");
    const { env, kv } = makeEnv();
    expect((await save(env)).status).toBe(400);
    expect(kv.puts).toHaveLength(0);
    kv.store.set("A".repeat(22), JSON.stringify({ app: "petition", data: "zz", v: 1 }));
    expect((await call(env, `/api/resume/${"A".repeat(22)}`)).status).toBe(200);
  });

  it("KV write failure is 503 storage; missing KV too", async () => {
    stubTurnstile("pass");
    const { env, kv } = makeEnv();
    kv.failPut = true;
    const r = await save(env);
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ ok: false, error: "storage" });
    expect((await save(makeEnv({ RESUME: undefined }).env)).status).toBe(503);
  });

  it("GET unknown or malformed ids are 404 not-found", async () => {
    const { env } = makeEnv();
    for (const id of ["A".repeat(22), "short", "a".repeat(23), "%20bad", "..%2F..", "a b"]) {
      const r = await call(env, `/api/resume/${id}`);
      expect(r.status).toBe(404);
      expect(await r.json()).toEqual({ ok: false, error: "not-found" });
    }
  });
});
