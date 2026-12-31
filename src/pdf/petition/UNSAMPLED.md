# Petition documents: mapping decisions not proven by a capture

Proven by `tests/documents-petition.test.ts`: the 31 samples in `docs/04-petition-app/generated-samples` and the 16 live
captures in `docs/08-live-checks/pdf` (lawyer = No on the misdemeanor, felony and non-conviction finals;
a second petition in one session; re-docket and IFP after two petitions; blank DOB/SSN on the misdemeanor petition;
260-character agencies lists with the agencies addenda for all three case types, final and, for felony, preview).
Each final is reproduced widget by widget (/V, /AS, appearance stream) and in its full `pdftotext -layout` text; each
flattened capture word for word. The rows below are still open: give the answers in column 3 on the live app and compare.

| # | Template: field(s) | Answers that exercise it | Implemented | Could also be |
|---|---|---|---|---|
| 1 | re-docket and IFP: `AttorneyB`, `Attorney_Name_Address_Phone`; re-docket `Redocket_SeeBelowB*t*182733/4/5` | lawyer = No, then S59 = Yes / S68 = Yes (D3 and D4 were captured with a lawyer) | all empty: the label and "SEE BELOW" selectors (`___ivn_233`, `___ivn_239`) both have the condition "Attorney is true"; the name is hidden on S03 | "SEE BELOW" printed whatever the lawyer answer |
| 2 | all forms but the misdemeanor petition: `DOB`, `SSN` | DOB / SSN left blank (captured on the misdemeanor petition only, F) | empty, by the same global rule | — |
| 3 | the three petitions and agencies addenda | agencies answer of exactly 250 (or 249) characters | addendum attached and petition switched to SEE ADDENDUM at string_length >= 250 (the served definitions); captured only at 260 | another threshold |
| 4 | misdemeanor and non-conviction PREVIEW screens (S17/S24/S39/S71, S15/S22/S38/S58) | long agencies list, preview box ticked | **preview screens in the overflow case: agencies addendum preview not captured**: no agencies addendum offered there (none in the evidence); the petition preview prints SEE ADDENDUM / INTENTIONALLY LEFT BLANK by the petition mapping | an agencies addendum preview, as on the felony S52 |
| 5 | agencies addenda: `F_Lower_Ct_Label`/`F_Lower_Ct_Case_No`, `M_Related_Case _Label`/`M_Other_Ct_No*t*182737`, `NC_Related_Case_Label`/`NC_other_Ct_Case_No` | long agencies list together with a lower-court / other-court case | the petitions' rules (label selector + answer) | left empty |
| 6 | misdemeanor `M_Agencies*t*182678` | agencies left empty | empty | "0". (The character count itself is proven: "6"/"7" and empty on overflow; still almost certainly an authoring error: **owner decision**) |
| 7 | felony `Full_Name*t*182738`, re-docket `Full_Name*t*182680`, every `*Agencies*t*` field, `M_Other_Ct_No*t*182737` | a name / text with lower-case letters | exactly as typed | the `*t*` suffix may be an inline transformation (upper-case would be invisible on the token answers) |
| 8 | felony `F_Cond_Discharge`, `F_Cond_Discharge*t*182708` | S41 "conditionally discharged?" = No | empty (selector `___ivn_361`, condition `___ivn_359`) | printed always |
| 9 | misdemeanor `M_Enhanc is false*t*182685` (order page) | S70 "enhanced penalty?" = No | unticked like every order-page box | ticked |
| 10 | NC `NC_A_60D_T is true*t*182690/182748`; `NC_DWP_60D_T is true`, `…*t*182747` | acquittal / DWP with "after July 14, 2020?" = No | ticked (shortcuts `___ivn_0b134…`, `___ivn_e1c428…`) | — |
| 11 | felony (b) `F_Multiple_List_Felonies is false*t*182739`, `F_On_List is true*t*182719`; (c) `F_Single_Incident is true*t*182740`, `F_On_List is true*t*182720` | proven for the captured combinations; the exact condition is a choice | (b) On_List AND more than one = No; (c) On_List AND more than one AND single incident | (b) "more than one = No" alone; (c) "single incident" alone |
| 12 | all loop documents | Back, then another route inside one petition | answers of loop screens not visited in the current pass are ignored (as when the engine stores the petition) | the live app keeps them and may print / tick them |
| 14 | all text fields, finals | text with line breaks; numbers below 0.1 in appearance streams | paragraphs on line breaks, word wrap at width − 4pt, over-long words broken between characters, lines below the box clipped; y below 0.1 printed with 2 significant digits (one capture: "-0.044") | other generator details |
| 15 | previews | lines falling below a box | a line is not drawn when its middle (bbox) is below the box (fitted on 3 captured boxes); a ticked box is "X" at 10/9 of the box height | — |
| 16 | NC preview S58 (`block1571124`, no recorded path) | — | replayed with every recorded acquittal edge into S58 in a District Court case; both give the sample's words | another path with the same visible answers |
| 17 | all text fields | characters Noto Sans lacks (CJK, Arabic, Hebrew, emoji, ...) | folded / "?" in the drawn text, reported per field; /V exact; poppler rebuilding from /V drops them | a font covering those scripts |

## Characters outside WinAnsi

`needsUnicodeFont(values)` tells the caller to load `templates/fonts/NotoSans-Regular.ttf` (629,024 bytes; Noto Sans
Regular, SIL OFL 1.1, `templates/fonts/OFL.txt`; from Google Fonts via `@expo-google-fonts/noto-sans` 0.4.2, package not
kept) and pass it as `{ unicodeFont }` to `fillPetitionDocument` / `flattenPreview`. Only the affected fields change: the
font is embedded as a subset with `@pdf-lib/fontkit` (adds about 2.5 KB for a short name), registered in the AcroForm /DR as
`/NotoSansU`, named in those fields' /DA and used for their appearance (finals) or drawn text (previews). poppler 25.01
shows "Łukasz Nguyễn" intact in finals (rebuilt from /V with that font) and previews. Without the font: fold-and-report
("Lukasz Nguyen"; poppler rebuilding from /V shows "ukasz Nguyn").

## Observations for the owner (captured, reproduced as is)

- Misdemeanor petition page 2: `M_Agencies*t*182678` prints the character count of the agencies list (empty when the list
  goes to the addendum); the list itself is only on the order page.
- Misdemeanor addendum (lower court): the capture has two `Street_Address` widgets, the second on the City/State/Zip line,
  no city. CORRECTED: the second widget is renamed `City__State__Zip_Code` and gets the city.
- Felony: "listed felonies, more than one, not a single incident" ticks the same (1)(d) "multiple" boxes as "Class D, more
  than one".
- The captured fillable finals print `?ATTORNEY?:` and `?SEE BELOW?`; the question marks are removed in code (decided 2026-12-30, X-1).
- Order-page boxes are never ticked. NC page-1 `Left_Blank*t*182704/182705` stay empty even on overflow.
- File name of the felony agencies addendum: `[V4] -[V22] adendum-Agencies` (sic), reproduced.

### Captured layout defects of the addenda, corrected (owner decision: output correctness over the old platform's layout)

`scripts/petition-template-overrides.ts` (applied by the template build; each entry says why) moves widget rectangles only, never
text or which answer goes where, apart from the city above. Corrected: answers struck through or cut by their printed underlines
(misdemeanor court, county, division, case number; non-conviction and felony name, street, city, phone, birthdate, SSN and the
header block), phone and birthdate printed over the form's own ")" and "Birthdate:" (non-conviction), the related-case label
over the title word PROCEEDINGS and its number under it (non-conviction addendum; label and number now right of the title),
the related-case number over the printed word PLAINTIFF (non-conviction agencies addendum), the felony agencies addendum's
lower-court label over the title (it was too narrow, "NO." was clipped) and its case number over the page's top rule, the SSN
under the word NUMBER (felony). The tests apply the table to the capture comparison (same names, same values) and check the drawn
word boxes against the measured rules (`tests/petition-addenda-layout-*.test.ts`).
Still as captured (decided 2026-12-30, X-2, X-4, X-5): the re-docket attorney block, the floating `Personal_Information` and
`F_Addl_Info_case` texts.

### Long answers on the addenda and the re-docket form (`fill.ts` `fitText`)

No answer is cut: a field shrinks its type (whole points, never below 6 pt), charges, related case numbers and the lawyer
answer take a second line when one line would be small, and the agencies list wraps inside its box. Many viewers, Apple's
Preview and iOS among them, redraw a text field from its value instead of showing the stored appearance, so each field's
rectangle, size and multiline flag are set per document to what that redraw needs, and these six documents are saved with
`/NeedAppearances false`. The non-conviction addenda print "(   )": a ten-digit phone's area code goes inside it
(`Phone_Area`, added by the template build); any other answer is printed whole after it.

### Official forms in viewers that redraw fields (`fill-official.ts`)

Apple's Preview and iOS show a field's stored appearance only when the field is read-only; an editable one they lay out
again from its value and can drop words. A filled one-line field stays editable where that redraw shows the same (a
whole-point size in its `/DA`, 8 pt of spare width); a filled multi-line field, a narrowed or non-Latin answer and a typed
county that is on no list are made read-only. Blank fields stay editable. To correct a read-only answer, make the document
again on the site. Checked by `tests/placement` (every viewer rule) and `tests/apple-viewer.test.ts` (macOS only).

## Decided 2026-12-30: re-docket form and sample petition

- Re-docket: the lawyer label and answer are widened onto one line above "Deputy Clerk"; its personal-information fields set
  a long value smaller instead of wrapping it out of sight (a long lawyer answer takes two lines); a `Zip` field is added on the form's Zip line, and City
  gets "City, State" when the answer can be split (X-1, X-3; `tests/official-decisions.test.ts`).
- Sample petition: no template of its own any more; it is the official misdemeanor petition and order, flattened (X-6).
