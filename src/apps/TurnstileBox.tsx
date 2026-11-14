// A Turnstile widget that exists only while this component is on screen (the feedback screen, the Continue later dialog).
// The script is requested when the box first appears, never before.
import { useEffect, useRef } from "preact/hooks";
import { mountTurnstile, type TurnstileHandle } from "../lib/client/turnstile.ts";

/** Where the mounted widget's handle can be found; `current` is null while no box is on screen. */
export interface TurnstileSlot {
  current: Promise<TurnstileHandle> | null;
}

export const newSlot = (): TurnstileSlot => ({ current: null });

/** A fresh token from the widget in `slot` (rejects when there is none, or it failed). */
export function slotToken(slot: TurnstileSlot): Promise<string> {
  return slot.current ? slot.current.then((h) => h.getToken()) : Promise.reject(new Error("no turnstile"));
}

/** Asks for a new token after one was used. */
export function slotReset(slot: TurnstileSlot): void {
  slot.current?.then((h) => h.reset(), () => {});
}

export function TurnstileBox({ slot }: { slot: TurnstileSlot }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mounted = mountTurnstile(el.current!);
    mounted.catch(() => {}); // the caller finds out when it asks for a token
    slot.current = mounted;
    return () => {
      if (slot.current === mounted) slot.current = null;
      mounted.then((h) => h.destroy(), () => {});
    };
  }, [slot]);
  return <div class="turnstile-box" ref={el} />;
}
