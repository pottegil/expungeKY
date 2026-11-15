# Known issues on the live site, and questions for the owner

Found while documenting (2026-11-09). **Nothing below has been changed in the documentation.** The verbatim captures still show
the site exactly as it is. The rebuild should reproduce the current behavior unless the owner decides otherwise.

## Owner decisions

Decisions are recorded inline as **Decision (date):** lines under each item, and summarized here. Anything without a decision
is still open: use the stated default and keep building. When the owner answers a question during the build, record it here and
inline straight away. Proposed wording, typo fixes and replacement links that need sign-off go in
[owner-approvals.md](owner-approvals.md) (created by the builder) and take effect only once marked approved.

| Item | Decision (2026-11-13) |
|---|---|
| A. Broken links | Builder proposes a current replacement for each in `owner-approvals.md`; applied once approved. |
| A. Duplicate document versions | Link the **newest version everywhere** (mapping below). |
| B1 `/contact-from-memo/` | Redirect to the contact page. |
| B2 `/ufaqs/how-much-does-an-expungement-cost/` | Redirect to the FAQ. No comments rebuilt. |
| B3 Start Here URL | Clean URL of the builder's choosing, with the old dated URL redirecting to it. |
| B4 Start Here panel wording | Builder proposes updated wording to match the new layout; owner approves before it goes live. |
| B5 June 2023 law-change banner | Keep. |
| C1 Contact form | Send to ExpungeKY@gmail.com. Builder drafts the confirmation message for approval. |
| C2 App feedback | Send to ExpungeKY@gmail.com. |
| C3 Continue later | Keep resume links, encrypted in the browser so the server cannot read the answers, and expiring. FAQ Q22 stays as it is. |
| C4 PDF templates | No templates in the Afterpattern account. The official blank forms were found instead: see [assets/official-forms/](assets/official-forms/README.md). |
| C5 AOC form currency | Launch with the forms as they are today; the owner reviews AOC revisions later as a separate change. (Checked 2026-11-13: all match the current kycourts.gov revisions except AOC-026, where 10-22 has replaced 10-18 with cosmetic changes.) |
| C6 PDF output on the official forms | **Decision (2026-11-15):** the generated PDFs were wrong on the old site and the rebuild (checkboxes, misplaced values). The petition, order and fee-waiver documents are now filled on the official kycourts.gov blanks through their own fields (downloaded 2026-11-15, `assets/official-forms/kycourts-2026-11-15/`), replacing the templates and mapping copied from the old platform. This overrides "reproduce the captured output" for PDF output only; screens and flow are unchanged. Mapping tables: `04-petition-app/official-mapping/`. Open questions and the defaults in use: [11-official-forms-questions.md](11-official-forms-questions.md). AOC-026 moves to Rev. 10-22 (supersedes C5 for that form, pending IFP-7). |
| E1 Continue later: emailing the link | "Send link" opens a draft in the user's own mail app; the server never sends or sees the link. Copy link stays. UI strings unchanged. |
| E2 Loop behaviour (Add / Edit / Delete) | Not recorded in the capture. The builder may check the live apps (limits in §E). |
| E3 Overflow notes (agencies text) | Show only at 250+ characters, after one live check. The 48 recorded edges are known exceptions in the flow test. |
| E4 Resume link expiry | 30 days. |
| E5 PDF cases never sampled | The builder captures the missing cases from the live app (limits in §E). |
| E6 In-progress answers | Kept in memory only, with a leave-page warning. Nothing in browser storage. |
| E7 Logo | A totally new logo, designed to fit the new visual design. The old logo is not reused. |
| Approvals (2026-11-13) | All rows then in `owner-approvals.md` approved: typo fixes T001–T116, new labels N01–N09, Start Here wording W01–W02, links L01–L18. L12 → DPA "Guide to Expungement in Kentucky" (May 2024); L16 → the official blank AOC-026 on kycourts.gov. |
| M5 setup (2026-11-13) | N10 approved. The test site's contact and feedback email goes to a test address supplied by the project owner (stored as the Worker secret `CONTACT_TO`, not in the repository). Turnstile keys for the test hostname supplied; the secret key is stored as the Worker secret `TURNSTILE_SECRET`. |
| M5 review (2026-11-13) | Contact form and the copied Continue later link confirmed working on the test site by the project owner. N11–N18 approved. Email links ("Send link" and the petition app's feedback links) showed the leave-page warning and a blank window; fixed, see §G. |
| **Open:** email links (2026-11-13) | "Send link" in Continue later and the petition app's feedback links both rely on `mailto:` links, which do nothing useful on a computer with no mail program set up. The project owner decided to go on to M6 as built and to **reconsider both for a different solution later**. See §H. Until then decision E1 stands. |
| **Open:** accessibility wording (2026-11-13) | The accessibility pass (WCAG 2.2 AA) found no serious problems, but four improvements need new or changed words, so they wait for the owner. See §I. |
| M6 review (2026-11-13) | M6 approved by the project owner as the end of the build. Production is not deployed; cutover follows [09-cutover-checklist.md](09-cutover-checklist.md) on the owner's go-ahead. |

## A. Broken links on the live site (verify, then decide: keep, fix, or remove)

The owner says links are correct, but these returned errors on 2026-11-09:

| Page | Anchor | URL | Result | Likely fix (owner to confirm) |
|---|---|---|---|---|
| Start Here | "Click here for cases that ended without a conviction" | https://expungeky.com/wp-content/uploads/2020/08/NON-CONVICTIONS-CHECKLIST.pdf | 404 | The current file is `/2021/11/NON-CONVICTIONS-CHECKLIST.pdf` (the menu uses it) |
| FAQ Q2 | "Click here for non-convictions" | https://expungeky.com/stage/wp-content/uploads/2020/08/NON-CONVICTIONS-CHECKLIST.pdf | 404 | same as above |
| FAQ (In Forma Pauperis answer) | "Here" | https://expungeky.com/stage/wp-content/uploads/2020/08/AOC-026-Rev-10-18-In_Forma_Pauperis.pdf | 404 | `/2021/11/In-Forma-Pauperis_N_RE.pdf` or the AOC original |
| FAQ | "here." (legal aid programs) | https://www.kybar.org/page/LegalaidProg | 404 | find current KBA page |
| FAQ | "here" | https://lablaw.org/diy | 404 | find current Legal Aid Society page |
| FAQ | "Here" (DPA guidebook 2020) | https://dpa.ky.gov/wp-content/uploads/2022/03/Expungement-Guidebook-10.07.2020.pdf | 404 | newer DPA guide (menu links the May 2024 guide) |
| FAQ | "*Here*" (DPA Lawyer's Guide) | https://dpa.ky.gov/wp-content/uploads/2022/02/Lawyers-Guide-to-Expungement-2020-update.pdf | 404 | newer DPA guide |
| FAQ | "Here" (AOC expungement FAQs) | https://kycourts.gov/Expungement/Pages/faqs.aspx | 404 / 403 | current AOC expungement page |

Broken links **inside the apps** (full list: [assets/app-embedded-links.md](assets/app-embedded-links.md)):

| App screen | Anchor | URL | Result |
|---|---|---|---|
| Eligibility S11 (dismissed with prejudice after July 14, 2020 note) | "Auto Expungements" | https://kycourts.gov/expungement/Pages/default.aspx | 404 |
| Petition S08 ("GETTING STARTED") | "." | https://expungeky.com/wp-content/uploads/2020/06/APP-MISDEMEANOR-CHECK-LIST.pdf | 404 |
| Eligibility S25 | "." | `ExpungeKY.com` (relative URL) | resolves to the Afterpattern domain |

**Decision (2026-11-13):** for every broken link above (site and apps, including the S25 relative link), the builder finds the current
equivalent and lists old URL → proposed URL in `owner-approvals.md`. Links change only once approved; until then they stay as
they are. Where the fix is a newer copy of a document already mirrored here, use the version mapping below.

The petition app also contains about 16 "report a glitch" `mailto:expungeky@gmail.com?subject=…` links (one per screen, each with
its own subject line). They work, and they confirm the owner's address for app feedback.

The petition app links to older copies of the coordinated form sets (`/2020/08/Felony-1-Set.pdf`, `/2020/08/Misdemeanor-1-Set.pdf`,
`/2020/08/Non-Conviction-1-Set.pdf`, `/2020/11/AOC-026-…`, `/2020/11/AOC-497.3-…`), while the WordPress menu links newer ones
(`/2021/11/…`, `/2023/07/…`). Both sets are mirrored. **Which versions should the apps link to?**

Other link oddities (these work, but aren't clean):
- Several links still use the old `/stage/` path (header **CONTACT** button `http://expungeky.com/stage/contact`, About page
  contact link, FAQ misdemeanor checklist, FAQ void-and-seal motion `.doc`). They work through redirects or a leftover copy of
  the file. The rebuild should keep them working with redirects.
- Two different files called `MISDEMEANOR-CHECKLIST.pdf` exist: `/2020/08/` (linked from Start Here and the menu) and
  `/stage/2020/08/` (linked from FAQ Q2). They differ (148,490 vs 92,505 bytes). There are also two `FELONY-CHECKLIST.pdf`
  versions: `/2021/01/` (Start Here) and `/2023/08/` (menu, FAQ). **Which version should each link use?**

**Decision (2026-11-13):** every link to one of these documents points to the **newest version**. Old file URLs keep serving their
original bytes (rule 6 of the build instructions), because printed copies link to them. "Newest" was judged from the upload
folder and the PDF modification date (shown in brackets):

| Linked today (where) | Link instead to |
|---|---|
| `2020/08/Felony-1-Set.pdf` (petition app S06) | `2023/07/1-Felony-1-Set_6-23.pdf` |
| `2020/08/Misdemeanor-1-Set.pdf` (petition app S06) | `2021/11/Misdemeanor_1_Set_N_RE.pdf` |
| `2020/08/Non-Conviction-1-Set.pdf` (petition app S06, S07) | `2021/11/Non-Conviction-1-Set__N_RE.pdf` |
| `2020/11/AOC-026-Rev-10-18-In-Forma-PauperisRE.pdf` (petition app S18) | `2021/11/In-Forma-Pauperis_N_RE.pdf` |
| `2020/11/AOC-497.3-Rev-7-20-Order-Auto-ExpungeRE.pdf` (petition app S07) | `2021/11/AOC-497.3-Rev-7-20-Order-Auto-Expunge_N_RE.pdf` |
| `stage/2020/08/MISDEMEANOR-CHECKLIST.pdf` (FAQ Q2) [2020-08] | `2020/08/MISDEMEANOR-CHECKLIST.pdf` [2024-09] |
| `2021/01/FELONY-CHECKLIST.pdf` (Start Here) [2021-11] | `2023/08/FELONY-CHECKLIST.pdf` [2026-01] |
| `2020/08/NON-CONVICTIONS-CHECKLIST.pdf`, `stage/…` (Start Here, FAQ Q2; 404) | `2021/11/NON-CONVICTIONS-CHECKLIST.pdf` |

All paths are under `https://expungeky.com/wp-content/uploads/`. The builder should confirm the full set of affected links with a
search of the link inventories and list the resulting link changes in `owner-approvals.md` for a final glance.
- Eligibility app screen S25 ends with `[ExpungeKY.com](https://expungeky.com/)[.](ExpungeKY.com)`: the final period is a
  link to a relative URL that resolves to the Afterpattern domain. Harmless, but broken.
- `kycourts.gov` blocks plain command-line clients (403) but serves browsers normally; those links are fine.

## B. Pages and content to decide on

1. **`/contact-from-memo/`**: a duplicate of the contact page that nothing links to. Keep, redirect to `/contact/`, or drop?
   **Decision (2026-11-13):** redirect to the contact page.
2. **`/ufaqs/how-much-does-an-expungement-cost/`**: a stray single-FAQ post (2022) that duplicates FAQ Q4 and has only spam
   comments awaiting moderation. Recommend redirecting it to the FAQ. Comments should not be rebuilt.
   **Decision (2026-11-13):** redirect to the FAQ; no comments.
3. **Start Here slug** `start_here_4-29-26` contains a date. Is a cleaner URL wanted (with a redirect from the old one)?
   **Decision (2026-11-13):** yes: a clean URL, with the old one redirecting to it.
4. **Start Here text** refers to home-page panels by position and older names ("lower left", "Do You Qualify?", "lower right …
   'Just Forms'", "middle of the lower half … 'Create A Petition'"). If the new layout moves the panels, the text would no longer
   match. The text must not be edited without the owner's approval, so either keep the panel arrangement or get approval for
   wording changes.
   **Decision (2026-11-13):** the layout may change. The builder proposes updated wording in `owner-approvals.md`, and it goes live only once
   approved.
5. The home-page banner about the June 2023 law change: still wanted?
   **Decision (2026-11-13):** keep it.

## C. Behavior / delivery questions

1. **Contact form destination and success message**: where do WPForms submissions go today (probably ExpungeKY@gmail.com)?
   What confirmation text should users see after submitting?
   **Decision (2026-11-13):** send to ExpungeKY@gmail.com. The builder drafts the confirmation message in `owner-approvals.md` for approval.
2. **App feedback**: both apps collect feedback text and an optional email. The eligibility app says *"You must continue by
   hittng the "continue" button to send your email."* Where should feedback go in the new site (same inbox as the contact form?).
   **Decision (2026-11-13):** ExpungeKY@gmail.com, the same inbox as the contact form.
3. **"Continue later" / resume links**: Afterpattern stores sessions (including SSN/DOB if entered). Keep an equivalent
   resume feature (it requires storing sensitive data server-side, encrypted and expiring), or replace it with a local
   save in the browser? FAQ Q22 describes the current feature, so changing it means the FAQ text needs owner-approved changes.
   **Decision (2026-11-13):** keep resume links. Encrypt the answers in the browser, with the key carried only in the link (for example in the
   URL fragment), so the server stores only data it cannot read. Links expire. FAQ Q22 and the platform's warning text stay as they are.
4. **PDF templates**: the original fillable template files live inside the Afterpattern account and can't be downloaded from
   outside. The documentation includes real generated outputs for every template reached. If the owner can export the template
   PDFs (or the Afterpattern project) from the Afterpattern editor, add them to `docs/assets/afterpattern-templates/`. That
   is the most reliable basis for pixel-accurate court forms.
   **Decision (2026-11-13):** the owner found no templates to export in Afterpattern. The official blank forms were traced
   instead and are documented in [assets/official-forms/](assets/official-forms/README.md). Every AOC form is mirrored at the
   revision the app uses. The Jefferson re-docket form is a local form not published online; the mirrored copy is the only source.
   The two addenda were made by the author and exist only as generated samples.
5. **AOC form currency**: the generated petitions are based on AOC forms as of their last update in Afterpattern (template names
   carry dates such as "6-23"). The rebuild reproduces them as they are; whether any AOC form revision since then needs adopting
   is a legal decision for the owner.
   **Decision (2026-11-13):** launch with the forms as they are today. The owner reviews AOC revisions after launch, as a separate change.
   Checked 2026-11-13: AOC-496.2/496, 496.3/496.4 and 497.2/497 are still current on kycourts.gov. AOC-026 is now Rev. 10-22
   (the app uses 10-18); the changes are cosmetic, listed in [assets/official-forms/](assets/official-forms/README.md).

## D. Side effects of the documentation capture (for transparency)

- Capturing the apps meant starting test sessions on the live Afterpattern apps (a few hundred sessions, with placeholder
  answers like `[V22]` and no real personal data). They may show up in the Afterpattern dashboard and usage counts.
- During the first test runs, the eligibility app's feedback screen was submitted a few times with the text "TEST" (and the
  petition app's feedback screen possibly once or twice), before feedback was excluded. If Afterpattern emails feedback to the
  owner, those messages came from this capture and can be ignored.
- Running three capture jobs at once briefly caused HTTP 500 errors from Afterpattern; after that, captures ran at most two
  at a time with back-off.

## E. Questions raised by the build plan (2026-11-13)

Found while planning the rebuild. Answers were given by the project owner in the build session.

1. **Emailing the resume link.** The platform's dialog emails the link from the server. With the key carried only in the link
   (C3), a server that emails the link would see the key; sending to arbitrary addresses also needs a paid Workers plan.
   **Decision (2026-11-13):** "Send link" opens a draft in the user's own mail app, alongside "copy the link now". The server
   never sends or sees the link. The dialog's UI strings stay as captured.
2. **Second loop iteration.** No recorded path repeats a screen, so the Add re-entry screen, the Edit and Delete behaviour and
   the item labels on the review screen are unknown for both apps.
   **Decision (2026-11-13):** the builder may check the live Afterpattern apps: at most two sessions at a time with back-off,
   placeholder answers only, and never the feedback screens.
3. **Overflow notes.** 48 petition edges record the notes `___ivn_5570…` (S32), `___ivn_bb57…` (S46) and `___ivn_319a…` (S64) as
   visible, although their condition (agencies text of 250 or more characters) is false for the placeholder answers.
   **Decision (2026-11-13):** implement the real condition (visible at 250+ characters), after one live check confirms it. The
   flow test lists these 48 edges as known exceptions.
4. **Resume link expiry.**
   **Decision (2026-11-13):** 30 days.
5. **PDF behaviour never sampled.** Every sample has attorney = Yes; several conditional fixed-text fields and the duplicate
   checkboxes on later pages have no documented rule.
   **Decision (2026-11-13):** reproduce the samples, and capture the missing cases from the live app under the limits in item 2.
6. **In-progress answers in the browser.**
   **Decision (2026-11-13):** keep them in memory only, with a warning before leaving the page. Nothing is written to browser
   storage, so a refresh loses unsaved work; "Continue later" is the way to keep it.
7. **Logo.** The site's 103×95 logo file was not mirrored (only a 119×110 version).
   **Decision (2026-11-13):** create a totally new logo that fits the new design. The old logo is not reused.

### Results of the live checks (2026-11-13)

Run under the limits of E2: 5 sessions, about 125 requests, placeholder answers, no feedback screen reached. Evidence and
raw responses: [08-live-checks/](08-live-checks/README.md).

- **E2 loops.** *Add* re-enters at **S02** in the eligibility app and at **S04** in the petition app (S02 and S03, personal
  information and the lawyer question, are outside the loop and are not asked again). *Edit* lands on the same screen with
  that item's answers filled in, and returns to the review screen at the end. *Delete* is immediate, with no confirmation, and
  the remaining items renumber; deleting the last item leaves an empty list that still offers Add and Continue. Review rows
  are labelled with their number only (`1`, `2`, …). Back from the first screen of an added item returns to the review screen
  without adding an item. The "Going back will undo the entire loop" warning is shown by the page, not the server.
  Still not checked: whether Edit pre-fills in the petition app (proven in the eligibility app only), and a second petition
  with a different case type.
- **E3 overflow notes.** Confirmed on S46: the notice is hidden for 0 and 6 characters and shown for 364. The page decides
  from the 250-character condition, so the 48 recorded edges are a capture artifact. S32 and S64 were not checked separately.
  **For the owner:** the notice text says "300 characters" while the app triggers at 250. The rebuild keeps both as they are.
- **Exit button.** The apps hide the navigation bar, so no Exit button is shown. The rebuild shows none.
- **B4 Start Here panel wording (2026-11-13).** The rebuilt home page keeps the current arrangement (two app panels side by
  side, forms panel across the bottom, under a sunrise picture), so the Start Here introduction stays accurate. Two later
  sentences describe an older arrangement and are already wrong on the live site; fixes are proposed as W01 and W02 in
  `owner-approvals.md`.
- **Unanswered optional questions (eligibility app, checked 2026-11-13).** Most eligibility questions are not marked
  required. On the live app, pressing Continue without answering one always goes straight to the "check another charge"
  screen (S16), with no message; observed on all 11 screens tried
  ([08-live-checks/unanswered-routes.md](08-live-checks/unanswered-routes.md)). The rebuild does the same. **For the owner:**
  a user who skips a question is silently sent to the end of that charge with no verdict. Marking those questions required
  would be a change to the flow, so it needs the owner's decision; nothing is changed now.
- **Printout with no label.** The file name starts with a space (` - Answers_Felony_Pardon`) and the label line on the
  PDF is blank. The rebuild does the same.
- **Petition app live checks (2026-11-13).** Evidence: [08-live-checks/petition-checks.md](08-live-checks/petition-checks.md).
  - *Skipped optional questions:* on S07, S41 (each of its three questions), S63 and S70 the petition ends for that case
    with no message (the user lands on the review screen with no petition); S56 continues to S46; S68 continues to S74. The
    rebuild does the same. **For the owner:** as in the eligibility app, a skipped question quietly ends the case.
  - *S70 "not eligible, wait" note:* shown only when the user answers No to "has the enhancement period passed?". The
    capture recorded it as visible in 47 other transitions; the real app does not show it there, and neither does the rebuild.
  - *Edit* fills in the stored answers, and answers on screens that are no longer on the user's path are cleared.
  - *Text that is too long:* the original has no typing limit; on Continue it shows "Value must be at most N characters
    long." The rebuild does the same, so pasted text is never cut off silently.
- **Documents the samples never covered (captured live 2026-11-13).** Evidence, PDFs and field-by-field comparisons:
  [08-live-checks/pdf/](08-live-checks/pdf/README.md).
  - *A document missing from the original documentation:* when the "agencies" text is 250 characters or longer, the final
    screen attaches a second PDF, **"Addendum listing agencies to be notified"** (one template each for felony,
    misdemeanor and non-conviction; the felony preview screen attaches a non-fillable version too). On the petition itself
    the agencies box is then left empty and the form shows "SEE ADDENDUM" / "INTENTIONALLY LEFT BLANK". The rebuild
    reproduces this from the captured files. The misdemeanor and non-conviction *preview* versions were not captured.
  - *No lawyer:* only the attorney label and the attorney name/address box change (both empty).
  - *Second petition in one session:* it carries its own case details and the shared personal information.
  - *Re-docket form and In Forma Pauperis motion:* they contain personal information and the attorney only, no case
    details, so it does not matter how many petitions were made.
  - *Date of birth and SSN left blank:* the two boxes are simply empty.

## F. Oddities in the generated court forms, reproduced as they are (for the owner, found 2026-11-13)

The rebuild reproduces the captured documents exactly, so these are carried over unchanged. Each may be intended; none is
changed without the owner's decision. Full list of mapping decisions no capture proves: `src/pdf/petition/UNSAMPLED.md`.

1. **Misdemeanor petition:** one box that looks meant for the agencies list prints a number instead (the character count of
   the agencies text, for example "6").
2. **Misdemeanor "related court proceedings" addendum:** the street address is printed twice and the city/state/zip not at all.
3. **Attorney label:** the fillable final documents print the label as `?ATTORNEY?:`, the preview documents as `ATTORNEY:`.
4. **Order pages:** the check boxes on the order pages are never ticked, even when the matching box on the petition page is.
5. **Felony petition:** "listed felonies, more than one, separate incidents" ticks the same boxes as "Class D, more than one".
6. **Overflow notice wording:** the notice says "300 characters" while the switch to the agencies addendum happens at 250.
7. **Names in other alphabets:** letters such as "Ł" or "ễ" are now printed correctly on the court forms. Chinese, Japanese,
   Korean, Arabic and Hebrew characters and emoji cannot be printed by the built-in font; the user is told, and the form
   field keeps what they typed so they can fix it in a PDF program. The old platform's behaviour here was not checked.

## G. Found while building contact, feedback and Continue later (2026-11-13)

1. **Cloudflare was adding an analytics script to the pages.** The `gill-potter.com` zone has Cloudflare Web Analytics set to
   inject its script (`static.cloudflareinsights.com/beacon.min.js`) into every page automatically. The About page promises
   no tracking, so every response now carries `Cache-Control: no-transform`, which stops the injection, and the deploy check
   fails if the script ever appears. **For the owner at cutover:** check the same setting on the `expungeky.com` zone
   (dashboard: Analytics & Logs > Web Analytics) and switch automatic setup off there; the header is the safety net.
2. **"Continue later" saves the answers already submitted with Continue.** Text typed on the current screen but not yet
   submitted is not in the link.
3. **"Send link" opens the user's own mail program** with the platform's sentence and the link (decision E1). The platform's
   second sentence ("This email was generated automatically; replies to it are not monitored.") is left out, because the
   user sends this message to themselves; the "Email has successfully been sent to" message is never shown, because the site
   sends nothing.
4. **End-to-end checks that need a person:** Turnstile's bot check does not pass in the builder's automated browser, and
   it must not be bypassed. Sending a real contact message, sending app feedback and making a resume link on the test site
   have therefore been checked only with automated tests against stand-ins, not against the live services.

5. **Email links tripped the leave-page warning (found in the M5 review, fixed).** "Send link" and the petition app's
   feedback links (`mailto:` links, as captured) opened in the app's own tab, so the browser showed its leave-page warning.
   They now open in a new tab, which the site closes again if a separate mail program took the link. If the browser blocks
   new tabs, the link opens in the app's tab without the warning. **Limit:** a `mailto:` link only works on a computer that
   has a mail program or a web mail handler set up. Where none is set up the browser shows a blank window or does nothing;
   the site cannot detect this. "Copy the link" in the Continue later box does not depend on it.

## H. Open: email links need a different solution (raised 2026-11-13)

**Status: open. Not a blocker for M6; decide before or after cutover.**

Two features depend on `mailto:` links, which hand the message to whatever mail program the user's computer has registered:

1. **"Send link" in the Continue later box** (decision E1). It opens a draft addressed to the user containing the resume link.
2. **The feedback links inside the petition app** (17 links to `expungeky@gmail.com` with subjects such as
   `Feedback_Felony_Agencies`). These are captured content and behave the same way on the live site today.

**The problem.** In the M5 review both produced a blank window on the project owner's computer instead of an email draft.
A `mailto:` link only works where a mail program, or a web mail service such as Gmail, is registered to handle email links.
Many people use web mail without registering it, and the site cannot detect that. For those users "Send link" appears to do
nothing, and the feedback links never reach the owner. (The leave-page warning that also appeared was a separate fault and
is fixed: §G item 5.)

**What still works for everyone.** "Copy the link" in the Continue later box, the feedback screen at the end of each app,
and the contact form. None of them depends on a mail program.

**Options to weigh when this is taken up** (none chosen):

| Option | For | Against |
|---|---|---|
| The site sends the resume link by email | Works for every user; matches what the old platform did | The link, which contains the decryption key, passes through the server and the email provider, weakening decision C3. Needs sending to arbitrary addresses (check Cloudflare Email Sending limits and abuse controls). Reverses E1. |
| Drop "Send link"; keep "Copy the link" only | Simplest; nothing passes through the server | Changes captured wording in the Continue later box (needs approval rows) |
| Keep `mailto:` and add a short hint to use "Copy the link" if no draft opens | Small change | New user-facing text (needs an approval row); does not fix the feedback links |
| Feedback links: open a small on-site feedback form that sends through the Worker, with the link's subject carried along | Works for every user; feedback reaches the owner | Changes what a captured link does (owner approval needed, rule 3: same links); slightly more Worker email volume |
| Feedback links: leave as they are | Identical to the live site | Feedback from users without a mail program is lost, as it is today |

Any of these changes user-facing text, a link's behaviour or what passes through the server, so each needs the owner's
explicit approval before it is built.


## I. Open: accessibility items that need the owner's words (raised 2026-11-13)

**Status: open. None blocks cutover.** The audit (`npm run a11y`) has no serious or critical findings. These remain
because fixing them means adding or changing text, which only the owner can approve.

1. **App screens have no heading after the first screen.** Screen-reader users move around by headings, and most app
   screens have none in the captured content. Proposed fix: a heading that is not shown on screen and is only read aloud,
   on every app screen. It needs wording, for example "Eligibility questions" and "Create a petition". **Owner: approve
   wording, or leave as is.**
2. **The contact page has no heading.** Same kind of fix: a heading such as "Contact", visible or read-aloud only.
3. **Links that read "here" or "click here".** 107 of the 164 links in the pages and apps (58 places: FAQ 43 links,
   petition app 48, Start Here 9, eligibility app 7). Out of context a screen reader announces only "here". The words are
   captured content and were not changed. A fix would give each link a read-aloud name taken from its sentence, which is
   new text for 58 places. `A11Y_LINKS=1 npm run a11y` lists them. **Owner: decide whether to take this on later.**
4. **Date of birth and browser autofill.** The guideline suggests letting the browser offer a saved date of birth. It is
   switched off on purpose, because these forms are often filled in on shared or borrowed computers. **Builder's
   recommendation: leave it off.**
5. **Required tick-box groups** cannot be marked "required" for screen readers in a valid way; the user learns it from the
   error message after pressing Continue. No fix proposed.
