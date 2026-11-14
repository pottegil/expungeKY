import { describe, it, expect } from "vitest";
import worker, { type Env } from "../src/worker/index.ts";
import { API_CSP, buildCsp, headersFor, robotsTxt, SECURITY_HEADERS } from "../src/shared/headers.ts";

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

describe("Content-Security-Policy", () => {
  const directive = (csp: string, name: string): string[] => csp.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0] === name)?.slice(1) ?? [];

  it("is on every Worker page response in every environment and is the site policy", async () => {
    for (const siteEnv of ["test", "production", "dev", undefined]) {
      for (const res of [await call("/", { SITE_ENV: siteEnv }), await call("/nope/", { SITE_ENV: siteEnv }, 404)]) {
        expect(res.headers.get("Content-Security-Policy")).toBe(buildCsp());
      }
    }
  });

  it("API responses get the minimal policy", async () => {
    const res = await call("/api/x", { SITE_ENV: "test" });
    expect(res.headers.get("Content-Security-Policy")).toBe(API_CSP);
    expect(API_CSP).toBe("default-src 'none'; frame-ancestors 'none'");
  });

  it("has no unsafe-inline or unsafe-eval and no wildcard anywhere", () => {
    const csp = buildCsp(["sha256-abc="], ["sha256-def="]);
    expect(csp).not.toMatch(/unsafe-|\*|data:|blob:/);
    expect(directive(csp, "script-src")).toEqual(["'self'", "https://challenges.cloudflare.com", "'sha256-abc='"]);
    expect(directive(csp, "style-src")).toEqual(["'self'", "'sha256-def='"]);
  });

  it("locks down everything the site does not use", () => {
    const csp = buildCsp([], []);
    expect(directive(csp, "default-src")).toEqual(["'none'"]);
    expect(directive(csp, "object-src")).toEqual(["'none'"]);
    expect(directive(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(csp, "base-uri")).toEqual(["'self'"]);
    expect(directive(csp, "form-action")).toEqual(["'self'"]);
    expect(directive(csp, "frame-src")).toEqual(["https://challenges.cloudflare.com"]);
    expect(directive(csp, "connect-src")).toEqual(["'self'"]);
    expect(directive(csp, "img-src")).toEqual(["'self'"]);
    expect(directive(csp, "font-src")).toEqual(["'self'"]);
  });

  it("the other new headers are present", () => {
    expect(SECURITY_HEADERS["Cross-Origin-Opener-Policy"]).toBe("same-origin-allow-popups"); // mail.ts reads and closes the popup
    expect(SECURITY_HEADERS["Cross-Origin-Resource-Policy"]).toBe("same-origin");
  });
});
