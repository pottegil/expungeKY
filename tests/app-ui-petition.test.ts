// @vitest-environment happy-dom
// Behaviour of the petition interview in a DOM (the generic Interview bound to petitionDef): the opening sequence, live
// "overflow" notes, max-length validation, +add, the review list, mailto links, non-interactive document items, and the privacy
// promises. Long recorded paths are replayed through the engine (docs/04-petition-app/raw/edges.json), not typed by hand.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachments, PETITION_VARS as V } from "../src/engine/index.ts";
import type { State } from "../src/engine/index.ts";
import { mountInterview, type Mounted } from "./helpers/interview-dom.ts";
import { applyStep, loadEdges, loadPetitionApp } from "./helpers/replay.ts";
import { start } from "../src/engine/index.ts";

const app = loadPetitionApp();
const edges = loadEdges("04-petition-app");
const S = app.content.strings as Record<string, string>;
const fieldOf = (sid: string, name: string) => app.screenById[sid]!.fields.find((f) => (f as { name?: string }).name === name)!;

/** The session state sitting on screen `sid`, reached by replaying the first recorded path that arrives there. */
function stateAt(sid: string, pick: (e: (typeof edges)[number]) => boolean = () => true): State {
  const block = app.screenById[sid]!.blockId;
  const edge = edges.find((e) => e.to === block && pick(e));
  if (!edge) throw new Error(`no recorded edge into ${sid}`);
  let state = start(app);
  for (const [blockId, answer] of edge.path) state = applyStep(app, state, blockId, answer);
  expect(state.screen).toBe(sid);
  return state;
}

let m: Mounted;
const spies: Array<{ mockRestore(): void }> = [];
afterEach(() => {
  m?.unmount();
  spies.splice(0).forEach((s) => s.mockRestore());
  vi.unstubAllGlobals();
});

const tick = (sid: string, varName: string): Promise<void> => m.click(m.q(`[data-field="${varName}"] input[type=checkbox]`));
async function chooseCase(value: string): Promise<void> {
  const i = app.screenById["S07"]!.fields.find((f) => f.var === V.TYPE_OF_EXPUNGEMENT)!.choices.findIndex((c) => c.value === value);
  await m.click(m.qa(`[data-field="${V.TYPE_OF_EXPUNGEMENT}"] input[type=radio]`)[i]!);
}
/** S01 -> S02 (personal information typed) -> S03 -> S04 (skip box ticked) -> S07. */
async function toS07(): Promise<void> {
  m = await mountInterview(app);
  expect(m.screenId()).toBe("S01");
  await m.cont();
  expect(m.screenId()).toBe("S02");
  await m.type(`#f-${fieldOf("S02", "Full_Name").var}`, "Test Person");
  await m.type(`#f-${fieldOf("S02", "Street_Address").var}`, "1 Test Street");
  await m.cont(); // DOB and SSN left blank
  expect(m.screenId()).toBe("S03");
  await m.click(m.qa(`[data-field="${V.ATTORNEY}"] input[type=radio]`)[1]!); // lawyer: No
  await m.cont();
  expect(m.screenId()).toBe("S04");
  await tick("S04", V.SKIP_TO_CHARGES);
  await m.cont();
  expect(m.screenId()).toBe("S07");
}

describe("the opening sequence", () => {
  it("S01 to S07 with personal information, nothing required", async () => {
    await toS07();
  });

  it("S02 fields: text inputs without a maxlength, none required, autofill hints only where unambiguous", async () => {
    m = await mountInterview(app, stateAt("S02"));
    for (const f of app.screenById["S02"]!.fields.filter((x) => x.datatype === "text")) {
      const el = m.q<HTMLInputElement>(`#f-${f.var}`);
      expect(el.getAttribute("maxlength")).toBeNull(); // too-long text is reported on Continue, never cut off silently
      expect(el.hasAttribute("required")).toBe(false);
      expect(el.hasAttribute("aria-required")).toBe(false);
    }
    expect(m.q(`#f-${fieldOf("S02", "SSN").var}`).getAttribute("autocomplete")).toBe("off");
    expect(m.q(`#f-${fieldOf("S02", "DOB").var}`).getAttribute("autocomplete")).toBe("off");
    expect(m.q(`#f-${fieldOf("S02", "Full_Name").var}`).getAttribute("autocomplete")).toBe("name");
  });

  for (const [type, first] of [["Felony", "S09"], ["Misdemeanor", "S11"], ["Non Conviction", "S10"]] as const) {
    it(`${type} reaches its first data screen ${first}`, async () => {
      await toS07();
      await chooseCase(type);
      await m.cont();
      expect(m.screenId()).toBe(first);
      expect(m.qa("input[type=text]").length).toBeGreaterThan(3);
    });
  }
});

describe("max length", () => {
  it("shows the platform's string-too-large message, with the limit filled in, and does not move on", async () => {
    m = await mountInterview(app);
    await m.cont();
    const f = fieldOf("S02", "Full_Name");
    await m.type(`#f-${f.var}`, "x".repeat((f.max as number) + 1));
    await m.cont();
    expect(m.screenId()).toBe("S02");
    const err = m.q(`#f-${f.var}-err`);
    expect(err.textContent).toBe(S["validations.string-too-large"]!.replace("%{max}", String(f.max)));
    expect(m.q(`#f-${f.var}`).getAttribute("aria-invalid")).toBe("true");
  });
});

describe("overflow notes while typing", () => {
  it("appear at 250 characters and disappear at 249, announced politely, without pressing Continue", async () => {
    m = await mountInterview(app, stateAt("S32"));
    expect(m.screenId()).toBe("S32");
    const area = fieldOf("S32", "F_Agencies");
    const note = app.screenById["S32"]!.fields.find((f) => f.datatype === "note" && f.showIf !== null)!;
    const sel = `[data-field="${note.var}"]`;
    expect(m.qa(sel).length).toBe(0);
    await m.type(`#f-${area.var}`, "a".repeat(249));
    expect(m.qa(sel).length).toBe(0);
    await m.type(`#f-${area.var}`, "a".repeat(250));
    expect(m.qa(sel).length).toBe(1);
    expect(m.q(sel).closest("[aria-live=polite]")).not.toBeNull();
    await m.type(`#f-${area.var}`, "a".repeat(249));
    expect(m.qa(sel).length).toBe(0);
    expect(m.screenId()).toBe("S32");
  });

  it("the live region exists before the note appears (so the change is announced)", async () => {
    m = await mountInterview(app, stateAt("S32"));
    const note = app.screenById["S32"]!.fields.find((f) => f.datatype === "note" && f.showIf !== null)!;
    expect(m.q(`[aria-live=polite]`)).not.toBeNull();
    expect(m.qa(`[data-field="${note.var}"]`).length).toBe(0);
  });
});

describe("loops", () => {
  it("the review screen lists the petition by number; +add starts the next petition at S04 without asking S02 again", async () => {
    m = await mountInterview(app, stateAt("S47"));
    expect(m.screenId()).toBe("S47");
    const items = m.qa("ol.loop-list li");
    expect(items.length).toBe(1);
    expect(m.q(".loop-num").textContent).toBe("1");
    await m.click(m.q("[data-action=add]"));
    expect(m.screenId()).toBe("S04");
    expect(m.qa(`#f-${fieldOf("S02", "Full_Name").var}`).length).toBe(0);
  });
});

describe("links", () => {
  it("a mailto link is rendered with its exact captured href, in the same tab", async () => {
    m = await mountInterview(app, stateAt("S32"));
    const raw = app.content.screens.find((s) => s.id === "S32")!;
    const wanted = (raw.fields.map((f) => (f as { label: string }).label).join("\n").match(/\]\((mailto:[^)]*)\)/g) ?? []).map((x) => x.slice(2, -1));
    expect(wanted.length).toBeGreaterThan(0);
    const got = m.qa("a[href^='mailto:']");
    expect(got.map((a) => a.getAttribute("href"))).toEqual(wanted);
    got.forEach((a) => expect(a.hasAttribute("target")).toBe(false));
  });
});

describe("documents", () => {
  it("S57 offers each document as a download control with the engine's filename (generation: tests/app-documents-petition.test.ts)", async () => {
    const state = stateAt("S57", (e) => (e.to_attachments ?? []).length > 0);
    const offered = attachments(app, state);
    expect(offered.length).toBeGreaterThan(0);
    m = await mountInterview(app, state, async () => ({ bytes: new Uint8Array([37, 80, 68, 70]), substituted: [] }));
    expect(m.screenId()).toBe("S57");
    const rows = m.qa(".docs li");
    expect(rows.map((r) => r.querySelector("[data-part=filename]")!.textContent)).toEqual(offered.map((o) => o.filename));
    for (const r of rows) {
      expect(r.getAttribute("aria-disabled")).toBeNull();
      expect(r.querySelector("svg.doc-icon")).not.toBeNull();
      expect(r.querySelectorAll("button.doc-button")).toHaveLength(1);
    }
  });
});

describe("privacy", () => {
  it("touches no fetch, XMLHttpRequest, storage, cookie, beacon or console output, and leaves the URL alone", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const xhr = vi.fn();
    vi.stubGlobal("XMLHttpRequest", xhr);
    const beacon = vi.fn();
    vi.stubGlobal("navigator", { ...navigator, sendBeacon: beacon });
    const storage = [
      vi.spyOn(Storage.prototype, "getItem"), vi.spyOn(Storage.prototype, "setItem"), vi.spyOn(Storage.prototype, "removeItem"),
      vi.spyOn(Storage.prototype, "clear"),
    ];
    const cookie = vi.spyOn(document, "cookie", "set");
    const consoles = (["log", "info", "warn", "error", "debug"] as const).map((k) => vi.spyOn(console, k));
    spies.push(...storage, cookie, ...consoles);

    await toS07();
    await chooseCase("Felony");
    await m.cont();
    expect(m.screenId()).toBe("S09");
    await m.type(`#f-${fieldOf("S09", "F_Case_Number").var}`, "00-X-000");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhr).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    storage.forEach((s) => expect(s).not.toHaveBeenCalled());
    expect(cookie).not.toHaveBeenCalled();
    consoles.forEach((c) => expect(c).not.toHaveBeenCalled());
    expect(location.search + location.hash).toBe("");
  });
});

describe("S79: installment payment plan (added by the rebuild)", () => {
  it("conditional fields appear as soon as Yes and 'other' are chosen; a blank screen continues to S53", async () => {
    const s53 = app.screenById["S53"]!.blockId;
    const s41 = app.screenById["S41"]!.blockId;
    const edge = edges.find((e) => e.from === s41 && e.to === s53)!;
    let state = start(app);
    for (const [blockId, answer] of edge.path) state = applyStep(app, state, blockId, answer, { stopAtAdded: true });
    m = await mountInterview(app, state);
    expect(m.screenId()).toBe("S79");
    const has = (v: string): boolean => m.q(`[data-field="${v}"]`) !== null;
    const radios = (v: string): HTMLElement[] => m.qa(`[data-field="${v}"] input[type=radio]`);
    expect([has("x_installment_amount"), has("x_installment_frequency"), has("x_installment_other")]).toEqual([false, false, false]);
    await m.click(radios("x_installment_plan")[0]!); // Yes
    expect([has("x_installment_amount"), has("x_installment_frequency"), has("x_installment_other")]).toEqual([true, true, false]);
    expect(radios("x_installment_frequency")).toHaveLength(5);
    await m.click(radios("x_installment_frequency")[4]!); // other
    expect(has("x_installment_other")).toBe(true);
    await m.click(radios("x_installment_frequency")[0]!);
    expect(has("x_installment_other")).toBe(false);
    await m.click(radios("x_installment_plan")[1]!); // No
    expect([has("x_installment_amount"), has("x_installment_frequency")]).toEqual([false, false]);
    await m.cont();
    expect(m.screenId()).toBe("S53");
  });
});
