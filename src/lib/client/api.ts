// Calls to the site's own Worker API (same origin, JSON). Nothing here logs, and nothing typed by a visitor goes in a URL.

export interface ApiOk<T> {
  ok: true;
  data: T;
}
export interface ApiFail {
  ok: false;
  /** HTTP status, 0 when the request never got an answer. */
  status: number;
  /** The server's error code ("invalid", "turnstile", "send", "storage") when it gave one. */
  error: string;
  /** Names of fields the server found invalid. */
  fields: string[];
}
export type ApiResult<T> = ApiOk<T> | ApiFail;

async function call<T>(url: string, init: RequestInit): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, credentials: "same-origin", cache: "no-store", referrerPolicy: "no-referrer" });
  } catch {
    return { ok: false, status: 0, error: "network", fields: [] };
  }
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await res.json();
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    /* not JSON */
  }
  if (res.ok && body["ok"] !== false) return { ok: true, data: body as T };
  const fields = Array.isArray(body["fields"]) ? (body["fields"] as unknown[]).filter((f): f is string => typeof f === "string") : [];
  return { ok: false, status: res.status, error: typeof body["error"] === "string" ? body["error"] : "unknown", fields };
}

const post = <T>(url: string, body: unknown): Promise<ApiResult<T>> =>
  call<T>(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

let siteKey: Promise<string> | undefined;
/** The Turnstile site key (asked once per page). Rejects when the Worker cannot say. */
export function getSiteKey(): Promise<string> {
  siteKey ??= call<{ turnstileSiteKey?: unknown }>("/api/config", { method: "GET" }).then((r) => {
    if (!r.ok || typeof r.data.turnstileSiteKey !== "string" || r.data.turnstileSiteKey === "") throw new Error("no site key");
    return r.data.turnstileSiteKey;
  });
  siteKey.catch(() => {
    siteKey = undefined; // try again next time
  });
  return siteKey;
}

export interface ContactBody {
  name: string;
  email: string;
  message: string;
  website: string;
  turnstileToken: string;
}
export const postContact = (b: ContactBody): Promise<ApiResult<{ ok: true }>> => post("/api/contact", b);

export interface FeedbackBody {
  app: "eligibility" | "petition";
  message: string;
  email: string;
  turnstileToken: string;
}
export const postFeedback = (b: FeedbackBody): Promise<ApiResult<{ ok: true }>> => post("/api/feedback", b);

export interface ResumeBody {
  app: string;
  data: string;
  turnstileToken: string;
}
export const postResume = (b: ResumeBody): Promise<ApiResult<{ ok: true; id: string; expiresAt: string | number }>> => post("/api/resume", b);

export const getResume = (id: string): Promise<ApiResult<{ ok: true; app: string; data: string }>> =>
  call(`/api/resume/${encodeURIComponent(id)}`, { method: "GET" });
