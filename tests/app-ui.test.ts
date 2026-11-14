// @vitest-environment happy-dom
// Behaviour of the interview island (src/apps) in a DOM: live notes, Clear, validation, Back, loops, documents, session end,
// and the privacy promises (no network, no storage, no logging of answers).
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Interview } from "../src/apps/Interview.tsx";
import { prepareApp } from "../src/apps/prepare.ts";
import type { DocumentBuilder } from "../src/apps/documents.ts";
import { loadEligibilityApp } from "./helpers/replay.ts";

const app = loadEligibilityApp();
const prepared = prepareApp(app.content as never);
const S = app.content.strings as Record<string, string>;

let host: HTMLElement;

async function mount(build?: DocumentBuilder): Promise<void> {
  host = document.createElement("div");
  document.body.appendChild(host);
  await act(() => {
    render(h(Interview, { app, prepared, buildDocument: build }), host);
  });
}
const screenId = (): string => host.querySelector(".screen")!.getAttribute("data-screen")!;
const q = <T extends Element = HTMLElement>(sel: string): T => host.querySelector<T>(sel)!;
const qa = (sel: string): HTMLElement[] => [...host.querySelectorAll<HTMLElement>(sel)];
const textOf = (el: Element | null): string => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const button = (label: string): HTMLButtonElement => {
  const b = qa("button").find((x) => textOf(x) === label);
  if (!b) throw new Error(`no button ${label} on ${screenId()}`);
  return b as HTMLButtonElement;
};
const click = (el: HTMLElement): Promise<void> => act(async () => { el.click(); await new Promise((r) => setTimeout(r, 0)); });
const submitBtn = (): HTMLButtonElement => q<HTMLButtonElement>("button[type=submit], [data-action=continue]");
const cont = (): Promise<void> => click(submitBtn());
/** Pick the n-th choice (0-based) of the n-th group on the screen. */
const pick = (n: number, group = 0): Promise<void> => click(qa("[data-field]").filter((f) => f.querySelector("input[type=radio], input[type=checkbox]"))[group]!.querySelectorAll<HTMLElement>("input")[n]!);
const yes = (group = 0): Promise<void> => pick(0, group);
const no = (group = 0): Promise<void> => pick(1, group);
const type = (sel: string, value: string): Promise<void> =>
  act(() => {
    const el = q<HTMLInputElement>(sel);
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });

// F_Guilty = choice 0 of S02; S03 pardon yes -> S06 -> yes -> S15 -> no -> S22
async function toS02(): Promise<void> { await cont(); } // S01 -> S02
async function felonyPath(): Promise<void> {
  await pick(0); await cont(); // S02 felony
  await yes(); await cont(); // S03 pardon
  await yes(); await cont(); // S06 sentence over 5 years ago
  await no(); await cont(); // S15 convicted in past 5 years: no
  expect(screenId()).toBe("S22");
}
async function felonyToReview(): Promise<void> {
  await pick(0); await cont(); // S02 felony
  await yes(); await cont(); // S03 pardon yes
  await no(); await cont(); // S06 not finished -> review
  expect(screenId()).toBe("S16");
}

const spies: Array<ReturnType<typeof vi.spyOn>> = [];
afterEach(() => {
  render(null, host);
  host.remove();
  spies.splice(0).forEach((s) => s.mockRestore());
  vi.unstubAllGlobals();
});

describe("a screen", () => {
  it("starts on the first screen and shows Continue but no Back", async () => {
    await mount();
    expect(screenId()).toBe("S01");
    expect(textOf(submitBtn())).toBe(S["continue"]);
    expect(qa(".btn-back").length).toBe(0);
  });

  it("moves focus to the screen heading (or screen) and has no tabindex on first load", async () => {
    await mount();
    expect(q(".screen h1").getAttribute("tabindex")).toBeNull();
    await cont();
    expect(screenId()).toBe("S02");
    expect(document.activeElement).toBe(q(".screen"));
    expect(q(".screen").getAttribute("tabindex")).toBe("-1");
  });

  it("uses fieldset and legend for groups, with Yes and No from the platform strings and a Clear button", async () => {
    await mount();
    await toS02();
    await pick(0); await cont(); // S03: yes/no
    const fs = q("fieldset");
    expect(q("legend", ).textContent).not.toBe("");
    expect(qa("fieldset .choice-text").map(textOf)).toEqual([S["yes"], S["no"]]);
    expect(textOf(q(".link-btn"))).toBe(S["clear"]);
    expect(fs.querySelectorAll("input[type=radio]").length).toBe(2);
  });
});

describe("live notes", () => {
  it("appear and disappear as the answer changes, without pressing Continue; Clear un-selects", async () => {
    await mount();
    await toS02();
    await pick(2); await cont(); // S05: ended without a conviction
    await pick(0); await cont(); // acquitted -> S10
    expect(screenId()).toBe("S10");
    expect(q(".notes").getAttribute("aria-live")).toBe("polite");
    expect(qa(".notes .note").length).toBe(0);
    await yes();
    expect(qa(".notes .note").length).toBe(1);
    expect(screenId()).toBe("S10");
    await no();
    expect(qa(".notes .note").length).toBe(0);
    await yes();
    expect(qa(".notes .note").length).toBe(1);
    await click(button(S["clear"]!));
    expect(qa("input[type=radio]").filter((i) => (i as HTMLInputElement).checked).length).toBe(0);
    expect(qa(".notes .note").length).toBe(0);
  });
});

describe("validation", () => {
  it("a required field left empty shows the platform strings, blocks Continue, marks the field and focuses it", async () => {
    await mount();
    await toS02();
    await pick(2); await cont(); // S05 (required radio)
    expect(screenId()).toBe("S05");
    await cont();
    expect(screenId()).toBe("S05");
    expect(textOf(q(".field-error"))).toBe(S["validations.required"]);
    expect(textOf(q(".error-summary"))).toBe(S["validations.required-warning"]);
    expect(q(".error-summary").getAttribute("role")).toBe("alert");
    const invalid = qa("[aria-invalid=true]");
    expect(invalid.length).toBeGreaterThan(0);
    expect(document.activeElement).toBe(invalid[0]);
    expect(q("fieldset").getAttribute("aria-describedby")).toBe(q(".field-error").id);
    await pick(0); // answering clears that field's error
    expect(qa(".field-error").length).toBe(0);
    await cont();
    expect(screenId()).not.toBe("S05");
  });
});

describe("Back", () => {
  it("keeps the answers of the screen you return to", async () => {
    await mount();
    await toS02();
    await pick(1); await cont(); // S04
    expect(screenId()).toBe("S04");
    await click(q(".btn-back"));
    expect(screenId()).toBe("S02");
    expect((qa("input[type=radio]")[1] as HTMLInputElement).checked).toBe(true);
  });

  it("warns before leaving the loop, with Confirm and Cancel from the platform strings", async () => {
    await mount();
    await toS02();
    await click(q(".btn-back"));
    const dlg = q("dialog");
    expect(textOf(dlg.querySelector("p"))).toBe(S["loops.back-warning"]);
    expect(qa("dialog button").map(textOf)).toEqual([S["cancel"], S["confirm"]]);
    await click(button(S["cancel"]!));
    expect(screenId()).toBe("S02");
    expect(host.querySelector("dialog")).toBeNull();
    await click(q(".btn-back"));
    await click(button(S["confirm"]!));
    expect(screenId()).toBe("S01");
  });
});

describe("loop review", () => {
  it("lists numbered items with Edit and Delete, plus Add and Continue; delete renumbers; Add and Edit re-enter the loop", async () => {
    await mount();
    await toS02();
    await felonyToReview();
    expect(qa(".loop-item .loop-num").map(textOf)).toEqual(["1"]);
    expect(qa(".loop-item button").map((b) => b.getAttribute("aria-label"))).toEqual([`${S["loops.edit"]} 1`, `${S["loops.delete"]} 1`]);
    expect(textOf(q("[data-action=add]"))).toBe(S["loops.add"]);
    expect(textOf(q("[data-action=continue]"))).toBe(S["loops.continue"]);

    await click(q("[data-action=add]"));
    expect(screenId()).toBe("S02");
    await felonyToReview();
    expect(qa(".loop-num").map(textOf)).toEqual(["1", "2"]);

    await click(qa(".loop-item button")[1]!); // Delete 1
    expect(qa(".loop-num").map(textOf)).toEqual(["1"]);

    await click(qa(".loop-item button")[0]!); // Edit 1
    expect(screenId()).toBe("S02");
    expect((qa("input[type=radio]")[0] as HTMLInputElement).checked).toBe(true); // pre-filled
  });

  it("Back from an added item returns to the review screen", async () => {
    await mount();
    await toS02();
    await felonyToReview();
    await click(q("[data-action=add]"));
    await click(q(".btn-back"));
    expect(screenId()).toBe("S16");
    expect(qa(".loop-num").length).toBe(1);
  });
});

describe("a whole short session", () => {
  it("reaches the session-end string, with no form and no Back", async () => {
    await mount();
    await toS02();
    await felonyToReview();
    await click(q("[data-action=continue]")); // review -> feedback
    expect(screenId()).toBe("S23");
    await cont();
    expect(screenId()).toBe("S29");
    await cont();
    expect(screenId()).toBe("S35");
    expect(textOf(q(".screen"))).toBe(S["session-end-block"]);
    expect(qa("form, button").length).toBe(0);
  });
});

describe("privacy", () => {
  it("touches no fetch, XMLHttpRequest, storage, cookie or console.log during a session without documents", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const xhr = vi.fn();
    vi.stubGlobal("XMLHttpRequest", xhr);
    const storage = [
      vi.spyOn(Storage.prototype, "getItem"), vi.spyOn(Storage.prototype, "setItem"), vi.spyOn(Storage.prototype, "removeItem"),
      vi.spyOn(Storage.prototype, "clear"),
    ];
    const cookie = vi.spyOn(document, "cookie", "set");
    const log = vi.spyOn(console, "log");
    const beacon = vi.fn();
    vi.stubGlobal("navigator", { ...navigator, sendBeacon: beacon });
    spies.push(...storage, cookie, log);

    await mount();
    await toS02();
    await felonyToReview();
    await click(q("[data-action=continue]"));
    await click(qa("input[type=checkbox]")[0]!); // feedback box: reveals the free-text fields
    await type("textarea", "some feedback");
    await type("input[type=text]", "me@example.com");
    await cont();
    await cont();
    expect(screenId()).toBe("S35");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhr).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    storage.forEach((s) => expect(s).not.toHaveBeenCalled());
    expect(cookie).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(location.search + location.hash).toBe("");
  });

  it("registers a leave-page warning once there are answers, and removes it at the end of the session", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    spies.push(add, remove);
    await mount();
    const has = (spy: typeof add): boolean => spy.mock.calls.some((c) => (c[0] as string) === "beforeunload");
    expect(has(add)).toBe(false);
    await toS02();
    expect(has(add)).toBe(true);
    await felonyToReview();
    await click(q("[data-action=continue]"));
    await cont();
    await cont();
    expect(screenId()).toBe("S35");
    expect(has(remove)).toBe(true);
  });
});

describe("documents", () => {
  it("offers a download control with the engine's filename; a click builds the document with the user's label", async () => {
    const created: Blob[] = [];
    vi.stubGlobal("URL", Object.assign(URL, {
      createObjectURL: (b: Blob) => { created.push(b); return "blob:test"; },
      revokeObjectURL: vi.fn(),
    }));
    const build = vi.fn(async () => ({ bytes: new Uint8Array([37, 80, 68, 70]), substituted: [] as string[] }));
    await mount(build as unknown as DocumentBuilder);
    await toS02();
    await felonyPath();
    // S22: not pending, tick the printout box, type a label
    await pick(1); // "No, I have no pending..."
    const box = qa("input[type=checkbox]")[0]!;
    await click(box);
    await type("input[type=text]", "My label");
    await cont();
    expect(screenId()).toBe("S28");
    const doc = q(".doc-button");
    expect(textOf(doc)).toBe("My label - Answers_Felony_Pardon");
    await click(doc);
    expect(build).toHaveBeenCalledWith(expect.objectContaining({ label: "My label", offered: expect.objectContaining({ globalTemplateId: "12" }) }));
    expect(created.length).toBe(1);
    expect(created[0]!.type).toBe("application/pdf");
  });

  it("shows an error from ui-strings when the label is too long", async () => {
    const { DocumentError } = await import("../src/apps/documents.ts");
    const { DOC_LABEL_TOO_LONG } = await import("../src/ui-strings.ts");
    await mount((async () => { throw new DocumentError("label-too-long"); }) as DocumentBuilder);
    await toS02();
    await felonyPath();
    await pick(1);
    await click(qa("input[type=checkbox]")[0]!);
    await cont();
    await click(q(".doc-button"));
    expect(textOf(q(".doc-error"))).toBe(DOC_LABEL_TOO_LONG);
    expect(q(".doc-error").getAttribute("role")).toBe("alert");
  });
});
