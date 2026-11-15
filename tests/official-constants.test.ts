// Wording the official-form mappings take from the captured old samples (scripts/extract-official-constants.ts).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { IFP_SAMPLE, buildOfficialConstants } from "../scripts/extract-official-constants.ts";
import { extractIfpPlaintiff } from "../scripts/lib/official-constants.ts";
import { OFFICIAL_MAPPINGS } from "../src/pdf/petition/mappings/index.ts";
import officialConstants from "../src/pdf/petition/official-constants.json" with { type: "json" };

const root = join(import.meta.dirname, "..");

describe("official constants", () => {
  it("the committed file is what the extraction produces from the captured fee-waiver sample", () => {
    expect(officialConstants).toEqual(buildOfficialConstants());
    expect(officialConstants["in-forma-pauperis"]["F.Plaintiff"].text).toBe("COMMONWEALTH OF KENTUCKY");
  });

  it("finds the caption line in the sample text, and refuses a sample where it is absent or ambiguous", () => {
    const text = readFileSync(join(root, IFP_SAMPLE), "utf8");
    expect(extractIfpPlaintiff(text)).toBe("COMMONWEALTH OF KENTUCKY");
    expect(() => extractIfpPlaintiff("nothing here")).toThrow(/exactly one/);
    expect(() => extractIfpPlaintiff("  A B       PLAINTIFF/PETITIONER\n  C D     PLAINTIFF/PETITIONER\n")).toThrow(/exactly one/);
  });

  it("F.Plaintiff of the fee waiver is mapped to the extracted wording (IFP-2)", () => {
    const rules = OFFICIAL_MAPPINGS["in-forma-pauperis"]!.filter((r) => r.field === "F.Plaintiff");
    expect(rules).toHaveLength(1);
    const r = rules[0]!;
    expect(r.kind).toBe("constant");
    if (r.kind === "constant") expect(r.text).toBe(officialConstants["in-forma-pauperis"]["F.Plaintiff"].text);
    expect(r.ownerQuestion).toBe("IFP-2");
  });
});
