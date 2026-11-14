// DOM helpers for testing the Interview island under happy-dom (used by tests/app-ui-petition.test.ts).
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { Interview } from "../../src/apps/Interview.tsx";
import type { DocumentBuilder } from "../../src/apps/documents.ts";
import { prepareApp } from "../../src/apps/prepare.ts";
import type { App, State } from "../../src/engine/index.ts";

export interface Mounted {
  host: HTMLElement;
  screenId(): string;
  q<T extends Element = HTMLElement>(sel: string): T;
  qa(sel: string): HTMLElement[];
  click(el: HTMLElement): Promise<void>;
  cont(): Promise<void>;
  /** Sets a text field's value and fires an input event, like typing (or pasting) it. */
  type(sel: string, value: string): Promise<void>;
  unmount(): void;
}

export async function mountInterview(app: App, initial?: State, buildDocument?: DocumentBuilder): Promise<Mounted> {
  const prepared = prepareApp(app.content as never);
  const host = document.createElement("div");
  document.body.appendChild(host);
  await act(() => {
    render(h(Interview, { app, prepared, initial, buildDocument }), host);
  });
  const q = <T extends Element = HTMLElement>(sel: string): T => host.querySelector<T>(sel)!;
  const qa = (sel: string): HTMLElement[] => [...host.querySelectorAll<HTMLElement>(sel)];
  const click = (el: HTMLElement): Promise<void> =>
    act(async () => {
      el.click();
      await new Promise((r) => setTimeout(r, 0));
    });
  return {
    host,
    screenId: () => host.querySelector(".screen")!.getAttribute("data-screen")!,
    q,
    qa,
    click,
    cont: () => click(q("button[type=submit], [data-action=continue]")),
    type: (sel, value) =>
      act(() => {
        const el = q<HTMLInputElement>(sel);
        el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }),
    unmount: () => {
      render(null, host);
      host.remove();
    },
  };
}
