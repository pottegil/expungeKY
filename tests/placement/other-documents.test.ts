// The fee waiver (AOC-026), the re-docket form and the sample petition, and the captions of the court's own blanks.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ticks } from "../helpers/placement-oracle.ts";
import { extractWords, measureInk, rasterize, trimUnderscores } from "../helpers/placement.ts";
import { SCENARIOS, run, scenario } from "../helpers/placement-scenarios.ts";
import { describeScenario, expectNone, opened } from "../helpers/placement-suite.ts";
import { oracleFor } from "./oracle/index.ts";

const covering = new Set(["sample-lawyer", "redocket-lawyer", "fee-waiver-felony", "fee-waiver-longest"]);
for (const s of SCENARIOS.filter((s) => /^(sample|redocket|fee-waiver)-/.test(s.name)))
  describeScenario(s, { oracle: (key, session) => oracleFor(key, session.state), covering: (x) => covering.has(x.name) });

describe("boxes the user or the judge ticks by hand", () => {
  for (const name of ["fee-waiver-felony", "fee-waiver-two-petitions", "sample-lawyer"])
    it(`${name}: none is ticked`, async () => {
      const s = scenario(name);
      const session = run(s.path);
      expect((await ticks(await opened(s, session, session.offered[0]!))).byInk).toEqual([]);
    });
});

describe("sample petition", () => {
  it("is the four-page petition and order without a watermark", async () => {
    const s = scenario("sample-no-lawyer");
    const session = run(s.path);
    const doc = await opened(s, session, session.offered[0]!);
    expect(doc.pages).toHaveLength(4);
    const large = doc.pages.flatMap((p) => p.words.filter((w) => w.y1 - w.y0 > 25).map((w) => w.text));
    expect(large).toEqual([]);
  });
});

describe("the forms still print everything the court's own blanks print", () => {
  const root = resolve(import.meta.dirname, "../..");
  const court = join(root, "docs/assets/official-forms/kycourts-2026-11-15");
  // Which court form each part of our templates is, by its number printed on it.
  const PARTS: [string, string[]][] = [
    ["felony", ["496.3", "496.4"]],
    ["misdemeanor", ["496.2", "496"]],
    ["non-conviction", ["497.2", "497"]],
    ["in-forma-pauperis", ["026"]],
  ];
  const visible = (bytes: Uint8Array) => {
    const rasters = rasterize(bytes);
    return extractWords(bytes).map((ws, i) => measureInk(trimUnderscores(ws), rasters[i]!));
  };
  for (const [key, forms] of PARTS)
    it(`${key}: AOC-${forms.join(", AOC-")}`, () => {
      const ours = visible(new Uint8Array(readFileSync(join(root, "templates/petition/official", `${key}.pdf`))));
      const missing: string[] = [];
      let page = 0;
      for (const form of forms)
        for (const words of visible(new Uint8Array(readFileSync(join(court, `${form}.pdf`))))) {
          // poppler lists the names of a county drop-down on top of one another in its box; they are not printed.
          const stacked = words.filter((w) => words.filter((o) => o.x0 === w.x0 && o.y0 === w.y0).length > 4);
          for (const w of words) {
            if (stacked.some((o) => Math.abs(o.y0 - w.y0) < 1 && w.x0 >= o.x0 && w.x0 < o.x0 + 80)) continue;
            if (/^(Print|Reset|Clear|Form|\$?0|\W*)$/.test(w.text)) continue; // screen buttons and computed totals
            const there = ours[page]!.some((o) => o.text === w.text && Math.abs(o.x0 - w.x0) < 3 && Math.abs(o.y0 - w.y0) < 3);
            if (!there) missing.push(`AOC-${form} page ${page + 1} of the template: "${w.text}" at ${w.x0.toFixed(0)},${w.y0.toFixed(0)}`);
          }
          page++;
        }
      expectNone(missing);
    });
});
