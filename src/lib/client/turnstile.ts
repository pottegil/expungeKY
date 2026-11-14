// Cloudflare Turnstile, loaded only when a screen needs it (contact page, feedback screen, Continue later dialog).
// Nothing else on the site loads a third-party script.
import { getSiteKey } from "./api.ts";

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}
const api = (): TurnstileApi | undefined => (globalThis as { turnstile?: TurnstileApi }).turnstile;

let loading: Promise<TurnstileApi> | undefined;
/** Adds the Turnstile script (once) and resolves when it is ready. */
export function loadTurnstile(): Promise<TurnstileApi> {
  const ready = api();
  if (ready) return Promise.resolve(ready);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_URL;
    s.async = true;
    s.onload = () => {
      const t = api();
      if (t) resolve(t);
      else reject(new Error("turnstile missing"));
    };
    s.onerror = () => reject(new Error("turnstile failed"));
    document.head.appendChild(s);
  });
  loading.catch(() => {
    loading = undefined;
    document.querySelector(`script[src="${SCRIPT_URL}"]`)?.remove();
  });
  return loading;
}

export interface TurnstileHandle {
  /** Resolves with a fresh single-use token (waits for the visitor if a challenge is showing); rejects after `timeoutMs` or on error. */
  getToken(timeoutMs?: number): Promise<string>;
  /** Discards the used token and asks for a new one. Call after every request that used a token. */
  reset(): void;
  destroy(): void;
}

/** Renders a managed-mode widget in `el`. Rejects when the site key or the script cannot be had. */
export async function mountTurnstile(el: HTMLElement): Promise<TurnstileHandle> {
  const [key, t] = await Promise.all([getSiteKey(), loadTurnstile()]);
  let token: Promise<string>;
  let settle: { ok(v: string): void; fail(e: Error): void };
  const fresh = (): void => {
    token = new Promise<string>((ok, fail) => (settle = { ok, fail }));
    token.catch(() => {});
  };
  fresh();
  let gone = false;
  const id = t.render(el, {
    sitekey: key,
    callback: (v: string) => settle.ok(v),
    "error-callback": () => settle.fail(new Error("turnstile error")),
    "expired-callback": () => {
      fresh();
      t.reset(id);
    },
  });
  return {
    getToken(timeoutMs = 60_000) {
      const current = token;
      return new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("turnstile timeout")), timeoutMs);
        current.then(
          (v) => (clearTimeout(timer), resolve(v)),
          (e: Error) => (clearTimeout(timer), reject(e)),
        );
      });
    },
    reset() {
      if (gone) return;
      fresh();
      t.reset(id);
    },
    destroy() {
      if (gone) return;
      gone = true;
      settle.fail(new Error("turnstile removed"));
      t.remove(id);
    },
  };
}
