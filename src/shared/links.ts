// Turns a link exactly as captured from the old site into the link the new site serves.
// Only the changes allowed by build instructions rule 1.5 happen here:
//   1. approved replacements from docs/owner-approvals.md (newest document versions, fixed broken links);
//   2. old Afterpattern app links -> the in-site app routes;
//   3. old page addresses on expungeky.com -> the new page routes;
//   4. files under expungeky.com/wp-content/uploads -> the same path on this site (identical bytes).
// Every other link is returned unchanged.
import linkMap from "../../content/link-map.json" with { type: "json" };

export const ROUTES = {
  home: "/",
  startHere: "/start-here/",
  faq: "/faq/",
  about: "/about/",
  contact: "/contact/",
  eligibility: "/eligibility/",
  petition: "/petition/",
  chargeLookup: "/find-out-what-your-charge-is/",
} as const;

/** Old page paths on expungeky.com (trailing slash removed, lower case) -> new route. */
const OLD_PAGES: Record<string, string> = {
  "": ROUTES.home,
  "/start_here_4-29-26": ROUTES.startHere,
  "/faq": ROUTES.faq,
  "/about": ROUTES.about,
  "/contact": ROUTES.contact,
  "/contact-from-memo": ROUTES.contact,
  "/stage/contact": ROUTES.contact,
  "/ufaqs/how-much-does-an-expungement-cost": ROUTES.faq,
};

const OLD_APPS: Record<string, string> = {
  "/kentucky-expungement-eligibility-app": ROUTES.eligibility,
  "/kentucky-create-a-petition-1-1": ROUTES.petition,
  "/find-out-what-your-charge-is": ROUTES.chargeLookup,
};

const SITE_HOSTS = new Set(["expungeky.com", "www.expungeky.com"]);
const APP_HOST = "john-potter.app.law";
const FILE_PATH = /^\/(stage\/)?wp-content\/uploads\//;

export function resolveLink(href: string, replacements: Record<string, string> = linkMap.replacements): string {
  const original = replacements[href] ?? href;
  if (!/^https?:\/\//i.test(original)) return original; // mailto:, #anchors, relative links stay as captured
  let url: URL;
  try {
    url = new URL(original);
  } catch {
    return original;
  }
  const host = url.hostname.toLowerCase();
  const path = url.pathname.replace(/\/+$/, "");

  if (host === APP_HOST && path in OLD_APPS) return OLD_APPS[path] + url.hash; // access_key query is dropped
  if (SITE_HOSTS.has(host)) {
    if (FILE_PATH.test(url.pathname)) return url.pathname + url.hash;
    const page = OLD_PAGES[path.toLowerCase()];
    if (page !== undefined && url.search === "") return page + url.hash;
  }
  return original;
}

/** True when the resolved link stays on this site. */
export function isInternal(resolved: string): boolean {
  return resolved.startsWith("/");
}
