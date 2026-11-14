// Writes the environment-specific `_headers` and `robots.txt` into dist/ after `astro build`.
// SITE_ENV=production is the only value that allows indexing.
import { writeFileSync } from "node:fs";
import { headersFor, robotsTxt, STATIC_CACHE_CONTROL } from "../src/shared/headers.ts";

const siteEnv = process.env.SITE_ENV ?? "dev";
const dist = new URL("../dist/", import.meta.url);

const lines = ["/*", ...Object.entries({ ...headersFor(siteEnv), "Cache-Control": STATIC_CACHE_CONTROL }).map(([k, v]) => `  ${k}: ${v}`), ""];
writeFileSync(new URL("_headers", dist), lines.join("\n"));
writeFileSync(new URL("robots.txt", dist), robotsTxt(siteEnv));
console.log(`postbuild: wrote _headers and robots.txt for SITE_ENV=${siteEnv}`);
