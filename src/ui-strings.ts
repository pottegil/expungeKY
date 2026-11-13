// The ONLY site-chrome strings authored by the front end. Everything else a visitor reads comes
// from content/*.json. These go to the owner for approval (docs/owner-approvals.md).

/** Skip link, first focusable element on every page (src/layouts/Base.astro); target is #main. */
export const SKIP_LINK = "Skip to main content";

/** Label of the button that opens and closes the menu on narrow screens; created by the menu script (src/components/SiteNav.astro). */
export const MENU_TOGGLE = "Menu";

/** aria-label of the <nav id="site-nav"> landmark (src/components/SiteNav.astro). */
export const NAV_LABEL = "Main menu";

/** Placeholder line shown on /eligibility/ and /petition/ until the apps arrive (src/pages/eligibility.astro, petition.astro). */
export const APP_PLACEHOLDER = "This part of the site arrives in a later milestone.";

/** Heading and document title of the 404 page (src/pages/404.astro); carried over from the M0 placeholder. */
export const NOT_FOUND = "Page not found";
