// Smoke test for a deployed non-production site: `node scripts/check-deploy.ts https://expungeky.gill-potter.com`
// Checks that every kind of response is kept out of search engines.
const base = process.argv[2];
if (!base) throw new Error("usage: node scripts/check-deploy.ts <base-url>");

let failed = 0;
const check = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) failed++; };

for (const [path, status] of [["/", 200], ["/robots.txt", 200], ["/no-such-page/", 404], ["/api/none", 404]] as const) {
  const res = await fetch(new URL(path, base), { redirect: "manual" });
  check(res.status === status, `${path} status ${res.status} (want ${status})`);
  check((res.headers.get("x-robots-tag") ?? "").includes("noindex"), `${path} has X-Robots-Tag: noindex`);
  check(res.headers.get("x-content-type-options") === "nosniff", `${path} has security headers`);
  if (path === "/robots.txt") check((await res.text()).includes("Disallow: /"), "robots.txt disallows everything");
}
const http = await fetch(base.replace(/^https:/, "http:"), { redirect: "manual" });
check(http.status >= 300 && http.status < 400 && (http.headers.get("location") ?? "").startsWith("https://"), `http redirects to https (${http.status})`);

process.exit(failed ? 1 : 0);

export {};
