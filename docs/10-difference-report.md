# Final difference report: new site compared with the live site

Written 2026-11-13 at the end of milestone 6 and **revised 2026-12-30**, for the owner. It lists **every known
difference** between the rebuilt site (test copy: https://expungeky.gill-potter.com) and the live WordPress site with its
three Afterpattern apps, and says what proves the rest is the same. Build instructions §6 item 5 asks for this report.

The largest change since the first version: the petitions, orders and fee waiver are no longer copies of the old site's
documents. They are filled on the official kycourts.gov forms (owner decision C6 of 2026-11-15), and every question that
raised was settled on 2026-12-30 ([12-decisions-2026-12-30.md](../decisions/12-decisions-2026-12-30.md)).

## 1. What is proven the same, and by what

| What | Proof (all run by `npm test`) | Result |
|---|---|---|
| Every piece of text on every app screen and website page | Text-fidelity tests: each captured string must appear exactly in the content files and in the built pages, after only the approved corrections | pass |
| Every recorded step through the eligibility app | 131 recorded steps replayed, plus 11 cases checked on the live app | pass |
| Every recorded step through the petition app | 666 recorded steps replayed, plus 8 cases checked on the live app. 95 recorded steps are known recording artifacts, kept as named exceptions (doc 07 §E) | pass |
| Eligibility printouts | 6 captured samples reproduced; text compared word for word | pass |
| Every recorded step through the petition app, with the one added screen | The same 666 steps; the 15 that ended at the finished felony petition now pass through the installment screen S79 first, and the test fixes that number | pass |
| Court forms (petitions, orders, fee waiver): the blank forms | The templates are built by script from the official blanks downloaded from kycourts.gov; a test compares their printed text and fields with the downloads | pass |
| Court forms: each answer in the right blank | Placement tests (section 8): each answer is located on the page next to the form's own printed label, for every form and every tick box | pass (section 8) |
| Addenda and re-docket form | Captured samples reproduced, apart from the changes in section 3 | pass |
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
| N19–N24 (2026-12-30) | Labels on the three home-page buttons ("Do You Qualify?", "Create A Petition", "Just Forms"), a "Contact" heading, a hint under "Send link", and a notice for screen readers on menu links that open a new window |
| N25–N35 (2026-12-30) | The words of the new installment-plan screen in the petition app |
| R01 (2026-12-30) | FAQ "Q0" removed |
| L01–L18 | 18 broken or outdated links replaced. L12 → the DPA "Guide to Expungement in Kentucky" (May 2024). L16 → the official blank AOC-026 on kycourts.gov |

## 3. Differences that follow from owner decisions

Each is recorded in [doc 07](../decisions/07-known-issues-and-owner-questions.md); the code after each line is the decision.

**Look and addresses**

- New visual design and a new logo (E7). The charge lookup page now looks like the rest of the site; on the old platform it used a different theme.
- The apps live on the site itself: `/eligibility/`, `/petition/`, `/find-out-what-your-charge-is/`, no longer on `john-potter.app.law`. Links between the site and the apps point to the new addresses.
- Start Here has a clean address, `/start-here/`; the old dated address redirects (B3). `/contact-from-memo/` redirects to the contact page (B1). The single FAQ comment page redirects to the FAQ and comments are not rebuilt (B2).
- The home page keeps the captured arrangement of panels. The June 2023 law-change banner is kept (B5).

**The owner's change requests of 2026-11-15**

- The two home-page panel titles and the main heading are plain text, no longer dead links.
- Every link in the five pull-down menus, and the FAQ menu link, opens in a new window.
- FAQ "Q0" is gone; no question is open when the page loads.

**Contact, feedback, Continue later**

- The contact form's confirmation message is new (N13), because the old one could not be captured without emailing the owner (C1).
- Spam protection is a hidden trap field plus Cloudflare Turnstile, in place of the WordPress plugin's.
- "Continue later" links are encrypted in the visitor's browser; the server cannot read the answers. Links expire after 30 days (C3, E4).
- "Send link" opens a draft in the visitor's own mail program; the site does not send the email (E1). The platform's sentence "This email was generated automatically; replies to it are not monitored." and the "Email has successfully been sent to" message are therefore never shown. A line under the button tells people to copy the link if nothing opens (decided 2026-12-30, doc 07 §H).
- A resume link holds the answers already submitted with Continue, not text typed on the current screen.
- Answers in progress are kept in memory only, with the browser's leave-page warning (E6). Closing the tab without a Continue later link loses them.

**Documents**

- PDFs are made in the visitor's browser. Answers are not sent to any server to make a document.
- Names with accented or non-English Latin letters (for example "Ł", "ễ") print correctly. Characters the form font cannot print are replaced and the user is told (N09, N10).
- The agencies addendum appears when the agencies text is 250 characters or longer, as the live app does; the on-screen notice still says "300 characters" as captured (E3; doc 07 §F item 6).
- **The petitions, orders and fee waiver are filled on the official kycourts.gov forms** through the forms' own blanks and tick boxes (C6). The old site's versions had misplaced values and wrong tick boxes. Revisions: AOC-496.3 and 496.4 Rev. 6-23, AOC-496.2 and 496 Rev. 7-16, AOC-497.2 and 497 Rev. 7-20, AOC-026 Rev. 10-22 (the old site used 10-18); all confirmed current on kycourts.gov on 2026-12-30.
- **A new screen in the felony part of the petition app** asks whether to request an installment plan for the $250 expungement fee, and fills that request on page 3 of the application (owner's answer F-1).
- Charges are listed down the left column first, then the right, on every form.
- The city, state and ZIP are split into the misdemeanor forms' three boxes and the re-docket form's City and Zip lines when they can be recognised.
- The fee waiver carries the case number, court, county and division when the session has exactly one petition.
- Answers that have no blank on an official form (extra identifying information, the lawyer's details, the other court's case number) are not printed on it. The other court's case is on the related-proceedings addendum.
- The judges' findings boxes on the misdemeanor and non-conviction orders are left blank; the felony order's ground box is pre-ticked to match the application.
- The sample petition early in the app is the official misdemeanor form with the personal information, without a watermark (owner's answer X-6).
- The re-docket form prints `ATTORNEY:` and `SEE BELOW` without the question marks the old platform added (owner's answer X-1).
- A few long answers are locked in the finished PDF (they cannot be edited there) so that iPhones, iPads and Macs show them in full; see doc 12 section 1 item 6.
- Long answers on the addenda and the re-docket form now shrink to fit their lines instead of running over them, and a ten-digit phone number is printed inside the brackets the addenda already print.
- Before a form is filled, the browser checks that the blank form it loaded is exactly the one this version of the site expects, and a failed load is tried once more before the visitor sees an error.

**Form behaviour**

- Field length limits no longer silently cut off pasted text; over-long text gets the captured validation message instead.

## 4. Oddities of the live site reproduced on purpose

Carried over unchanged because they are in the captured content; each may be intended.

1. The author-made addenda keep their printed spelling mistakes ("APPLIATION", "BOTTON", "EXUNGEMENT", "AGENICES"), and
   the felony agencies addendum's file name contains `adendum`. Text printed inside generated documents is never
   corrected. A clean retyping is recommended in doc 12 section 1.
2. The felony agencies addendum's header still reads "AOC-496.3 Rev. 6-19".
3. Captured link texts such as "Here" and "click here" are unchanged (see §6).
4. The agencies notice on screen says "300 characters" while the switch to the addendum happens at 250.

No longer on this list: the five oddities of the old court forms (a character count printed in a box, an address printed
twice, `?ATTORNEY?:`, order boxes never ticked, a doubtful felony tick). The official forms replaced those documents; the
felony tick was checked against KRS 431.073(1) and is right. Start Here's names for the three tools now match the home
page, whose buttons carry those names.

## 5. Not proven: could differ from the live site

These could not be settled from the capture. Each is implemented by the most likely reading and can only be checked on
the old apps while they still exist.

- **Cases of the addenda and the re-docket form never produced by any capture**, listed with the answers that would
  test each in `src/pdf/petition/UNSAMPLED.md`. The petitions, orders and fee waiver no longer depend on captures: they
  follow the official forms and the decisions of doc 12.
- **How a clerk wants the fee waiver captioned** when it is filed with an expungement petition (doc 12 section 1).
- **Routes never recorded.** Where the rebuilt logic produces a step that no recording covers, it follows the screen
  conditions captured from the platform. The cases most likely to matter were checked live (doc 08).
- **Email delivery in production.** Proven on the test site to the test address only.
- **Email links** depend on the visitor's computer (doc 07 §H); "copy the link" does not.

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

Closed on 2026-12-30 (doc 07 §I): every app screen now has a main heading (read aloud only where the screen had none),
and the contact page has a visible heading. Menu links that open a new window say so to screen readers.

Known gaps:

1. 107 of 164 links read "here", "click here" or similar (58 places), which is unhelpful out of context. Left as captured.
2. Date of birth does not offer browser autofill, on purpose, for privacy.
3. At 320 px wide with text enlarged to 200%, some pages need sideways scrolling. This is beyond what level AA requires.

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

## 8. How the documents were checked

See [12-decisions-2026-12-30.md](../decisions/12-decisions-2026-12-30.md) section 7: placement tests that find every answer beside
the form's own printed label (562 tests, 77 documents), six deliberate mistakes all caught, a real browser filling in
both apps and downloading every document (60 PDFs locally, 52 on the test site, no failures), and the same documents
drawn by Apple's PDF engine and Firefox.

## 9. What is left before going live

1. The owner reads doc 12 section 1 (six items) and says if any decision should change.
2. The owner's decisions and steps in [09-cutover-checklist.md](09-cutover-checklist.md).
3. Before April 30, 2027: add KRS 286.13-150 to the eligibility app's list of listed felonies (doc 12 section 1 item 3).
4. Optional: settle the rows in `UNSAMPLED.md` against the old apps before they are switched off.
