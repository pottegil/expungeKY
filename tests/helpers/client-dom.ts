// Small helpers shared by the browser-side tests (happy-dom).
import { act } from "preact/test-utils";
import { vi } from "vitest";

/** Lets pending promises and timers run inside act(). */
export const settle = (ms = 25): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, ms)); });

export async function waitFor(cond: () => boolean, what = "condition", tries = 80): Promise<void> {
  for (let i = 0; i < tries; i++) {
    if (cond()) return;
    await settle(10);
  }
  throw new Error(`timed out waiting for ${what}`);
}

export interface Spies {
  storage: ReturnType<typeof vi.spyOn>[];
  cookie: ReturnType<typeof vi.spyOn>;
  idb: ReturnType<typeof vi.fn>;
  consoles: ReturnType<typeof vi.spyOn>[];
  /** Fails if any of them was touched. */
  expectUntouched(expectFn: (v: unknown) => { not: { toHaveBeenCalled(): void } }): void;
}

/** Spies on every browser place an answer could be kept or leaked to: Web Storage, cookies, IndexedDB, the console. */
export function watchPrivacy(): Spies {
  const storage = (["getItem", "setItem", "removeItem", "clear"] as const).map((k) => vi.spyOn(Storage.prototype, k));
  const cookie = vi.spyOn(document, "cookie", "set");
  const idb = vi.fn();
  vi.stubGlobal("indexedDB", { open: idb, deleteDatabase: idb });
  const consoles = (["log", "info", "warn", "error", "debug"] as const).map((k) => vi.spyOn(console, k));
  return {
    storage, cookie, idb, consoles,
    expectUntouched(expectFn) {
      for (const s of [...storage, cookie, idb, ...consoles]) expectFn(s).not.toHaveBeenCalled();
    },
  };
}

export function setUrl(url: string): void {
  (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(url);
}
