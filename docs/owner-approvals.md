# Owner approvals

Everything that needs the owner's sign-off before it goes live: typo fixes, new wording and replacement links
(build instructions rule 1.8 and §7; decisions in [07](07-known-issues-and-owner-questions.md)).

**How to approve:** change a row's Status from `proposed` to `approved` (or `rejected`), or tell the builder the row IDs.
Nothing changes on the site until a row says `approved`. Until then the site shows the current text or link exactly as
captured.

**How rows are applied:** the content-generation script reads this file and applies `approved` rows as exact replacements
at the listed location. If the current text is not found exactly once at that location, the build fails. The acceptance
tests compare the site against the captured text with only the approved rows applied, so any other difference still fails.

Status values: `proposed` (waiting for the owner), `approved`, `rejected`.

Location format (read by the script, so keep it exact):

| Prefix | Meaning | Example |
|---|---|---|
| `eligibility:` / `petition:` / `charge-lookup:` | App screen text: `<app>:<Sxx>:body`, `<app>:<Sxx>:field:<variable>:label`, `<app>:<Sxx>:choice:<variable>:<value>:label` | `petition:S03:body` |
| `page:` | Website page text: `page:<page>` | `page:faq` |
| `menu:` | Header menu label | `menu:Expungement Forms` |
| `filename:` | Download file name of a generated document | `filename:petition:S75` |
| `link:` | A link target: `link:<where>` | `link:page:faq` |
| `new:` | Text that does not exist today | `new:contact-success` |

Current and proposed text are written between backticks, exactly as they appear, spaces included.

## A. Typo corrections

Spelling only. Never applied to text printed inside the generated PDFs, statute citations, form numbers, legal terms,
names, dates, amounts or URLs.

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|

## B. New or changed wording

Text the rebuild needs that was not captured (for example the contact form's confirmation message), and wording that must
change because the layout changed (Start Here panel positions, 07 §B4).

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|
| W01 | page:start-here | `middle of the lower half of the homepage` | `lower right portion of the homepage` | proposed |
| W02 | page:start-here | `found in the lower right panel` | `found in the panel across the bottom of the home page` | proposed |
| N01 | new:skip-link | (none) | `Skip to main content` | proposed |
| N02 | new:menu-button | (none) | `Menu` | proposed |
| N03 | new:menu-screen-reader-name | (none) | `Main menu` | proposed |
| N04 | new:page-not-found | (none) | `Page not found` | proposed |

Notes:

- **W01, W02 (07 §B4).** The new home page keeps the arrangement of the current one: the two main apps side by side
  (lower left and lower right) under the sunrise picture, and the forms panel across the bottom. The introduction of Start
  Here already describes it that way. Two later sentences describe an older arrangement (the petition app "in the middle",
  the forms app "lower right"); they are wrong on the live site today as well. W01 and W02 bring those two sentences in
  line with the introduction. Start Here also calls the apps "Do You Qualify?", "Create A Petition" and "Just Forms", which
  are not the panel headings; that is left for the owner to decide and nothing is proposed.
- **N01–N04.** Small navigation labels the old site did not have, needed for phones and for screen-reader and keyboard
  users. Unlike the other rows they are already in use on the test site, because the pages cannot work accessibly without
  them. N01 is a link shown only to keyboard users; N02 is the button that opens the menu on a phone; N03 is read aloud by
  screen readers and never shown; N04 is the heading of the page shown for a wrong address. Say if you want other words.

## C. Replacement links

Broken links (07 §A) and links moved to the newest version of a document (07 §A version mapping). For links, the current
and proposed text are the full URLs. `link:all` means every link to that URL, wherever it appears (pages, menu, apps).
The old file addresses themselves keep serving their original files, because printed copies link to them.

Rows L01–L09 are the owner's "newest version everywhere" decision of 2026-11-13 (07 §A), listed here for a final glance.
They are already applied. To undo one, change its Status to `rejected`.

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|
| L01 | link:all | `https://expungeky.com/wp-content/uploads/2020/08/Felony-1-Set.pdf` | `https://expungeky.com/wp-content/uploads/2023/07/1-Felony-1-Set_6-23.pdf` | approved |
| L02 | link:all | `https://expungeky.com/wp-content/uploads/2020/08/Misdemeanor-1-Set.pdf` | `https://expungeky.com/wp-content/uploads/2021/11/Misdemeanor_1_Set_N_RE.pdf` | approved |
| L03 | link:all | `https://expungeky.com/wp-content/uploads/2020/08/Non-Conviction-1-Set.pdf` | `https://expungeky.com/wp-content/uploads/2021/11/Non-Conviction-1-Set__N_RE.pdf` | approved |
| L04 | link:all | `https://expungeky.com/wp-content/uploads/2020/11/AOC-026-Rev-10-18-In-Forma-PauperisRE.pdf` | `https://expungeky.com/wp-content/uploads/2021/11/In-Forma-Pauperis_N_RE.pdf` | approved |
| L05 | link:all | `https://expungeky.com/wp-content/uploads/2020/11/AOC-497.3-Rev-7-20-Order-Auto-ExpungeRE.pdf` | `https://expungeky.com/wp-content/uploads/2021/11/AOC-497.3-Rev-7-20-Order-Auto-Expunge_N_RE.pdf` | approved |
| L06 | link:all | `https://expungeky.com/stage/wp-content/uploads/2020/08/MISDEMEANOR-CHECKLIST.pdf` | `https://expungeky.com/wp-content/uploads/2020/08/MISDEMEANOR-CHECKLIST.pdf` | approved |
| L07 | link:all | `https://expungeky.com/wp-content/uploads/2021/01/FELONY-CHECKLIST.pdf` | `https://expungeky.com/wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf` | approved |
| L08 | link:all | `https://expungeky.com/wp-content/uploads/2020/08/NON-CONVICTIONS-CHECKLIST.pdf` | `https://expungeky.com/wp-content/uploads/2021/11/NON-CONVICTIONS-CHECKLIST.pdf` | approved |
| L09 | link:all | `https://expungeky.com/stage/wp-content/uploads/2020/08/NON-CONVICTIONS-CHECKLIST.pdf` | `https://expungeky.com/wp-content/uploads/2021/11/NON-CONVICTIONS-CHECKLIST.pdf` | approved |
| L10 | link:all | `https://www.kybar.org/page/LegalaidProg` | `https://kybar.org/For-Public/Legal-Aid` | proposed |
| L11 | link:all | `https://lablaw.org/diy` | `https://lablaw.org/criminal-record-expungement` | proposed |
| L12 | link:all | `https://dpa.ky.gov/wp-content/uploads/2022/03/Expungement-Guidebook-10.07.2020.pdf` | `https://dpa.ky.gov/wp-content/uploads/2024/07/Expungement-Guidebook-updated-11.30.2023.pdf` | proposed |
| L13 | link:all | `https://dpa.ky.gov/wp-content/uploads/2022/02/Lawyers-Guide-to-Expungement-2020-update.pdf` | `https://dpa.ky.gov/wp-content/uploads/2023/07/Lawyers-Guide-to-Expungement-6.16.2023-Update-Final.docx` | proposed |
| L14 | link:all | `https://kycourts.gov/Expungement/Pages/faqs.aspx` | `https://www.kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx` | proposed |
| L15 | link:all | `https://kycourts.gov/expungement/Pages/default.aspx` | `https://www.kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx` | proposed |
| L16 | link:all | `https://expungeky.com/stage/wp-content/uploads/2020/08/AOC-026-Rev-10-18-In_Forma_Pauperis.pdf` | `https://expungeky.com/wp-content/uploads/2021/11/In-Forma-Pauperis_N_RE.pdf` | proposed |
| L17 | link:all | `https://expungeky.com/wp-content/uploads/2020/06/APP-MISDEMEANOR-CHECK-LIST.pdf` | `https://expungeky.com/wp-content/uploads/2020/08/MISDEMEANOR-CHECKLIST.pdf` | proposed |
| L18 | link:all | `ExpungeKY.com` | `https://expungeky.com/` | proposed |

Notes on the proposed rows (each proposed address was checked on 2026-11-13 and loads):

- **L10** Kentucky Bar Association, "Legal Aid Programs in Kentucky". Linked from the KBA home page.
- **L11** The old "DIY" page is gone and no direct successor was found. The proposed page is the site's "Criminal Record
  Expungement" page; the site now calls itself Legal Aid of the Bluegrass. Alternative: the home page, `https://lablaw.org/`.
- **L12** The DPA "Expungement Guidebook", updated 11.30.2023: the successor of the 2020 guidebook and the one the Checklists
  menu already links. Alternative: the DPA "Guide to Expungement in Kentucky", May 2024, which the Miscellaneous menu links.
- **L13** The DPA "Lawyer's Guide to Expungement", 6.16.2023 update. It is a Word file, not a PDF. Alternative: the DPA
  expungement page, `https://dpa.ky.gov/kentucky-department-of-public-advocacy/findhelp/expungement/`.
- **L14** No separate AOC FAQ page exists any more. The proposed AOC expungement page has a question-and-answer section.
- **L15** Eligibility app S11, "Auto Expungements". The proposed AOC page has an "Auto Expungement" section.
- **L16** FAQ In Forma Pauperis link. Proposed: the site's own newest copy of the form (the same file row L04 uses).
  Alternative: the official blank, `https://www.kycourts.gov/Legal-Forms/Legal%20Forms/026.pdf`, which is now Rev. 10-22.
- **L17** Petition app S08. The old file is gone; proposed is the current misdemeanor checklist that the menu links.
- **L18** Eligibility app S25: the final period is a link to the relative address `ExpungeKY.com`, which goes nowhere.
  Proposed: point it at the home page, like the link beside it.
