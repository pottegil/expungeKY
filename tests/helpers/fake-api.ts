// A fake Worker API and a fake Turnstile for the browser-side tests. Records every request.
import { vi } from "vitest";

export interface Call {
  url: string;
  method: string;
  body: string;
}

export interface FakeApi {
  calls: Call[];
  /** Resume records the fake stored, by id. */
  stored: Map<string, { app: string; data: string }>;
  /** Responses for the POST endpoints; set before acting. Default: 200 {ok:true}. */
  reply: { contact: () => Response | Promise<Response>; feedback: () => Response | Promise<Response>; resume: (() => Response) | null };
  turnstile: { renders: number; resets: number; removes: number; tokens: string[] };
  posts(path: string): Call[];
}

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
export { json };

export function installFakeApi(): FakeApi {
  const api: FakeApi = {
    calls: [],
    stored: new Map(),
    reply: { contact: () => json({ ok: true }), feedback: () => json({ ok: true }), resume: null },
    turnstile: { renders: 0, resets: 0, removes: 0, tokens: [] },
    posts: (path) => api.calls.filter((c) => c.method === "POST" && c.url === path),
  };
  let n = 0;
  vi.stubGlobal("fetch", async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method ?? "GET").toUpperCase();
    api.calls.push({ url, method, body: typeof init?.body === "string" ? init.body : "" });
    if (url === "/api/config") return json({ turnstileSiteKey: "site-key" });
    if (url === "/api/contact" && method === "POST") return api.reply.contact();
    if (url === "/api/feedback" && method === "POST") return api.reply.feedback();
    if (url === "/api/resume" && method === "POST") {
      if (api.reply.resume) return api.reply.resume();
      const b = JSON.parse(init!.body as string) as { app: string; data: string };
      const id = `id${++n}`;
      api.stored.set(id, { app: b.app, data: b.data });
      return json({ ok: true, id, expiresAt: "2099-01-01T00:00:00Z" });
    }
    const m = /^\/api\/resume\/([^/]+)$/.exec(url);
    if (m && method === "GET") {
      const rec = api.stored.get(decodeURIComponent(m[1]!));
      return rec ? json({ ok: true, app: rec.app, data: rec.data }) : json({ ok: false, error: "not_found" }, 404);
    }
    return json({ ok: false }, 404);
  });
  let wid = 0;
  const callbacks = new Map<string, (t: string) => void>();
  (window as unknown as { turnstile: unknown }).turnstile = {
    render(_el: HTMLElement, o: { callback(t: string): void }) {
      api.turnstile.renders++;
      const token = `tok-${++wid}`;
      api.turnstile.tokens.push(token);
      const id = `w${wid}`;
      callbacks.set(id, o.callback);
      queueMicrotask(() => o.callback(token));
      return id;
    },
    reset(id: string) {
      api.turnstile.resets++;
      const token = `tok-${++wid}`;
      api.turnstile.tokens.push(token);
      queueMicrotask(() => callbacks.get(id)?.(token)); // like the real widget: a reset issues a fresh token
    },
    remove() {
      api.turnstile.removes++;
    },
  };
  return api;
}

export function removeFakeTurnstile(): void {
  delete (window as unknown as { turnstile?: unknown }).turnstile;
}
