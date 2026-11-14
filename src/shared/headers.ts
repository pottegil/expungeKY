// Response headers shared by the Worker (dynamic responses) and the generated
// `_headers` file (static assets). Keep both in step by editing only this file.

export type SiteEnv = "dev" | "test" | "production";

export const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
};

export const NOINDEX_HEADER = "X-Robots-Tag";
export const NOINDEX_VALUE = "noindex, nofollow";

/** Only production may be indexed. Anything else, including an unset value, is hidden. */
export function isIndexable(siteEnv: string | undefined): boolean {
  return siteEnv === "production";
}

export function headersFor(siteEnv: string | undefined): Record<string, string> {
  return isIndexable(siteEnv)
    ? { ...SECURITY_HEADERS }
    : { ...SECURITY_HEADERS, [NOINDEX_HEADER]: NOINDEX_VALUE };
}

/**
 * Default caching for static assets, plus `no-transform`.
 *
 * `no-transform` tells Cloudflare's edge not to rewrite our pages. Without it, a zone with Web Analytics set to
 * automatic injects a third-party analytics script (static.cloudflareinsights.com/beacon.min.js) into every HTML page,
 * which this site must not carry (no third-party tracking). scripts/check-deploy.ts verifies it is absent.
 */
export const STATIC_CACHE_CONTROL = "public, max-age=0, must-revalidate, no-transform";

/** Adds `no-transform` to a Cache-Control value, keeping whatever else it says. */
export function withNoTransform(cacheControl: string | null): string {
  if (!cacheControl) return STATIC_CACHE_CONTROL;
  return /(^|,)\s*no-transform\s*(,|$)/i.test(cacheControl) ? cacheControl : `${cacheControl}, no-transform`;
}

export function robotsTxt(siteEnv: string | undefined): string {
  return isIndexable(siteEnv)
    ? "User-agent: *\nAllow: /\n"
    : "User-agent: *\nDisallow: /\n";
}
