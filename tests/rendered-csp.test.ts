// Checks the BUILT site (dist/) against the Content-Security-Policy: every inline <script>/<style> must be allowed by a hash in
// the policy, there must be no style="" or on*= attributes, and dist/_headers must carry the same policy as the Worker.
import { readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildCsp, headersFor } from "../src/shared/headers.ts";
import worker, { type Env } from "../src/worker/index.ts";
import { cspHash, htmlFilesUnder, inlineCodeOf } from "../scripts/lib/inline-code.ts";

const DIST = process.env["DIST_DIR"] ? resolve(process.env["DIST_DIR"]) : resolve(import.meta.dirname, "..", "dist");
const csp = buildCsp();
const allowed = (name: string): string[] => (csp.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0] === name) ?? []).slice(1);

describe("inline code in the built HTML is covered by the policy", () => {
  const files = htmlFilesUnder(DIST);
  it("finds the pages", () => expect(files.length).toBeGreaterThan(5));
  for (const file of files) {
    it(`${relative(DIST, file)}: inline scripts and styles are hashed in the CSP, no style="" or on*= attributes`, () => {
      const code = inlineCodeOf(readFileSync(file, "utf8"));
      for (const s of code.scripts) expect(allowed("script-src"), `inline script: ${s.slice(0, 80)}`).toContain(`'${cspHash(s)}'`);
      for (const s of code.styles) expect(allowed("style-src"), `inline style: ${s.slice(0, 80)}`).toContain(`'${cspHash(s)}'`);
      expect(code.attributes).toEqual([]);
    });
  }
  it("the policy lists no hash that no page uses (stale hashes are removed by the build)", () => {
    const used = new Set(files.flatMap((f) => { const c = inlineCodeOf(readFileSync(f, "utf8")); return [...c.scripts, ...c.styles].map((s) => `'${cspHash(s)}'`); }));
    for (const h of [...allowed("script-src"), ...allowed("style-src")].filter((x) => x.startsWith("'sha256-"))) expect(used.has(h), h).toBe(true);
  });
});

describe("dist/_headers and the Worker send the same headers", () => {
  const headerFile = readFileSync(join(DIST, "_headers"), "utf8");
  const fromFile = Object.fromEntries(headerFile.split("\n").filter((l) => /^\s+\S+: /.test(l)).map((l) => { const i = l.indexOf(": "); return [l.slice(0, i).trim(), l.slice(i + 2)]; }));
  it("carries the identical policy", () => expect(fromFile["Content-Security-Policy"]).toBe(csp));
  it("carries every Worker security header with the same value", async () => {
    const res = await worker.fetch(new Request("https://example.test/"), { ASSETS: { fetch: async () => new Response("ok") }, SITE_ENV: "test" } as Env);
    for (const [name, value] of Object.entries(headersFor("test"))) {
      expect(fromFile[name], name).toBe(value);
      expect(res.headers.get(name), name).toBe(value);
    }
  });
});
