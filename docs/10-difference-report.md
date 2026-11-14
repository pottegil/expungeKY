# Final difference report: new site compared with the live site

Written 2026-11-13 at the end of milestone 6, for the owner. It lists **every known difference** between the rebuilt
site (test copy: https://expungeky.gill-potter.com) and the live WordPress site with its three Afterpattern apps, and
says what proves the rest is the same. Build instructions §6 item 5 asks for this report.

## 1. What is proven the same, and by what

| What | Proof (all run by `npm test`) | Result |
|---|---|---|
| Every piece of text on every app screen and website page | Text-fidelity tests: each captured string must appear exactly in the content files and in the built pages, after only the approved corrections | pass |
| Every recorded step through the eligibility app | 131 recorded steps replayed, plus 11 cases checked on the live app | pass |
| Every recorded step through the petition app | 666 recorded steps replayed, plus 8 cases checked on the live app. 95 recorded steps are known recording artifacts, kept as named exceptions (doc 07 §E) | pass |
| Eligibility printouts | 6 captured samples reproduced; text compared word for word | pass |
| Petition documents | 31 captured samples and 16 extra live captures reproduced: every form field's value, tick and printed text | pass |
| Every link | Each link on the built site is compared with the link inventories; old addresses redirect; the 30 mirrored documents are byte-identical and at their old addresses | pass |

Layout of the documents still needs a person's eye: `node scripts/make-review.ts`, then open `review/index.html` for the
side-by-side pack (build instructions §6 item 3).

## 2. Differences the owner approved

All are rows in [owner-approvals.md](owner-approvals.md).

| Rows | What changed |
|---|---|
| T001–T116 | 116 typo corrections: 53 in the eligibility app, 55 in the petition app, 1 on the charge lookup page, 5 on the website pages, 2 in the menu |
| W01, W02 | Two sentences on Start Here that described an older home page layout |
| N01–N18 | 18 new short messages the old platforms supplied themselves or never needed (skip link, menu button, page not found, JavaScript notice, document progress and error messages, contact form messages, feedback and resume-link errors) |
| L01–L18 | 18 broken or outdated links replaced. L12 → the DPA "Guide to Expungement in Kentucky" (May 2024). L16 → the official blank AOC-026 on kycourts.gov |

## 3. Differences that follow from owner decisions

Each is recorded in [doc 07](07-known-issues-and-owner-questions.md); the code after each line is the decision.

**Look and addresses**

- New visual design and a new logo (E7). The charge lookup page now looks like the rest of the site; on the old platform it used a different theme.
- The apps live on the site itself: `/eligibility/`, `/petition/`, `/find-out-what-your-charge-is/`, no longer on `john-potter.app.law`. Links between the site and the apps point to the new addresses.
- Start Here has a clean address, `/start-here/`; the old dated address redirects (B3). `/contact-from-memo/` redirects to the contact page (B1). The single FAQ comment page redirects to the FAQ and comments are not rebuilt (B2).
- The home page keeps the captured arrangement of panels. The June 2023 law-change banner is kept (B5).

**Contact, feedback, Continue later**

- The contact form's confirmation message is new (N13), because the old one could not be captured without emailing the owner (C1).
- Spam protection is a hidden trap field plus Cloudflare Turnstile, in place of the WordPress plugin's.
- "Continue later" links are encrypted in the visitor's browser; the server cannot read the answers. Links expire after 30 days (C3, E4).
- "Send link" opens a draft in the visitor's own mail program; the site does not send the email (E1). The platform's sentence "This email was generated automatically; replies to it are not monitored." and the "Email has successfully been sent to" message are therefore never shown. **Open: to be reconsidered, doc 07 §H.**
- A resume link holds the answers already submitted with Continue, not text typed on the current screen.
- Answers in progress are kept in memory only, with the browser's leave-page warning (E6). Closing the tab without a Continue later link loses them.

**Documents**

- PDFs are made in the visitor's browser. Answers are not sent to any server to make a document.
- Names with accented or non-English Latin letters (for example "Ł", "ễ") print correctly. Characters the form font cannot print are replaced and the user is told (N09, N10).
- The agencies addendum appears when the agencies text is 250 characters or longer, as the live app does; the on-screen notice still says "300 characters" as captured (E3; doc 07 §F item 6).
- The court forms are the revisions the live app uses today, including AOC-026 Rev. 10-18 although Rev. 10-22 exists (C5).

**Form behaviour**

- Field length limits no longer silently cut off pasted text; over-long text gets the captured validation message instead.

## 4. Oddities of the live site reproduced on purpose

Carried over unchanged because they are in the captured documents; each may be intended. Details in doc 07 §F.

1. Misdemeanor petition: one box prints the character count of the agencies text.
2. Misdemeanor "related court proceedings" addendum: street address printed twice, city/state/zip not at all.
3. Attorney label reads `?ATTORNEY?:` in fillable finals and `ATTORNEY:` in previews.
4. Check boxes on the order pages are never ticked.
5. Felony: "listed felonies, more than one, separate incidents" ticks the same boxes as "Class D, more than one".
6. The felony agencies addendum's file name contains `adendum` (sic).
7. Captured link texts such as "Here" and "click here" are unchanged (see §6).
8. Start Here calls the apps "Do You Qualify?", "Create A Petition" and "Just Forms", which are not the panel headings.

## 5. Not proven: could differ from the live site

These could not be settled from the capture. Each is implemented by the most likely reading and can only be checked on
the old apps while they still exist.

- **17 document-mapping cases** never produced by any capture, listed with the answers that would test each in
  `src/pdf/petition/UNSAMPLED.md`. Examples: the re-docket and fee-waiver forms with no lawyer; blank date of birth or SSN
  on forms other than the misdemeanor petition; an agencies text of exactly 250 characters; preview screens for
  misdemeanor and non-conviction cases with a long agencies list.
- **Routes never recorded.** Where the rebuilt logic produces a step that no recording covers, it follows the screen
  conditions captured from the platform. The cases most likely to matter were checked live (doc 08).
- **Email delivery in production.** Proven on the test site to the test address only.
- **Email links** depend on the visitor's computer (doc 07 §H).

## 6. Accessibility

Target: WCAG 2.2 level AA. Checked with `npm run a11y` (axe-core in a real browser over 9 pages at phone and desktop
widths and 84 app screens and states, plus keyboard, focus, contrast, reflow and text-size checks): **no serious or
critical findings**; 1,130 further checks, none failed. No text and no colour was changed to get there.

Differences from the live site made for accessibility (structure only; the words are identical):

- Headings are re-levelled so that each page has one main heading and no skipped levels; their size on screen is as before.
- A skip link, a labelled menu button, visible keyboard focus, and focus moved to each new app screen and to the first
  error.
- Error messages are tied to their fields and announced to screen readers.
- Buttons stay focusable while a request is running.
- The visitor's own email field on the feedback screens offers the browser's autofill.

Known gaps, each needing the owner's decision because the fix adds or changes words (doc 07 §I):

1. App screens after the first have no heading (65 minor findings). The fix is a heading only screen readers hear.
2. The contact page has no heading in the captured content.
3. 107 of 164 links read "here", "click here" or similar (58 places), which is unhelpful out of context.
4. Date of birth does not offer browser autofill, on purpose, for privacy.
5. At 320 px wide with text enlarged to 200%, some pages need sideways scrolling. This is beyond what level AA requires.

## 7. Privacy and security

- No third-party scripts, fonts, analytics or trackers. The only outside service a page contacts is Cloudflare Turnstile,
  and only on the contact page, the feedback screens and the Continue later box.
- Cloudflare had been adding its analytics script to the test site automatically; a response header now prevents it and
  the deploy check fails if it reappears (doc 07 §G item 1).
- Answers are never logged. The server stores only encrypted Continue later data, which it cannot read, for 30 days.
- Contact and feedback messages are emailed and not stored.
- The test site cannot email the real ExpungeKY inbox.
- A content security policy on every response lets pages load scripts, styles, images and fonts only from the site itself
  (plus Turnstile), with no inline or evaluated script allowed. `npm run csp` checks it in a real browser.
- HTTPS only, and the site cannot be framed by another site.

## 8. What is left before going live

1. The owner's decisions and steps in [09-cutover-checklist.md](09-cutover-checklist.md).
2. The open item on email links (doc 07 §H).
3. Optional: settle the rows in `UNSAMPLED.md` against the old apps before they are switched off.
