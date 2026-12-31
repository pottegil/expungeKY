# Owner approvals

Everything that needs the owner's sign-off before it goes live: typo fixes, new wording and replacement links
(build instructions rule 1.8 and §7; decisions in [07](../decisions/07-known-issues-and-owner-questions.md)).

**How to approve:** change a row's Status from `proposed` to `approved` (or `rejected`), or tell the builder the row IDs.
Nothing changes on the site until a row says `approved`. Until then the site shows the current text or link exactly as
captured.

**How rows are applied:** the content-generation script reads this file and applies `approved` rows as exact replacements
at the listed location. If the current text is not found exactly once at that location, the build fails. The acceptance
tests compare the site against the captured text with only the approved rows applied, so any other difference still fails.

**Approved by the owner on 2026-11-13:** T001–T116, N01–N09, W01–W02 and L01–L18, with two changes to the proposals: L12 points to
the DPA "Guide to Expungement in Kentucky" (May 2024) and L16 to the official blank AOC-026 on kycourts.gov.

**Approved on 2026-12-30:** N19–N35 and R01. The project owner's instruction for that session was to complete the build,
to assume agreement with every builder recommendation, and to record each one as accepted. These rows are therefore marked
`approved` and are live on the test site. Any of them can still be changed: edit the Proposed text, or set the Status to
`rejected`, and rebuild. The reasoning for each is in [12-decisions-2026-12-30.md](../decisions/12-decisions-2026-12-30.md).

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
| `remove:` | Captured content that is no longer shown: `remove:<where>` | `remove:page:faq:Q0` |

Current and proposed text are written between backticks, exactly as they appear, spaces included.

## A. Typo corrections

Spelling only. Never applied to text printed inside the generated PDFs, statute citations, form numbers, legal terms,
names, dates, amounts or URLs.

116 proposed corrections: 53 in the eligibility app, 55 in the petition app, 1 on the charge lookup page, 5 on the website
pages and 2 in the menu. Each row changes the letters of one word and nothing else. "Current text" is the misspelled word with
just enough neighbouring words to pin down the one place it occurs.

Worth a separate look, because they are typing slips but not misspellings of a single word:

- rows that change "Your are" / "YOUR ARE" to "You are" / "YOU ARE" (3 rows);
- rows that remove a word typed twice, such as "the the" or "that that" (7 rows);
- three words that are real words but wrong in their sentence: `oa` → `or` (petition S48), `wold` → `would` (FAQ),
  `completer` → `complete` (petition S68).

Left alone on purpose: "Informa Pauperis" in the menu (spacing, not spelling), "Pauperus" (a legal term), "expungable"
(a variant spelling), "erors [sic]" (may be deliberate), and one word split by bold formatting. Some of the same misspellings
are also printed inside the generated PDFs (for example NECESSAY and EXPUNGMENT); PDF text is never corrected, so a screen
may end up spelled correctly while the PDF keeps the original.

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|
| T001 | eligibility:S01:body | `partiular` | `particular` | approved |
| T002 | eligibility:S05:choice:___ivn_149:NC_A:label | `aquittal` | `acquittal` | approved |
| T003 | eligibility:S05:choice:___ivn_149:NC_A:label | `quilty` | `guilty` | approved |
| T004 | eligibility:S06:field:___ivn_89:label | `eligibe` | `eligible` | approved |
| T005 | eligibility:S06:field:___ivn_89:label | `Your are` | `You are` | approved |
| T006 | eligibility:S07:field:___ivn_73d77bb072d24983ba19978e190506e4:label | `entitiled` | `entitled` | approved |
| T007 | eligibility:S09:field:___ivn_146:label | `eligibe` | `eligible` | approved |
| T008 | eligibility:S10:field:___ivn_182:label | `explination` | `explanation` | approved |
| T009 | eligibility:S11:field:___ivn_184:label | `your your` | `your` | approved |
| T010 | eligibility:S11:field:___ivn_185:label | `quilty` | `guilty` | approved |
| T011 | eligibility:S14:body | `progam` | `program` | approved |
| T012 | eligibility:S14:body | `successuful` | `successful` | approved |
| T013 | eligibility:S14:body | `EXPUNEMENT` | `EXPUNGEMENT` | approved |
| T014 | eligibility:S14:body | `NECESSAY` | `NECESSARY` | approved |
| T015 | eligibility:S18:body | `aquitted` | `acquitted` | approved |
| T016 | eligibility:S20:field:___ivn_54:label | `ths` | `this` | approved |
| T017 | eligibility:S20:field:___ivn_54:label | `exhange` | `exchange` | approved |
| T018 | eligibility:S20:field:___ivn_55:label | `entitiled` | `entitled` | approved |
| T019 | eligibility:S21:body | `futher` | `further` | approved |
| T020 | eligibility:S21:field:___ivn_65:label | `EXPUNEMENT` | `EXPUNGEMENT` | approved |
| T021 | eligibility:S21:field:___ivn_65:label | `NECESSAY` | `NECESSARY` | approved |
| T022 | eligibility:S22:field:___ivn_482a40c585bd422ca4ab9f9c067fb760:label | `EXPUNGMENT` | `EXPUNGEMENT` | approved |
| T023 | eligibility:S22:field:___ivn_482a40c585bd422ca4ab9f9c067fb760:label | `NECESSAY` | `NECESSARY` | approved |
| T024 | eligibility:S23:field:___ivn_4aee1e93d70a434c9b091af7575ee1e1:label | `hittng` | `hitting` | approved |
| T025 | eligibility:S24:body | `Statures` | `Statutes` | approved |
| T026 | eligibility:S25:body | `futher` | `further` | approved |
| T027 | eligibility:S25:field:___ivn_23:label | `EXPUNEMENT` | `EXPUNGEMENT` | approved |
| T028 | eligibility:S25:field:___ivn_23:label | `AQUITTAL` | `ACQUITTAL` | approved |
| T029 | eligibility:S25:field:___ivn_23:label | `NECESSAY` | `NECESSARY` | approved |
| T030 | eligibility:S26:field:___ivn_48:label | `ths` | `this` | approved |
| T031 | eligibility:S26:field:___ivn_48:label | `exhange` | `exchange` | approved |
| T032 | eligibility:S26:field:___ivn_49:label | `entitiled` | `entitled` | approved |
| T033 | eligibility:S27:body | `futher` | `further` | approved |
| T034 | eligibility:S31:body | `Aganist` | `Against` | approved |
| T035 | eligibility:S31:field:___ivn_86:label | `eleigible` | `eligible` | approved |
| T036 | eligibility:S31:field:___ivn_148:label | `NECESSAY` | `NECESSARY` | approved |
| T037 | eligibility:S31:field:___ivn_148:label | `YOUR ARE` | `YOU ARE` | approved |
| T038 | eligibility:S31:field:___ivn_227:label | `sholifting` | `shoplifting` | approved |
| T039 | eligibility:S32:body | `futher` | `further` | approved |
| T040 | eligibility:S32:field:___ivn_43:label | `EXPUNEMENT` | `EXPUNGEMENT` | approved |
| T041 | eligibility:S32:field:___ivn_43:label | `NECESSAY` | `NECESSARY` | approved |
| T042 | eligibility:S32:field:___ivn_46:label | `entitlle` | `entitled` | approved |
| T043 | eligibility:S32:field:___ivn_46:label | `passsed` | `passed` | approved |
| T044 | eligibility:S33:body | `futher` | `further` | approved |
| T045 | eligibility:S33:field:___ivn_58:label | `EXPUNEMENT` | `EXPUNGEMENT` | approved |
| T046 | eligibility:S33:field:___ivn_58:label | `NECESSAY` | `NECESSARY` | approved |
| T047 | eligibility:S34:body | `futher` | `further` | approved |
| T048 | eligibility:S34:field:___ivn_194:label | `EXPUNEMENT` | `EXPUNGEMENT` | approved |
| T049 | eligibility:S34:field:___ivn_194:label | `NECESSAY` | `NECESSARY` | approved |
| T050 | eligibility:S36:body | `questionaire` | `questionnaire` | approved |
| T051 | eligibility:S37:body | `questionaire` | `questionnaire` | approved |
| T052 | eligibility:S38:body | `questionaire` | `questionnaire` | approved |
| T053 | eligibility:S39:body | `questionaire` | `questionnaire` | approved |
| T054 | petition:S01:body | `infromation` | `information` | approved |
| T055 | petition:S03:field:___ivn_599:label | `woulld` | `would` | approved |
| T056 | petition:S03:field:___ivn_599:label | `sectin` | `section` | approved |
| T057 | petition:S04:body | `Questioons` | `Questions` | approved |
| T058 | petition:S05:body | `correcitons` | `corrections` | approved |
| T059 | petition:S06:body | `aquittal` | `acquittal` | approved |
| T060 | petition:S06:body | `dimissal` | `dismissal` | approved |
| T061 | petition:S07:field:___ivn_255:label | `see AOC explination` | `see AOC explanation` | approved |
| T062 | petition:S07:field:___ivn_255:label | `See AOC explination` | `See AOC explanation` | approved |
| T063 | petition:S07:field:___ivn_3b4c0e0a309d4615948f083f54bea872:label | `baically` | `basically` | approved |
| T064 | petition:S07:field:___ivn_3b4c0e0a309d4615948f083f54bea872:label | `limitedd` | `limited` | approved |
| T065 | petition:S09:body | `Infomation` | `Information` | approved |
| T066 | petition:S10:field:___ivn_485:label | `Ciruit` | `Circuit` | approved |
| T067 | petition:S10:field:___ivn_138:label | `blsnk` | `blank` | approved |
| T068 | petition:S11:choice:___ivn_645:Yes:label | `petiton` | `petition` | approved |
| T069 | petition:S13:field:___ivn_512:label | `addresse` | `addresses` | approved |
| T070 | petition:S14:body | `abreviate` | `abbreviate` | approved |
| T071 | petition:S16:choice:___ivn_649:Yes:label | `petiton` | `petition` | approved |
| T072 | petition:S21:body | `be be` | `be` | approved |
| T073 | petition:S23:body | `be be` | `be` | approved |
| T074 | petition:S27:choice:___ivn_261:Acquittal:label | `acquital` | `acquittal` | approved |
| T075 | petition:S28:body | `addentdum` | `addendum` | approved |
| T076 | petition:S29:choice:___ivn_3fa97b591b7b4c78adb46a9279a653b8:yes:label | `petiton` | `petition` | approved |
| T077 | petition:S30:body | `soley` | `solely` | approved |
| T078 | petition:S30:field:___ivn_0da54d407f154b7b8f11e81688419267:label | `conidtionally` | `conditionally` | approved |
| T079 | petition:S32:body | `enought` | `enough` | approved |
| T080 | petition:S32:body | `that that` | `that` | approved |
| T081 | petition:S33:body | `specificlly` | `specifically` | approved |
| T082 | petition:S37:body | `to sucessfully` | `to successfully` | approved |
| T083 | petition:S37:body | `sucessfully completing the` | `successfully completing the` | approved |
| T084 | petition:S37:body | `expungment` | `expungement` | approved |
| T085 | petition:S37:body | `beyound` | `beyond` | approved |
| T086 | petition:S41:field:___ivn_245:label | `sucessfully` | `successfully` | approved |
| T087 | petition:S41:field:___ivn_248:label | `eligibe` | `eligible` | approved |
| T088 | petition:S41:field:___ivn_248:label | `Your are` | `You are` | approved |
| T089 | petition:S44:field:___ivn_2f92a10573274b3487f1fb2626ff3dd6:label | `clas` | `class` | approved |
| T090 | petition:S44:field:___ivn_811c10b3b4d945b2a73ea4a9e7d16c11:label | `exungement` | `expungement` | approved |
| T091 | petition:S44:field:___ivn_811c10b3b4d945b2a73ea4a9e7d16c11:label | `seriuos` | `serious` | approved |
| T092 | petition:S46:body | `that that` | `that` | approved |
| T093 | petition:S46:field:___ivn_bb57802729de4ec3b6a4571edceb1475:label | `charactes` | `characters` | approved |
| T094 | petition:S48:body | `oa` | `or` | approved |
| T095 | petition:S50:body | `relevnt` | `relevant` | approved |
| T096 | petition:S51:field:___ivn_2f1a61ebbf144312b1fddd48772e8805:label | `you you` | `you` | approved |
| T097 | petition:S53:body | `Petitiion` | `Petition` | approved |
| T098 | petition:S55:body | `elogible` | `eligible` | approved |
| T099 | petition:S55:field:___ivn_9c2571ce23034a7496248a6b421c7687:label | `cconviction` | `conviction` | approved |
| T100 | petition:S55:field:___ivn_87f02fc3604045278142c106230f3117:label | `eoigible` | `eligible` | approved |
| T101 | petition:S57:body | `Petitiion` | `Petition` | approved |
| T102 | petition:S59:body | `the the` | `the` | approved |
| T103 | petition:S60:body | `ciick` | `click` | approved |
| T104 | petition:S64:body | `enought` | `enough` | approved |
| T105 | petition:S64:body | `that that` | `that` | approved |
| T106 | petition:S64:field:___ivn_319a5cb459b64317b550bf4571869be4:label | `charactes` | `characters` | approved |
| T107 | petition:S68:body | `completer` | `complete` | approved |
| T108 | petition:S75:body | `Petitiion` | `Petition` | approved |
| T109 | charge-lookup:S01:body | `the the` | `the` | approved |
| T110 | page:home | `a a` | `a` | approved |
| T111 | page:start-here | `epungement` | `expungement` | approved |
| T112 | page:faq | `automaticlly` | `automatically` | approved |
| T113 | page:faq | `wold` | `would` | approved |
| T114 | page:faq | `Statures` | `Statutes` | approved |
| T115 | menu:Felony Convictiions | `Convictiions` | `Convictions` | approved |
| T116 | menu:KRS 431.079 – KSP Certificatioin | `Certificatioin` | `Certification` | approved |

## B. New or changed wording

Text the rebuild needs that was not captured (for example the contact form's confirmation message), and wording that must
change because the layout changed (Start Here panel positions, 07 §B4).

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|
| W01 | page:start-here | `middle of the lower half of the homepage` | `lower right portion of the homepage` | approved |
| W02 | page:start-here | `found in the lower right panel` | `found in the panel across the bottom of the home page` | approved |
| N01 | new:skip-link | (none) | `Skip to main content` | approved |
| N02 | new:menu-button | (none) | `Menu` | approved |
| N03 | new:menu-screen-reader-name | (none) | `Main menu` | approved |
| N04 | new:page-not-found | (none) | `Page not found` | approved |
| N05 | new:app-needs-javascript | (none) | `This tool needs JavaScript. Please turn it on in your browser and reload this page.` | approved |
| N06 | new:document-preparing | (none) | `Preparing your document...` | approved |
| N07 | new:document-error | (none) | `Your document could not be prepared. Please try again.` | approved |
| N08 | new:label-too-long | (none) | `The label you typed is too long to fit on the printout. Please go back and make it shorter.` | approved |
| N09 | new:label-characters-changed | (none) | `These characters in your label cannot be printed, so the printout shows a plain letter or ? instead:` | approved |
| N10 | new:form-characters-changed | (none) | `These characters cannot be printed on the form, so it shows a plain letter or ? instead:` | approved |
| N11 | new:contact-required | (none) | `This field is required.` | approved |
| N12 | new:contact-check-field | (none) | `Please check this field.` | approved |
| N13 | new:contact-success | (none) | `Thank you. Your message was sent. We can only reply if you gave an email address.` | approved |
| N14 | new:contact-error | (none) | `Your message could not be sent. Please try again.` | approved |
| N15 | new:feedback-error | (none) | `Your feedback could not be sent. You can try again, or continue without sending it.` | approved |
| N16 | new:feedback-try-again | (none) | `Try again` | approved |
| N17 | new:resume-link-error | (none) | `The link could not be made. Please try again.` | approved |
| N18 | new:resume-link-invalid | (none) | `This link is no longer valid or has expired. You can start again below.` | approved |
| N19 | new:home-button-eligibility | (none) | `Do You Qualify?` | approved |
| N20 | new:home-button-petition | (none) | `Create A Petition` | approved |
| N21 | new:home-button-forms | (none) | `Just Forms` | approved |
| N22 | new:contact-heading | (none) | `Contact` | approved |
| N23 | new:resume-send-hint | (none) | `Send link opens your own email program. If nothing opens, copy the link instead.` | approved |
| N24 | new:opens-new-window | (none) | `(opens in a new window)` | approved |
| N25 | new:petition:S79:body:title | (none) | `REQUEST FOR INSTALLMENT PAYMENT PLAN` | approved |
| N26 | new:petition:S79:body:text | (none) | `If an expungement order is granted, you will be charged an additional fee of $250 (“expungement fee”), which you may pay in installments. If you would like to ask the Court to establish an installment payment plan, you will need to fill out the request below. Please note that the expungement cannot be completed until payment in full is received.` | approved |
| N27 | new:petition:S79:field:x_installment_plan:label | (none) | `Do you want to ask the Court to establish an installment plan for the payment of the expungement fee of $250?` | approved |
| N28 | new:petition:S79:field:x_installment_amount:label | (none) | `How much do you request to pay each time? Give the dollar amount only, for example 25.` | approved |
| N29 | new:petition:S79:field:x_installment_frequency:label | (none) | `How often do you request to pay?` | approved |
| N30 | new:petition:S79:choice:x_installment_frequency:weekly:label | (none) | `weekly` | approved |
| N31 | new:petition:S79:choice:x_installment_frequency:every_other_week:label | (none) | `every other week` | approved |
| N32 | new:petition:S79:choice:x_installment_frequency:twice_per_month:label | (none) | `twice per month` | approved |
| N33 | new:petition:S79:choice:x_installment_frequency:monthly:label | (none) | `monthly` | approved |
| N34 | new:petition:S79:choice:x_installment_frequency:other:label | (none) | `other` | approved |
| N35 | new:petition:S79:field:x_installment_other:label | (none) | `Describe the other payment schedule you request.` | approved |

Notes:

- **W01, W02 (07 §B4).** The new home page keeps the arrangement of the current one: the two main apps side by side
  (lower left and lower right) under the sunrise picture, and the forms panel across the bottom. The introduction of Start
  Here already describes it that way. Two later sentences describe an older arrangement (the petition app "in the middle",
  the forms app "lower right"); they are wrong on the live site today as well. W01 and W02 bring those two sentences in
  line with the introduction. Start Here also calls the apps "Do You Qualify?", "Create A Petition" and "Just Forms", which
  are not the panel headings; that is left for the owner to decide and nothing is proposed.
- **N05–N09.** Messages in the eligibility app that the old platform handled itself or never needed, also already in use
  on the test site: N05 is shown if the browser has JavaScript switched off; N06 while a printout is being made; N07 if
  making it fails; N08 if the optional label is too long to fit on the printout; N09 if the label has characters the
  printout cannot show (for example "Ł" prints as "L").
- **N11–N18 (approved 2026-11-13).** N13 is the contact form's confirmation message, which the
  owner asked the builder to draft (07 §C1). N11, N12 and N14 are the contact form's error messages. N15 and N16 appear
  on an app's feedback screen only if sending the feedback fails. N17 appears in the "Continue later" box if the link
  cannot be made, and N18 when someone opens a link that has expired or is damaged.
- **N10.** Shown in the petition app after a court form is made, only if the user typed characters the form's fonts
  cannot print (Chinese, Japanese, Korean, Arabic, Hebrew, emoji), followed by those characters. Already in use on the
  test site. Approved 2026-11-13.
- **N01–N04.** Small navigation labels the old site did not have, needed for phones and for screen-reader and keyboard
  users. Unlike the other rows they are already in use on the test site, because the pages cannot work accessibly without
  them. N01 is a link shown only to keyboard users; N02 is the button that opens the menu on a phone; N03 is read aloud by
  screen readers and never shown; N04 is the heading of the page shown for a wrong address. Say if you want other words.

- **N19–N21 (approved 2026-12-30).** Visible labels for the three large buttons on the home page, which showed only a
  picture. The words are the names Start Here already gives the three tools ("It is entitled “Do You Qualify?”", "“Create A
  Petition.”", "“Just Forms.”"), so that page is now accurate. N19 and N20 are also read aloud as the heading of each app
  screen that has no heading of its own (07 §I item 1).
- **N22.** A visible heading on the contact page, which had none (07 §I item 2).
- **N23.** One line under "Send link" in the Continue later box, for people whose computer has no mail program set up
  (07 §H). "copy the link now" beside it works for everyone.
- **N24.** Read aloud by screen readers after each menu link that opens in a new window (change requests CR-003 to
  CR-008). Never shown on screen.
- **N25–N35 (official-forms question F-1, owner's answer "b - add a screen asking yes/no").** One new screen in the felony
  part of the petition app, shown just before the finished felony petition. Its answers fill "REQUEST FOR INSTALLMENT
  PAYMENT PLAN" on page 3 of AOC-496.3. N25, N26 and N30–N34 are the form's own printed words, and N27 is the form's
  request sentence turned into a question. The amount (N28), the frequency (N29) and the description (N35) are asked only
  when the answer to N27 is Yes; N35 only when the frequency is "other". Screen number S79 is the rebuild's; the old app
  has no such screen.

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
| L10 | link:all | `https://www.kybar.org/page/LegalaidProg` | `https://kybar.org/For-Public/Legal-Aid` | approved |
| L11 | link:all | `https://lablaw.org/diy` | `https://lablaw.org/criminal-record-expungement` | approved |
| L12 | link:all | `https://dpa.ky.gov/wp-content/uploads/2022/03/Expungement-Guidebook-10.07.2020.pdf` | `https://dpa.ky.gov/wp-content/uploads/2024/06/Expungement-Guide-May-2024.pdf` | approved |
| L13 | link:all | `https://dpa.ky.gov/wp-content/uploads/2022/02/Lawyers-Guide-to-Expungement-2020-update.pdf` | `https://dpa.ky.gov/wp-content/uploads/2023/07/Lawyers-Guide-to-Expungement-6.16.2023-Update-Final.docx` | approved |
| L14 | link:all | `https://kycourts.gov/Expungement/Pages/faqs.aspx` | `https://www.kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx` | approved |
| L15 | link:all | `https://kycourts.gov/expungement/Pages/default.aspx` | `https://www.kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx` | approved |
| L16 | link:all | `https://expungeky.com/stage/wp-content/uploads/2020/08/AOC-026-Rev-10-18-In_Forma_Pauperis.pdf` | `https://www.kycourts.gov/Legal-Forms/Legal%20Forms/026.pdf` | approved |
| L17 | link:all | `https://expungeky.com/wp-content/uploads/2020/06/APP-MISDEMEANOR-CHECK-LIST.pdf` | `https://expungeky.com/wp-content/uploads/2020/08/MISDEMEANOR-CHECKLIST.pdf` | approved |
| L18 | link:all | `ExpungeKY.com` | `https://expungeky.com/` | approved |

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

## D. Removed content

Captured content that is no longer shown, at the owner's request.

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|
| R01 | remove:page:faq:Q0 | `Q0 - Click on a question below.` | (removed, with its answer `Click on a question below`) | approved |

- **R01 (change request CR-005, 2026-11-15).** "Q0" existed only to stop the old FAQ plug-in opening the first real
  question by itself. The new FAQ opens nothing until a question is clicked, so Q0 is dropped. Q1 to Q24 are unchanged.
