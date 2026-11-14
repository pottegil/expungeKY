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

// ---- Interview apps (src/apps/*, page src/pages/eligibility/index.astro) ----
// All other words on an app screen are legal content or platform strings from content/apps/<app>.json (app.strings).

/** <noscript> message on /eligibility/ (src/pages/eligibility/index.astro): the tool cannot run without JavaScript. */
export const APP_NEEDS_JS = "This tool needs JavaScript. Please turn it on in your browser and reload this page.";

/** Status text while a document is being built (src/apps/Documents.tsx, aria-live region, shown beside the download button). */
export const DOC_PREPARING = "Preparing your document...";

/** Error shown when the template cannot be loaded or the document cannot be built (src/apps/Documents.tsx). */
export const DOC_ERROR = "Your document could not be prepared. Please try again.";

/** Error shown when the label typed for the printout is too long to fit on the page (src/apps/Documents.tsx). */
export const DOC_LABEL_TOO_LONG = "The label you typed is too long to fit on the printout. Please go back and make it shorter.";

/** Notice shown after a document is built when the label has characters that cannot be printed; the characters follow it (src/apps/Documents.tsx). */
export const DOC_LABEL_CHANGED = "These characters in your label cannot be printed, so the printout shows a plain letter or ? instead:";

/** Notice shown after a court form is built when some typed characters cannot be printed (petition app); the characters follow it (src/apps/Documents.tsx). */
export const DOC_FORM_CHANGED = "These characters cannot be printed on the form, so it shows a plain letter or ? instead:";
