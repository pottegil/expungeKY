// JSON APIs: /api/config, /api/contact, /api/feedback, /api/resume.
//
// Privacy: no console.* anywhere in this file, and no error text built from user input.
//
// Cloudflare docs relied on (read 2026-11-13):
// - Turnstile server-side validation (POST siteverify with secret, response, remoteip):
//   https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
// - Turnstile test keys: https://developers.cloudflare.com/turnstile/troubleshooting/testing/
// - KV put with expirationTtl (seconds, minimum 60):
//   https://developers.cloudflare.com/kv/api/write-key-value-pairs/

import { looksLikeEmail, sendMail, type MailEnv } from "./email.ts";

export interface ApiEnv extends MailEnv {
  RESUME?: KVNamespace;
  TURNSTILE_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
}

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const RESUME_TTL_SECONDS = 30 * 24 * 60 * 60; // owner decision E4
const SMALL_BODY = 20 * 1024;
const RESUME_BODY = 300 * 1024;
const MAX_DATA = 280_000;
const APPS = ["eligibility", "petition"];
const ID_RE = /^[A-Za-z0-9_-]{22}$/;
const B64URL_RE = /^[A-Za-z0-9_-]+$/;

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...extra } });
}
const fail = (error: string, status: number, fields?: string[]) =>
  json(fields ? { ok: false, error, fields } : { ok: false, error }, status);

class TooLarge extends Error {}
class NotJson extends Error {}

async function readJson(request: Request, cap: number): Promise<Record<string, unknown>> {
  const declared = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > cap) throw new TooLarge();
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > cap) {
        await reader.cancel();
        throw new TooLarge();
      }
      chunks.push(value);
    }
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(all));
  } catch {
    throw new NotJson();
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new NotJson();
  return parsed as Record<string, unknown>;
}

async function turnstileOk(env: ApiEnv, token: unknown, request: Request): Promise<boolean> {
  if (!env.TURNSTILE_SECRET || typeof token !== "string" || token === "" || token.length > 2048) return false;
  const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.set("remoteip", ip);
  try {
    const res = await fetch(SITEVERIFY, { method: "POST", body: form });
    if (!res.ok) return false;
    const out = (await res.json()) as { success?: unknown };
    return out.success === true;
  } catch {
    return false;
  }
}

const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

/** Page the form was on: path only (no query or fragment), from Referer. */
function pageOf(request: Request): string {
  try {
    const r = request.headers.get("Referer");
    return r ? new URL(r).pathname.replace(/[\r\n]/g, "") : "(unknown)";
  } catch {
    return "(unknown)";
  }
}

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ");

async function handleMessage(kind: "contact" | "feedback", request: Request, env: ApiEnv): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = await readJson(request, SMALL_BODY);
  } catch (e) {
    return e instanceof TooLarge ? fail("too-large", 413) : fail("not-json", 400);
  }
  // Honeypot: pretend success, send nothing.
  if (body["website"] !== undefined && body["website"] !== null && body["website"] !== "") return json({ ok: true });

  const bad: string[] = [];
  const email = (str(body["email"]) ?? "").trim();
  const message = (str(body["message"]) ?? "").trim();
  if (body["email"] !== undefined && body["email"] !== null && typeof body["email"] !== "string") bad.push("email");
  if (email && !looksLikeEmail(email)) bad.push("email");
  if (!message || message.length > (kind === "contact" ? 10_000 : 5_000)) bad.push("message");
  let name = "";
  let app = "";
  if (kind === "contact") {
    name = oneLine((str(body["name"]) ?? "").trim());
    if (!name || name.length > 200) bad.push("name");
  } else {
    app = str(body["app"]) ?? "";
    if (!APPS.includes(app)) bad.push("app");
  }
  if (bad.length) return fail("invalid", 400, [...new Set(bad)]);

  if (!(await turnstileOk(env, body["turnstileToken"], request))) return fail("turnstile", 400);

  const page = pageOf(request);
  const text =
    kind === "contact"
      ? `Name: ${name}\nEmail: ${email || "(not given)"}\nMessage:\n${message}\n\nSent from page: ${page}\n`
      : `App: ${app}\nEmail: ${email || "(not given)"}\nFeedback:\n${message}\n\nSent from page: ${page}\n`;
  const ok = await sendMail(env, {
    subject: kind === "contact" ? "ExpungeKY contact form" : `ExpungeKY feedback (${app})`,
    text,
    ...(email ? { replyTo: email } : {}),
  });
  return ok ? json({ ok: true }) : fail("send", 502);
}

function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function saveResume(request: Request, env: ApiEnv): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = await readJson(request, RESUME_BODY);
  } catch (e) {
    return e instanceof TooLarge ? fail("too-large", 413) : fail("not-json", 400);
  }
  const app = str(body["app"]) ?? "";
  const data = str(body["data"]) ?? "";
  const bad: string[] = [];
  if (!APPS.includes(app)) bad.push("app");
  if (!data || data.length > MAX_DATA || !B64URL_RE.test(data)) bad.push("data");
  if (bad.length) return fail("invalid", 400, bad);
  if (!(await turnstileOk(env, body["turnstileToken"], request))) return fail("turnstile", 400);
  if (!env.RESUME) return fail("storage", 503);
  const id = randomId();
  try {
    // Only app, data (ciphertext the server cannot read) and a version are stored.
    await env.RESUME.put(id, JSON.stringify({ app, data, v: 1 }), { expirationTtl: RESUME_TTL_SECONDS });
  } catch {
    return fail("storage", 503);
  }
  return json({ ok: true, id, expiresAt: new Date(Date.now() + RESUME_TTL_SECONDS * 1000).toISOString() });
}

async function loadResume(id: string, env: ApiEnv): Promise<Response> {
  if (!ID_RE.test(id)) return fail("not-found", 404);
  if (!env.RESUME) return fail("storage", 503);
  let raw: string | null;
  try {
    raw = await env.RESUME.get(id);
  } catch {
    return fail("storage", 503);
  }
  if (raw === null) return fail("not-found", 404);
  try {
    const rec = JSON.parse(raw) as { app?: unknown; data?: unknown };
    if (typeof rec.app !== "string" || typeof rec.data !== "string") return fail("not-found", 404);
    return json({ ok: true, app: rec.app, data: rec.data });
  } catch {
    return fail("not-found", 404);
  }
}

/** Returns a Response for /api/* paths. Same-origin only; no CORS headers are ever added. */
export async function handleApi(request: Request, env: ApiEnv): Promise<Response> {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if ((origin !== null && origin !== url.origin) || request.headers.get("Sec-Fetch-Site") === "cross-site") {
    return fail("forbidden", 403);
  }
  const path = url.pathname.replace(/\/+$/, "");
  const method = request.method;
  const only = (allowed: string, run: () => Promise<Response> | Response) =>
    method === allowed ? run() : json({ ok: false, error: "method-not-allowed" }, 405, { Allow: allowed });

  if (path === "/api/config") {
    return only("GET", () =>
      Response.json({ turnstileSiteKey: env.TURNSTILE_SITE_KEY ?? "" }, { headers: { "Cache-Control": "public, max-age=300" } }),
    );
  }
  if (path === "/api/contact") return only("POST", () => handleMessage("contact", request, env));
  if (path === "/api/feedback") return only("POST", () => handleMessage("feedback", request, env));
  if (path === "/api/resume") return only("POST", () => saveResume(request, env));
  if (path.startsWith("/api/resume/")) return only("GET", () => loadResume(path.slice("/api/resume/".length), env));
  return json({ error: "Not found" }, 404);
}
