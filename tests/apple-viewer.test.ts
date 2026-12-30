// The official forms in Apple's own engine (Preview, iOS): every answer is there, complete and in its field. macOS only,
// and only where the Swift compiler is installed (tests/helpers/pdfkit-draw.swift); skipped elsewhere. The same rules are
// checked everywhere, without the engine, by tests/placement (tests/helpers/redraw-viewers.ts).
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { answerLayer, buildDocument, extractWords, storedTexts } from "./helpers/placement.ts";
import { app, run, scenario } from "./helpers/placement-scenarios.ts";

const available = process.platform === "darwin" && spawnSync("swiftc", ["--version"]).status === 0;
const squeeze = (s: string) => s.replace(/\s/g, "");

describe.skipIf(!available)("official forms drawn by Apple's PDF engine", () => {
  let dir = "";
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "pdfkit-"));
    execFileSync("swiftc", [resolve(import.meta.dirname, "helpers/pdfkit-draw.swift"), "-o", join(dir, "draw")], { stdio: "pipe" });
  }, 240_000);
  afterAll(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it.each([
    ["felony-longest", "18*writable"],
    ["misdemeanor-longest", "2*writable"],
    ["non-conviction-longest", "8*writable"],
    ["fee-waiver-longest", "9*writable"],
    ["misdemeanor-county-unmatched", "2*writable"],
  ])(
    "%s: every answer's words are all there, inside their field",
    async (name, id) => {
      const session = run(scenario(name).path);
      const offered = session.offered.find((o) => o.globalTemplateId === id)!;
      const built = await buildDocument(app, session.state, offered, true);
      // Only the fields, without the form's own printing, so that a word read back is an answer's.
      writeFileSync(join(dir, `${name}.in.pdf`), await answerLayer(built));
      execFileSync(join(dir, "draw"), [join(dir, `${name}.in.pdf`), join(dir, `${name}.pdf`)], { stdio: "pipe" });
      const drawn = extractWords(new Uint8Array(readFileSync(join(dir, `${name}.pdf`))));
      const fields = (await storedTexts(built.bytes)).filter((f) => f.value.trim() !== "");
      expect(fields.length).toBeGreaterThan(10);
      const problems = fields.flatMap((f) => {
        const inside = drawn[f.page]!
          .filter((w) => (w.x0 + w.x1) / 2 > f.x0 - 1 && (w.x0 + w.x1) / 2 < f.x1 + 1 && (w.y0 + w.y1) / 2 > f.y0 - 1 && (w.y0 + w.y1) / 2 < f.y1 + 1)
          .sort((a, b) => (Math.abs(a.y0 - b.y0) < 3 ? a.x0 - b.x0 : a.y0 - b.y0));
        const got = squeeze(inside.map((w) => w.text).join(""));
        return got === squeeze(f.value) ? [] : [`p${f.page + 1} at ${f.x0.toFixed(0)},${f.y0.toFixed(0)}: ${got.length} of ${squeeze(f.value).length} letters`];
      });
      expect(problems).toEqual([]);
    },
    60_000,
  );
});
