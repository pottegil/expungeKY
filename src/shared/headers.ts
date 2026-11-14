// Response headers shared by the Worker (dynamic responses) and the generated
// `_headers` file (static assets). Keep both in step by editing only this file.

import { INLINE_SCRIPT_HASHES, INLINE_STYLE_HASHES } from "./csp-hashes.ts";

export type SiteEnv = "dev" | "test" | "production";

const TURNSTILE = "https://challenges.cloudflare.com";

/**
 * The one site-wide Content-Security-Policy. No 'unsafe-inline', no 'unsafe-eval'.
 *  - script-src: our own bundles, Cloudflare Turnstile (script), and the SHA-256 hashes of the few inline scripts Astro itself
 *    emits for island hydration. The hashes are computed from the built HTML by scripts/postbuild.ts (src/shared/csp-hashes.ts).
 *  - style-src: our own CSS plus the hash of Astro's one inline <style> (astro-island display rule). No style="" attributes exist.
 *  - frame-src: the Turnstile challenge iframe. connect-src: our own /api/* and the mirrored form templates.
 *  - img/font: self-hosted only. Downloads of generated PDFs go through an <a download> to a blob: URL, which is a navigation,
 *    not a fetch, so it needs no directive.
 */
export function buildCsp(scriptHashes: readonly string[] = INLINE_SCRIPT_HASHES, styleHashes: readonly string[] = INLINE_STYLE_HASHES): string {
  const h = (list: readonly string[]): string[] => list.map((x) => `'${x}'`);
  return [
    "default-src 'none'",
    ["script-src 'self'", TURNSTILE, ...h(scriptHashes)].join(" "),
    ["style-src 'self'", ...h(styleHashes)].join(" "),
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    `frame-src ${TURNSTILE}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** Policy for JSON responses from /api/*: nothing may load or frame them. */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'";

export const CSP_HEADER = "Content-Security-Policy";

export const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  // Isolates our browsing context group from cross-origin pages that open us (and from pages we open: see COOP note below).
  // `same-origin-allow-popups` keeps window.open() of a mailto: link working (src/lib/client/mail.ts): the popup is not severed,
  // so the app can still read and close the blank tab. Stricter `same-origin` would cut that reference.
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  // Only this origin may embed our resources (PDFs, fonts, scripts) in other pages. Nothing here is meant to be hot-linked.
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Permitted-Cross-Domain-Policies": "none",
};

export const NOINDEX_HEADER = "X-Robots-Tag";
export const NOINDEX_VALUE = "noindex, nofollow";

/** Only production may be indexed. Anything else, including an unset value, is hidden. */
export function isIndexable(siteEnv: string | undefined): boolean {
  return siteEnv === "production";
}

/** `csp` defaults to the site policy; the Worker passes API_CSP for /api/ responses. */
export function headersFor(siteEnv: string | undefined, csp: string = buildCsp()): Record<string, string> {
  const all = { ...SECURITY_HEADERS, [CSP_HEADER]: csp };
  return isIndexable(siteEnv) ? all : { ...all, [NOINDEX_HEADER]: NOINDEX_VALUE };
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
