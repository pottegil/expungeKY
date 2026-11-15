// The official-form fill with realistic (fictitious) answer sets: tests/fixtures/petition-official/realistic-*.json are recorded paths of
// each flow with real-looking values (see render-petition-review.ts --realistic for the pictures). Checks that the parts of the
// address and phone land in their own fields, the county resolves, nothing overflows, and every drawn word is inside a widget.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadPetitionApp, loadRealisticSamples, offeredTemplateKeys, replayPath } from "../scripts/lib/petition-samples.ts";
import { fillOfficialDocument, flattenOfficialPreview } from "../src/pdf/petition/fill-official.ts";
import type { OfficialValues } from "../src/pdf/petition/fill-official.ts";
import type { OfficialTemplateIndex } from "../src/pdf/petition/official-templates.ts";
import { resolveOfficialValues } from "../src/pdf/petition/resolve-official.ts";
import { officialValues } from "./helpers/official-pdf.ts";
import { requirePdftotext } from "./helpers/pdf.ts";

requirePdftotext("tests/official-realistic.test.ts");
const root = join(import.meta.dirname, "..");
const dir = join(root, "templates/petition/official");
const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")) as OfficialTemplateIndex;
const blank = (key: string) => new Uint8Array(readFileSync(join(dir, index[key]!.file)));
const app = loadPetitionApp();
const tmp = mkdtempSync(join(tmpdir(), "official-realistic-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const TEMPLATE: Record<string, string> = {
  "realistic-felony": "felony",
  "realistic-misdemeanor": "misdemeanor",
  "realistic-misdemeanor-county-lowercase": "misdemeanor",
  "realistic-misdemeanor-county-misspelled": "misdemeanor",
  "realistic-non-conviction": "non-conviction",
  "realistic-ifp": "in-forma-pauperis",
};
const samples = loadRealisticSamples();
/** Field names carrying the address line and the phone, per template. */
const ADDRESS: Record<string, { city: string[]; area?: string; rest: string; csz?: string[] }> = {
  felony: { city: [], csz: ["P.7", "O.7"], area: "P.8", rest: "P.9" },
  "non-conviction": { city: [], csz: ["P.address2", "O.address2"], area: "P.area", rest: "P.phone number" },
  "in-forma-pauperis": { city: [], csz: ["F.Text Field 8"], area: "F.Text Field 10", rest: "F.Text Field 11" },
  misdemeanor: { city: ["P.Def.Address.City", "O.Def.Address.City"], rest: "P.Def.PhoneNo" },
};

function words(bytes: Uint8Array, page: number, height: number): { key: string; x1: number; y1: number; x2: number; y2: number }[] {
  const file = join(tmp, `w-${Math.random().toString(36).slice(2)}.pdf`);
  writeFileSync(file, bytes);
  const out = execFileSync("pdftotext", ["-bbox", "-f", String(page + 1), "-l", String(page + 1), file, "-"], { encoding: "utf8", maxBuffer: 1 << 26 });
  return [...out.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)<\/word>/g)].map((m) => ({
    key: `${m[5]}|${Number(m[1]).toFixed(1)}|${Number(m[2]).toFixed(1)}`,
    x1: Number(m[1]),
    y1: height - Number(m[4]),
    x2: Number(m[3]),
    y2: height - Number(m[2]),
  }));
}

describe.each(samples.map((s) => [s.name, s] as const))("realistic %s", (name, s) => {
  const key = TEMPLATE[name]!;
  const entry = index[key]!;
  const state = replayPath(app, s.path);
  const resolved = resolveOfficialValues(app, state, key, entry);
  const text = (v: OfficialValues[string] | undefined) => (v && "text" in v ? v.text : undefined);

  it("is a path of that flow, and its answers resolve without notes beyond the listed ones", () => {
    expect(offeredTemplateKeys(app, state)).toContain(key);
    const unexpected = resolved.notes.filter((n) => !(name.endsWith("misspelled") && n.issue === "choice-unmatched"));
    expect(unexpected).toEqual([]);
  });

  it("city/state/zip and phone parts land in their own fields", () => {
    const a = ADDRESS[key]!;
    const v = resolved.values;
    if (key === "misdemeanor") {
      for (const p of ["P", "O"]) {
        expect(text(v[`${p}.Def.Address.City`])).toBe("Louisville");
        expect(v[`${p}.Def.Address.State`]).toEqual({ kind: "choice", export: "KY", display: "KENTUCKY" });
        expect(text(v[`${p}.Def.Address.Zip`])).toBe("40202");
        expect(text(v[`${p}.Def.PhoneNo`])).toBe("(502) 555-0142"); // M-4: as typed
      }
    } else {
      for (const f of a.csz!) expect(text(v[f]), f).toBe("Louisville, KY 40202");
      expect(text(v[a.area!])).toBe("502"); // the form prints the parentheses
      expect(text(v[a.rest])).toBe("555-0142");
    }
  });

  it("county: matched to the dropdown (case, 'Co.' ignored); a misspelling is kept as free text", () => {
    const field = Object.keys(resolved.values).find((f) => /County/i.test(f) && f.startsWith("P."));
    if (!field) return; // fee waiver: no county
    const v = resolved.values[field]!;
    if (name.endsWith("misspelled")) expect(v).toEqual({ kind: "freeChoice", text: "Jeffersn" });
    else expect(v).toEqual({ kind: "choice", export: key === "felony" ? "Jefferson" : "056", display: "Jefferson" });
  });

  it("fills and flattens with no overflow; every drawn word lies inside a widget of its page", async () => {
    const final = await fillOfficialDocument(blank(key), entry, resolved.values);
    expect(final.report.overflow).toEqual([]);
    expect(final.report.fallbacks).toEqual([]);
    for (const s of final.report.shrunk) expect(s.fontSize, s.field).toBeGreaterThanOrEqual(7);
    const prev = await flattenOfficialPreview(blank(key), entry, resolved.values);
    expect(prev.report).toEqual(final.report);
    for (const bytes of [final.bytes, prev.bytes]) {
      for (let p = 0; p < entry.pages; p++) {
        const h = entry.pageSizes[p]!.height;
        // printed words of the blank (a word of the filled page matching one by text within 3 pt is not drawn text; the seal's letters
        // are grouped differently by poppler once text is added)
        const before = words(blank(key), p, h);
        const rects = entry.widgets.filter((w) => w.page === p).map((w) => w.rect);
        for (const w of words(bytes, p, h)) {
          const text = w.key.split("|")[0]!;
          const at = before.findIndex((o) => o.key.split("|")[0] === text && Math.abs(o.x1 - w.x1) < 3 && Math.abs(o.y1 - w.y1) < 3);
          if (at >= 0) {
            before.splice(at, 1);
            continue;
          }
          // the court seal on the first page of each form is text; poppler regroups its letters once other text is added
          if (text.length === 1 && w.x1 > 270 && w.x2 < 350 && h - w.y2 > 30 && h - w.y1 < 150) continue;
          const tol = 1;
          expect(rects.some((r) => w.x1 >= r[0] - tol && w.x2 <= r[2] + tol && w.y1 >= r[1] - tol && w.y2 <= r[3] + tol), `${key} page ${p + 1}: drawn word ${w.key} outside every widget`).toBe(true);
        }
      }
    }
  });

  it("the stored values are the resolved ones", async () => {
    const got = await officialValues((await fillOfficialDocument(blank(key), entry, resolved.values)).bytes);
    for (const [f, v] of Object.entries(resolved.values)) if (v.kind === "text") expect(got.get(f), f).toBe(v.text);
  });
});

describe("realistic felony: section 7 answers at the interview's maximum length", () => {
  const MAX: [string, number, string[]][] = [
    ["___ivn_68", 160, ["P.31", "P.32", "P.33"]],
    ["___ivn_69", 250, ["P.34", "P.35", "P.36"]],
    ["___ivn_70", 300, ["P.37", "P.38", "P.39"]],
    ["___ivn_71", 300, ["P.40", "P.41", "P.42"]],
    ["___ivn_72", 300, ["P.43", "P.44", "P.45"]],
    ["___ivn_73", 300, ["P.46", "P.47", "P.48"]],
    ["___ivn_74", 300, ["P.49", "P.50"]],
  ];
  it("the fixture holds exactly the maximum, and all of each answer is printed over its lines", async () => {
    const s = samples.find((x) => x.name === "realistic-felony")!;
    const answers = Object.assign({}, ...s.path.map(([, a]) => a ?? {})) as Record<string, string>;
    const state = replayPath(app, s.path);
    const { values } = resolveOfficialValues(app, state, "felony", index.felony!);
    for (const [v, len, fields] of MAX) {
      expect([...answers[v]!].length, v).toBe(len);
      const printed = fields.map((f) => text(values[f])).join(" ");
      expect(printed.split(/\s+/), v).toEqual(answers[v]!.split(/\s+/));
    }
  });
  function text(v: OfficialValues[string] | undefined) {
    return v && "text" in v ? v.text : "";
  }
});

describe("answers with parentheses and backslashes", () => {
  it("an unbalanced parenthesis or a backslash in an answer is stored exactly and the file stays readable", async () => {
    const odd = "Theft (KRS 514.030 \\ and (";
    const entry = index.misdemeanor!;
    const { bytes } = await fillOfficialDocument(blank("misdemeanor"), entry, { "P.Charge1": { kind: "text", text: odd } });
    expect((await officialValues(bytes)).get("P.Charge1")).toBe(odd);
    const file = join(tmp, "odd.pdf");
    writeFileSync(file, bytes);
    const err = execFileSync("sh", ["-c", `pdftotext ${file} /dev/null 2>&1 | wc -l`], { encoding: "utf8" });
    expect(Number(err.trim())).toBe(0);
  });
});
