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
// Old WordPress addresses must redirect (build instructions rule 1.6), and old file addresses must still serve the file.
for (const [from, to] of [
  ["/start_here_4-29-26/", "/start-here/"], ["/contact-from-memo/", "/contact/"], ["/stage/contact", "/contact/"],
  ["/stage/contact/", "/contact/"], ["/ufaqs/how-much-does-an-expungement-cost/", "/faq/"],
] as const) {
  const res = await fetch(new URL(from, base), { redirect: "manual" });
  const loc = res.headers.get("location") ?? "";
  check(res.status === 301 && new URL(loc, base).pathname === to, `${from} redirects to ${to} (${res.status} ${loc})`);
  check((res.headers.get("x-robots-tag") ?? "").includes("noindex"), `${from} redirect has X-Robots-Tag: noindex`);
}
for (const path of ["/start-here/", "/faq/", "/about/", "/contact/", "/find-out-what-your-charge-is/"]) {
  const res = await fetch(new URL(path, base), { redirect: "manual" });
  check(res.status === 200, `${path} status ${res.status}`);
}
{
  const res = await fetch(new URL("/wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf", base));
  const bytes = new Uint8Array(await res.arrayBuffer());
  const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const want = (await import("./copy-files.ts")).mirroredFiles().find((f) => f.urlPath.endsWith("/2023/08/FELONY-CHECKLIST.pdf"))!;
  check(res.status === 200 && sha.startsWith(want.sha256Prefix), `mirrored PDF is served byte-identical (${res.status})`);
  check((res.headers.get("x-robots-tag") ?? "").includes("noindex"), "mirrored PDF has X-Robots-Tag: noindex");
}
// No third-party tracking: Cloudflare must not inject its analytics beacon into our pages, and every response must
// carry no-transform so that it cannot.
for (const path of ["/", "/faq/", "/contact/", "/eligibility/", "/petition/"]) {
  const res = await fetch(new URL(path, base), { headers: { "user-agent": "Mozilla/5.0 (deploy check)" } });
  const html = await res.text();
  check(!/cloudflareinsights|beacon\.min\.js/i.test(html), `${path} has no injected analytics script`);
  check(/no-transform/i.test(res.headers.get("cache-control") ?? ""), `${path} sends Cache-Control: no-transform`);
  const external = [...html.matchAll(/<(?:script|link|img|iframe)[^>]+(?:src|href)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  check(external.length === 0, `${path} loads nothing from other sites at page load (${external.slice(0, 2).join(", ")})`);
}
const http = await fetch(base.replace(/^https:/, "http:"), { redirect: "manual" });
check(http.status >= 300 && http.status < 400 && (http.headers.get("location") ?? "").startsWith("https://"), `http redirects to https (${http.status})`);

process.exit(failed ? 1 : 0);

export {};
