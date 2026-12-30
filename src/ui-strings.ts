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

// ---- Contact form, feedback, Continue later and resume links (drafts for the owner's sign-off) ----

/** Inline error under a required contact-form field that was left empty (src/lib/client/contact-form.ts). */
export const CONTACT_REQUIRED = "This field is required.";

/** Inline error under a contact-form field the server did not accept (src/lib/client/contact-form.ts). */
export const CONTACT_INVALID = "Please check this field.";

/** Confirmation that replaces the contact form after a message was sent; in a role="status" region (src/lib/client/contact-form.ts). */
export const CONTACT_SENT = "Thank you. Your message was sent. We can only reply if you gave an email address.";

/** Error (role="alert") above the contact form's button when sending failed; what was typed is kept (src/lib/client/contact-form.ts). */
export const CONTACT_ERROR = "Your message could not be sent. Please try again.";

/** Error (role="alert") on the feedback screen when the feedback could not be sent (src/apps/Interview.tsx). */
export const FEEDBACK_ERROR = "Your feedback could not be sent. You can try again, or continue without sending it.";

/** Button beside Continue on the feedback screen after a failed send; sends the feedback again (src/apps/Interview.tsx). */
export const FEEDBACK_RETRY = "Try again";

/** Error (role="alert") in the Continue later dialog when the link could not be made (src/apps/ContinueLater.tsx). */
export const LINK_ERROR = "The link could not be made. Please try again.";

/** Notice (role="alert") above the first screen when a saved-session link cannot be opened (src/apps/ResumableInterview.tsx). */
export const RESUME_INVALID = "This link is no longer valid or has expired. You can start again below.";

// ---------- Owner approvals N19-N24 (2026-12-30) ----------

/** N19: visible label of the home page's first large button (src/components/Sections.astro) and the screen-reader heading of eligibility app screens that have none (src/apps/Interview.tsx). */
export const HOME_BUTTON_ELIGIBILITY = "Do You Qualify?";

/** N20: the same for the second large button and the petition app. */
export const HOME_BUTTON_PETITION = "Create A Petition";

/** N21: visible label of the large button that downloads the forms zip (src/components/Sections.astro). */
export const HOME_BUTTON_FORMS = "Just Forms";

/** N22: main heading of the contact page (src/pages/contact/index.astro). */
export const CONTACT_HEADING = "Contact";

/** N23: hint under the "Send link" button in the Continue later dialog (src/apps/ContinueLater.tsx). */
export const RESUME_SEND_HINT = "Send link opens your own email program. If nothing opens, copy the link instead.";

/** N24: read by screen readers after each menu link that opens in a new window; never visible (src/components/MenuList.astro). */
export const OPENS_NEW_WINDOW = "(opens in a new window)";
