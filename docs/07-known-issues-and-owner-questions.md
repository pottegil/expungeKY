# Known issues on the live site, and questions for the owner

Found while documenting (2026-11-09). **Nothing below has been changed in the documentation.** The verbatim captures still show
the site exactly as it is. The rebuild should reproduce the current behavior unless the owner decides otherwise.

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
- Eligibility app screen S25 ends with `[ExpungeKY.com](https://expungeky.com/)[.](ExpungeKY.com)`: the final period is a
  link to a relative URL that resolves to the Afterpattern domain. Harmless, but broken.
- `kycourts.gov` blocks plain command-line clients (403) but serves browsers normally; those links are fine.

## B. Pages and content to decide on

1. **`/contact-from-memo/`**: a duplicate of the contact page that nothing links to. Keep, redirect to `/contact/`, or drop?
2. **`/ufaqs/how-much-does-an-expungement-cost/`**: a stray single-FAQ post (2022) that duplicates FAQ Q4 and has only spam
   comments awaiting moderation. Recommend redirecting it to the FAQ. Comments should not be rebuilt.
3. **Start Here slug** `start_here_4-29-26` contains a date. Is a cleaner URL wanted (with a redirect from the old one)?
4. **Start Here text** refers to home-page panels by position and older names ("lower left", "Do You Qualify?", "lower right …
   'Just Forms'", "middle of the lower half … 'Create A Petition'"). If the new layout moves the panels, the text would no longer
   match. The text must not be edited without the owner's approval, so either keep the panel arrangement or get approval for
   wording changes.
5. The home-page banner about the June 2023 law change: still wanted?

## C. Behavior / delivery questions

1. **Contact form destination and success message**: where do WPForms submissions go today (probably ExpungeKY@gmail.com)?
   What confirmation text should users see after submitting?
2. **App feedback**: both apps collect feedback text and an optional email. The eligibility app says *"You must continue by
   hittng the "continue" button to send your email."* Where should feedback go in the new site (same inbox as the contact form?).
3. **"Continue later" / resume links**: Afterpattern stores sessions (including SSN/DOB if entered). Keep an equivalent
   resume feature (it requires storing sensitive data server-side, encrypted and expiring), or replace it with a local
   save in the browser? FAQ Q22 describes the current feature, so changing it means the FAQ text needs owner-approved changes.
4. **PDF templates**: the original fillable template files live inside the Afterpattern account and can't be downloaded from
   outside. The documentation includes real generated outputs for every template reached. If the owner can export the template
   PDFs (or the Afterpattern project) from the Afterpattern editor, add them to `docs/assets/afterpattern-templates/`. That
   is the most reliable basis for pixel-accurate court forms.
5. **AOC form currency**: the generated petitions are based on AOC forms as of their last update in Afterpattern (template names
   carry dates such as "6-23"). The rebuild reproduces them as they are; whether any AOC form revision since then needs adopting
   is a legal decision for the owner.

## D. Side effects of the documentation capture (for transparency)

- Capturing the apps meant starting test sessions on the live Afterpattern apps (a few hundred sessions, with placeholder
  answers like `[V22]` and no real personal data). They may show up in the Afterpattern dashboard and usage counts.
- During the first test runs, the eligibility app's feedback screen was submitted a few times with the text "TEST" (and the
  petition app's feedback screen possibly once or twice), before feedback was excluded. If Afterpattern emails feedback to the
  owner, those messages came from this capture and can be ignored.
- Running three capture jobs at once briefly caused HTTP 500 errors from Afterpattern; after that, captures ran at most two
  at a time with back-off.
