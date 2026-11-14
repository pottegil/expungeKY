# Petition documents: mapping decisions not proven by a captured sample

Everything else in `mapping.ts` is proven by `tests/documents-petition.test.ts`: each of the 24 captured finals is reproduced
widget by widget (/V, /AS, appearance stream) and in its full `pdftotext -layout` text, and each of the 7 flattened captures
word for word. Every sample answered **Attorney = Yes**, gave DOB and SSN, and used short `[Vxx]` tokens as answers, so the
rows below are open. To check one on the live app, give the answers in column 3 and compare the named fields.

| # | Template: field(s) | Answers that exercise it | Implemented | Could also be |
|---|---|---|---|---|
| 1 | all forms with a lawyer block: `AttorneyB`, `Attorney_Name_Address_Phone` | S03 "Do you have a lawyer?" = No | label empty (selector `___ivn_233`: only when `___ivn_82` Attorney is true); name empty (S03 hides it) | label printed anyway |
| 2 | re-docket: `Redocket_SeeBelowB*t*182733/4/5` | S03 lawyer = No, S59 = Yes | empty: the selector `___ivn_239`'s condition is `___ivn_82` (Attorney), nothing about the case | printed always |
| 3 | all: `DOB`, `SSN` | S02 DOB / SSN left blank | field empty (no /V, no appearance) | — |
| 4 | felony `F_Agencies*t*182709/182710`, misd `M_Agencies*t*182674`, NC `NC_Agencies*t*182700/182701`; every `See_Addendum*t*…`, `Left_Blank*t*…` | agencies answer of 250+ characters (S32 / S64 / S46; screens allow 600; the 250 overflow shortcuts only show a notice that the list "will appear in an addendum") | full text in the agencies fields (no truncation; the drawn appearance wraps and is clipped by the box, /V keeps all); `See_Addendum*`/`Left_Blank*` stay empty | agencies blanked on the petition and a "see addendum"-type text in `See_Addendum*`/`Left_Blank*` (text never captured; no captured template is an agencies addendum) |
| 5 | misd `M_Agencies*t*182678` (petition page 2, the agencies box) | any agencies answer | the answer's character count (Unicode code points); empty answer: empty | constant "6", or the length of another 6-character answer: every sample shows "6" = length of the 6-character token. Almost certainly an authoring error on the live form (a number where the list belongs): **owner decision** |
| 6 | felony `Full_Name*t*182738`, re-docket `Full_Name*t*182680`, the `*Agencies*t*` fields | a name / list with lower-case letters | exactly as typed | the `*t*` suffix may be an Afterpattern inline transformation (upper-case or capitalise would be invisible on the digit-only tokens) |
| 7 | felony `F_Cond_Discharge`, `F_Cond_Discharge*t*182708` | S41 "conditionally discharged?" = No (every felony sample said Yes) | empty (selector `___ivn_361`, condition `___ivn_359`) | printed always |
| 8 | misd `M_Enhanc is false*t*182685` (order page) | S70 "enhanced penalty?" = No (every sample said Yes) | unticked, like all order-page boxes (the four others are unticked although their named answers held) | ticked |
| 9 | NC `NC_A_60D_T is true*t*182690/182748` | acquittal with S34 "after July 14, 2020?" = No | ticked (shortcut `___ivn_0b134…`: after-7/14 = No OR stop = No) | — (definition is explicit) |
| 10 | NC `NC_DWP_60D_T is true`, `…*t*182747` | DWP with S48 "after July 14, 2020?" = No | ticked (shortcut `___ivn_e1c428…`: after-7/17 = No OR 60 days = Yes) | — |
| 11 | felony (b) `F_Multiple_List_Felonies is false*t*182739`, `F_On_List is true*t*182719`; (c) `F_Single_Incident is true*t*182740`, `F_On_List is true*t*182720` | proven for the captured combinations; the exact condition is a choice | (b) On_List = Yes AND more than one = No; (c) On_List = Yes AND more than one = Yes AND single incident = Yes | (b) "more than one = No" alone; (c) "single incident = Yes" alone (identical on every reachable path) |
| 12 | re-docket (S67), In Forma Pauperis (S73) with several petitions | 2+ petitions, then S59 = Yes / S68 = Yes | only the global answers (personal information, lawyer): no NAMED field on either form takes a case answer; their case blanks are unnamed widgets, which Afterpattern cannot fill | — (no "which petition" choice arises) |
| 13 | all loop documents | user goes Back and takes another route inside one petition (e.g. listed felony, then back to pardon = Yes) | answers of loop screens not visited in the current pass are ignored (same rule as when the engine stores the petition), so they cannot tick a statutory box | the live app keeps such variables and may print / tick them |
| 14 | Sample_Petition (flat, no form fields) | a long name / address | drawn on one line at the captured position (slot width unknown) | wrapped at the blank's width |
| 15 | all text fields | answer with line breaks or longer than the box | /V exact; drawn appearance: paragraphs on line breaks, word wrap at box width − 4pt, over-long words broken between characters, lines below the box clipped (only `AttorneyB` and `F_Lower_Ct_Label` wraps were captured) | generator-specific details for long text |
| 16 | all text fields | characters outside WinAnsi (e.g. "Łukasz", "Nguyễn", CJK) | see below | — |
| 17 | NC preview S58 (`block1571124`, no recorded path) | — | replayed with every recorded acquittal edge into S58 in a District Court case (the sample prints DISTRICT and ticks both NC_A_60D_T boxes); both give the sample's words exactly | another acquittal path with the same visible answers |
| 18 | previews: check glyph | any ticked box in a preview | "X" (from the captured previews) sized 10/9 of the box height, baseline at box top + 2 − ascender (fitted on 12.67pt and 18pt boxes) | — |

## Characters outside WinAnsi (row 16)

The forms' field font is the standard Helvetica with WinAnsiEncoding (`/Helv`); pdf-lib cannot add another font without
`@pdf-lib/fontkit` and a font file, neither of which this repo has.

- **/V** always holds the exact text (UTF-16). Nothing throws.
- **Drawn appearance** (finals) and **previews / Sample_Petition**: characters WinAnsi lacks are folded to the base letter
  ("Ł" → "L", "ễ" → "e") or shown as "?" (CJK, emoji). `fillPetitionDocumentWithReport` / `flattenPreviewWithReport` /
  `appearanceFallbacks` return every affected field so the UI can warn before the download.
- What a user sees: viewers that use the stored appearance show the folded text ("Lukasz Nguyen ??"). Viewers that rebuild
  appearances from /V because of `NeedAppearances` use /Helv too: poppler 25.01 **drops** the characters ("ukasz Nguyn");
  Acrobat and browser viewers may substitute a system font and show the exact name, or not, depending on the viewer.
  The value survives in the form field (copy, re-typing in the viewer, or handwriting on the printout).
- A full solution: a Unicode TrueType/OpenType font (for Latin/Vietnamese, e.g. a Helvetica-metric font such as Arimo or
  Liberation Sans, a few hundred KB; CJK needs several MB more) plus `@pdf-lib/fontkit`; embed it subset, add it to the
  AcroForm /DR, point the affected fields' /DA at it and draw their appearances with it, so regenerating viewers have the
  glyphs as well. Owner/lead decision (new dependency, font licence, bundle size).

## Observations for the owner (sampled, reproduced as captured)

- Misdemeanor addendum: two `Street_Address` widgets, the second on the City/State/Zip line; there is no city field, so the
  addendum prints the street address twice and never the city.
- Misdemeanor petition page 2: `M_Agencies*t*182678` prints a number (row 5), the agencies list is only on the order page.
- Felony: "listed felonies, more than one, not a single incident" ticks the same boxes as "Class D, more than one"
  (the (1)(d) "multiple" boxes on pages 1 and 4), from the app's own variable `F_Multiple_(1)(d)`.
- The lawyer label is `?ATTORNEY?:` in every fillable final but `ATTORNEY:` in every preview and Sample_Petition (the
  original text probably had two characters that one generator replaced by "?" and the other dropped); both are reproduced.
- NC / misdemeanor order-page boxes are never ticked, even when the matching petition-page box is.
