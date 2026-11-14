import { describe, it, expect } from "vitest";
import worker, { type Env } from "../src/worker/index.ts";
import { headersFor, robotsTxt, SECURITY_HEADERS } from "../src/shared/headers.ts";

const assets = (status = 200) => ({ fetch: async () => new Response("ok", { status }) });
const call = (path: string, env: Partial<Env>, status = 200) =>
  worker.fetch(new Request(`https://example.test${path}`), { ASSETS: assets(status), ...env } as Env);

describe("noindex outside production", () => {
  for (const siteEnv of ["test", "dev", undefined, "Production", ""]) {
    it(`SITE_ENV=${String(siteEnv)} sends X-Robots-Tag on pages, 404s and API responses`, async () => {
      for (const res of [await call("/", { SITE_ENV: siteEnv }), await call("/nope/", { SITE_ENV: siteEnv }, 404), await call("/api/x", { SITE_ENV: siteEnv })]) {
        expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
      }
      expect(robotsTxt(siteEnv)).toBe("User-agent: *\nDisallow: /\n");
      expect(headersFor(siteEnv)["X-Robots-Tag"]).toBe("noindex, nofollow");
    });
  }

  it("production is indexable", async () => {
    const res = await call("/", { SITE_ENV: "production" });
    expect(res.headers.get("X-Robots-Tag")).toBeNull();
    expect(robotsTxt("production")).toContain("Allow: /");
  });
});

describe("security headers", () => {
  it("are on every Worker response in every environment", async () => {
    for (const siteEnv of ["test", "production"]) {
      const res = await call("/", { SITE_ENV: siteEnv });
      for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(res.headers.get(name)).toBe(value);
    }
  });

  it("unknown /api/ routes return 404 without touching assets", async () => {
    const res = await call("/api/unknown", { SITE_ENV: "test" });
    expect(res.status).toBe(404);
  });
});

describe("no-transform (keeps Cloudflare from injecting its analytics script)", () => {
  it("is added to every Worker response, keeping existing directives", async () => {
    const res = await call("/", { SITE_ENV: "test" });
    expect(res.headers.get("Cache-Control")).toContain("no-transform");
    const { withNoTransform } = await import("../src/shared/headers.ts");
    expect(withNoTransform("no-store")).toBe("no-store, no-transform");
    expect(withNoTransform("public, no-transform")).toBe("public, no-transform");
    expect(withNoTransform(null)).toContain("no-transform");
  });
});
