// @vitest-environment happy-dom
// The petition app's document downloads in a DOM: the real Interview + the real petition-documents builder + the real PDF code,
// with fetch stubbed to read templates/ from disk. Paths are recorded ones (docs/04-petition-app/generated-samples,
// docs/08-live-checks/pdf) replayed through the engine, as tests/documents-petition.test.ts does.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Interview } from "../src/apps/Interview.tsx";
import { petitionDocumentBuilder } from "../src/apps/petition-documents.ts";
import { prepareApp } from "../src/apps/prepare.ts";
import { attachments, loopAdd, loopContinue, start } from "../src/engine/index.ts";
import type { Answers, State } from "../src/engine/index.ts";
import { flattenPreview, resolveDocumentValues } from "../src/pdf/petition/fill.ts";
import type { PetitionTemplateIndex } from "../src/pdf/petition/templates.ts";
import { DOC_ERROR, DOC_FORM_CHANGED, DOC_PREPARING } from "../src/ui-strings.ts";
import { pageGeometry, widgets } from "./helpers/pdf.ts";
import { applyStep, loadEdges, loadPetitionApp } from "./helpers/replay.ts";

const root = resolve(import.meta.dirname, "..");
const samplesDir = join(root, "docs/04-petition-app/generated-samples");
const liveDir = join(root, "docs/08-live-checks/pdf");
const app = loadPetitionApp();
const index = JSON.parse(readFileSync(join(root, "templates/petition/index.json"), "utf8")) as PetitionTemplateIndex;

type Path = [string, Answers | null][];
const pathOf = (file: string): Path => (JSON.parse(readFileSync(file, "utf8")) as { path: Path }).path;

function replay(path: Path): State {
  let state = start(app);
  for (const [recorded, answer] of path) {
    const block = recorded.split(" ")[0]!;
    if (block.startsWith("REPEAT_LOOP")) state = loopAdd(app, state);
    else if (block.startsWith("TERMINATE_LOOP")) state = loopContinue(app, state);
    else state = applyStep(app, state, block, answer);
  }
  return state;
}
const setAnswer = (path: Path, block: string, patch: Answers): Path => {
  const p = structuredClone(path);
  Object.assign(p.find(([b]) => b === block)![1]!, patch);
  return p;
};
const misdPath = (): Path => pathOf(join(samplesDir, "variant_Misd_other_court.path.json"));
const AGENCIES = ["1571092", "___ivn_168"] as const;

// ---- harness ------------------------------------------------------------------------------------------------------------

interface Harness {
  host: HTMLElement;
  requests: { url: string; init: RequestInit | undefined }[];
  downloads: { name: string; blob: Blob }[];
  rows(): HTMLElement[];
  click(i: number): Promise<void>;
  bytes(i: number): Promise<Uint8Array>;
  unmount(): void;
}
let current: Harness | null = null;
const revoked: string[] = [];

function fileFor(url: string): Buffer | null {
  const m = /^\/app-files\/(petition|fonts)\/([^/?#]+)$/.exec(url);
  if (!m) return null;
  try {
    return readFileSync(join(root, "templates", m[1]!, m[2]!));
  } catch {
    return null;
  }
}

async function mountDocs(state: State, opts: { missing?: (url: string) => boolean } = {}): Promise<Harness> {
  const requests: Harness["requests"] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    requests.push({ url: String(url), init });
    const buf = opts.missing?.(String(url)) ? null : fileFor(String(url));
    if (!buf) return { ok: false, status: 404, json: async () => ({}), arrayBuffer: async () => new ArrayBuffer(0) };
    return {
      ok: true,
      status: 200,
      json: async () => JSON.parse(buf.toString("utf8")),
      arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    };
  });
  const downloads: Harness["downloads"] = [];
  let n = 0;
  const blobs = new Map<string, Blob>();
  vi.stubGlobal("URL", Object.assign(URL, {
    createObjectURL: (b: Blob) => {
      const u = `blob:test-${++n}`;
      blobs.set(u, b);
      return u;
    },
    revokeObjectURL: (u: string) => revoked.push(u),
  }));
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push({ name: this.download, blob: blobs.get(this.href)! });
  });
  const host = document.createElement("div");
  document.body.appendChild(host);
  const prepared = prepareApp(app.content as never);
  await act(() => {
    render(h(Interview, { app, prepared, initial: state, buildDocument: petitionDocumentBuilder("/app-files/petition/") }), host);
  });
  const rows = (): HTMLElement[] => [...host.querySelectorAll<HTMLElement>(".docs li")];
  const harness: Harness = {
    host,
    requests,
    downloads,
    rows,
    click: async (i) => {
      await act(async () => {
        rows()[i]!.querySelector<HTMLElement>(".doc-button")!.click();
        await new Promise((r) => setTimeout(r, 0));
      });
      await vi.waitFor(() => expect(rows()[i]!.querySelector(".doc-button")!.getAttribute("aria-disabled")).toBeNull(), { timeout: 20000, interval: 20 });
      await act(async () => {});
    },
    bytes: async (i) => new Uint8Array(await downloads[i]!.blob.arrayBuffer()),
    unmount: () => {
      render(null, host);
      host.remove();
    },
  };
  current = harness;
  return harness;
}

afterEach(() => {
  current?.unmount();
  current = null;
  revoked.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const dump = async (bytes: Uint8Array) => (await widgets(bytes)).map((w) => [w.name, w.v, w.as]);
const sample = (file: string, dir = samplesDir) => new Uint8Array(readFileSync(join(dir, file)));

// ---- tests --------------------------------------------------------------------------------------------------------------

describe("petition documents in the browser", () => {
  it("a misdemeanor final: each offered document downloads with the engine's name and the sample's widget values", async () => {
    const state = replay(misdPath());
    const offered = attachments(app, state);
    expect(offered.map((o) => o.globalTemplateId)).toEqual(["2*writable", "11*writable"]);
    const m = await mountDocs(state);
    expect(m.rows().map((r) => r.querySelector("[data-part=filename]")!.textContent)).toEqual(offered.map((o) => o.filename));
    const samples = ["variant_Misd_other_court___Misdemeanor__Conviction.pdf", "variant_Misd_other_court__Addendum-Lower_court-Misdemeaor-Conviction.pdf"];
    for (let i = 0; i < offered.length; i++) {
      await m.click(i);
      expect(m.downloads[i]!.name).toBe(`${offered[i]!.filename}.pdf`);
      expect(m.downloads[i]!.blob.type).toBe("application/pdf");
      const got = await dump(await m.bytes(i));
      expect(got.length).toBeGreaterThan(0);
      expect(got).toEqual(await dump(sample(samples[i]!)));
    }
  });

  it("a preview screen (S58, non-conviction) downloads the flattened version", async () => {
    const edges = loadEdges("04-petition-app");
    const edge = edges.find((e) => e.to === "1571124" && e.path.some(([, a]) => a?.["___ivn_261"] === "Acquittal") && e.path.some(([, a]) => a?.["___ivn_485"] === "DISTRICT"))!;
    const state = replay(edge.path as Path);
    const offered = attachments(app, state);
    expect(offered[0]!.globalTemplateId).toBe("8");
    const m = await mountDocs(state);
    await m.click(0);
    expect(m.downloads[0]!.name).toBe(`${offered[0]!.filename}.pdf`);
    const bytes = await m.bytes(0);
    expect(await widgets(bytes)).toEqual([]);
    const resolved = resolveDocumentValues(app, state, offered[0]!);
    const entry = index[resolved.templateKey]!;
    const direct = await flattenPreview(new Uint8Array(readFileSync(join(root, "templates/petition", entry.file))), entry, resolved.values);
    expect(Buffer.from(bytes).equals(Buffer.from(direct))).toBe(true);
    expect(await pageGeometry(bytes)).toEqual(await pageGeometry(sample("block1571124__Non_Conviction_Petition.pdf")));
  });

  it("the agencies addendum is a further download at 250 characters, not at 249", async () => {
    for (const [n, count] of [[249, 2], [250, 3]] as const) {
      const state = replay(setAnswer(misdPath(), AGENCIES[0], { [AGENCIES[1]]: "A".repeat(n) }));
      const offered = attachments(app, state);
      expect(offered.map((o) => o.globalTemplateId)).toHaveLength(count);
      const m = await mountDocs(state);
      expect(m.rows()).toHaveLength(count);
      expect(m.rows().map((r) => r.querySelector("[data-part=filename]")!.textContent)).toEqual(offered.map((o) => o.filename));
      if (count === 3) {
        const i = offered.findIndex((o) => o.globalTemplateId === "17*writable");
        expect(i).toBeGreaterThan(-1);
        await m.click(i);
        const w = (await widgets(await m.bytes(0))).find((x) => x.name === "M_Agencies*t*182696")!;
        expect(w.v).toBe("A".repeat(250));
      }
      m.unmount();
      vi.restoreAllMocks();
    }
  });

  it("a second petition's download uses the second item's answers", async () => {
    const state = replay(pathOf(join(liveDir, "D2_misd_second_petition__2writable.path.json")));
    expect(state.items).toHaveLength(1);
    const m = await mountDocs(state);
    const i = attachments(app, state).findIndex((o) => o.globalTemplateId === "2*writable");
    await m.click(i);
    const ws = await widgets(await m.bytes(0));
    const v = (name: string) => ws.find((w) => w.name === name)?.v;
    expect(v("M_Case_Number")).toBe("[V87b]");
    expect(v("M_Agencies*t*182674")).toBe("[V168b]");
    expect(v("Full_Name")).toBe("[V4]");
    expect(ws.some((w) => /\[V(121|123|124|170)\]/.test(w.v ?? ""))).toBe(false);
  });

  it("template 404: DOC_ERROR is shown, the button is usable again and a retry succeeds", async () => {
    let fail = true;
    const m = await mountDocs(replay(misdPath()), { missing: (u) => fail && u.endsWith("misdemeanor.pdf") });
    await m.click(0);
    expect(m.downloads).toHaveLength(0);
    const status = m.rows()[0]!.querySelector(".doc-status")!;
    expect(status.textContent).toBe(DOC_ERROR);
    expect(status.getAttribute("role")).toBe("alert");
    expect(m.rows()[0]!.querySelector(".doc-button")!.getAttribute("aria-disabled")).toBeNull();
    fail = false;
    await m.click(0);
    expect(m.downloads).toHaveLength(1);
    expect(m.rows()[0]!.querySelector(".doc-status")!.textContent).toBe("");
  });

  it("shows DOC_PREPARING while the document is being built", async () => {
    const m = await mountDocs(replay(misdPath()));
    await act(async () => {
      m.rows()[0]!.querySelector<HTMLElement>(".doc-button")!.click();
      await new Promise((r) => setTimeout(r, 0));
    });
    const seen = m.rows()[0]!.querySelector(".doc-status")!.textContent;
    expect(m.rows()[0]!.querySelector(".doc-button")!.getAttribute("aria-disabled")).toBe("true");
    await vi.waitFor(() => expect(m.downloads).toHaveLength(1), { timeout: 20000, interval: 20 });
    expect(seen).toBe(DOC_PREPARING);
  });

  it("characters Noto Sans lacks: the document is built and the notice names them", async () => {
    const state = replay(setAnswer(misdPath(), "1571028", { ___ivn_4: "张伟" }));
    const m = await mountDocs(state);
    await m.click(0);
    expect(m.downloads).toHaveLength(1);
    const text = m.rows()[0]!.querySelector(".doc-status")!.textContent!;
    expect(text.startsWith(DOC_FORM_CHANGED)).toBe(true);
    expect(text).toContain("张");
    // the field value itself is exact
    expect((await widgets(await m.bytes(0))).find((w) => w.name === "Full_Name")!.v).toBe("张伟");
  });
});

describe("privacy of the document download", () => {
  const checkRequests = (reqs: Harness["requests"]) => {
    for (const r of reqs) {
      expect(r.url).toMatch(/^\/app-files\/(petition|fonts)\/[A-Za-z0-9_.-]+$/); // same origin, no query, no hash
      expect(r.init).toEqual({ credentials: "omit" });
    }
  };

  it("one final and one preview request only the index and the template files, same-origin, credentials omitted, no console output", async () => {
    const consoles = (["log", "info", "warn", "error", "debug"] as const).map((k) => vi.spyOn(console, k));
    const xhr = vi.fn();
    vi.stubGlobal("XMLHttpRequest", xhr);
    const final = await mountDocs(replay(misdPath()));
    await final.click(0);
    expect(final.requests.map((r) => r.url)).toEqual(["/app-files/petition/index.json", "/app-files/petition/misdemeanor.pdf"]);
    checkRequests(final.requests);
    final.unmount();
    vi.restoreAllMocks();

    const edge = loadEdges("04-petition-app").find((e) => e.to === "1571124" && e.path.some(([, a]) => a?.["___ivn_261"] === "Acquittal") && e.path.some(([, a]) => a?.["___ivn_485"] === "DISTRICT"))!;
    const prev = await mountDocs(replay(edge.path as Path));
    await prev.click(0);
    expect(prev.requests.map((r) => r.url)).toEqual(["/app-files/petition/index.json", "/app-files/petition/non-conviction.pdf"]);
    checkRequests(prev.requests);
    expect(xhr).not.toHaveBeenCalled();
    consoles.forEach((c) => expect(c).not.toHaveBeenCalled());
  });

  it("the font is requested only for a name outside WinAnsi, and only once", async () => {
    const ascii = await mountDocs(replay(misdPath()));
    await ascii.click(0);
    expect(ascii.requests.some((r) => r.url.includes("fonts"))).toBe(false);
    ascii.unmount();
    vi.restoreAllMocks();

    const m = await mountDocs(replay(setAnswer(misdPath(), "1571028", { ___ivn_4: "Łukasz" })));
    await m.click(0);
    expect(m.requests.map((r) => r.url)).toEqual(["/app-files/petition/index.json", "/app-files/petition/misdemeanor.pdf", "/app-files/fonts/NotoSans-Regular.ttf"]);
    checkRequests(m.requests);
    expect(m.rows()[0]!.querySelector(".doc-status")!.textContent).toBe(""); // Noto Sans has it: no notice
    await m.click(0);
    expect(m.requests).toHaveLength(3); // cached in memory for the session
    expect((await widgets(await m.bytes(1))).find((w) => w.name === "Full_Name")!.v).toBe("Łukasz");
  });

  it("Blob URLs are revoked after the download", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const m = await mountDocs(replay(misdPath()));
    await act(async () => {
      m.rows()[0]!.querySelector<HTMLElement>(".doc-button")!.click();
      await vi.waitFor(() => expect(m.downloads).toHaveLength(1), { timeout: 20000, interval: 50 });
    });
    expect(revoked).toEqual([]);
    vi.advanceTimersByTime(31_000);
    expect(revoked).toEqual(["blob:test-1"]);
  });
});
