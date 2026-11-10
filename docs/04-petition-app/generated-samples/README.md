# Generated documents: real outputs from the live Petition app

Every PDF here was produced by the live Afterpattern Petition app (2026-11-09) and downloaded exactly as a user would get it.
Each `.pdf` has a `.pdf.txt` beside it (text extracted with `pdftotext -layout`), and each `variant_*` file has a
`.path.json` with the exact answer sequence that produced it, so the rebuild can replay the same answers and diff its output.
For `block*` files the path is in `manifest.json`.

## Form-field map

The final documents are fillable AcroForm PDFs. [FIELD-MAP.md](FIELD-MAP.md) lists every form field that received a value, what
filled it (question → field) and which variant ticked each checkbox. It is the most precise specification for rebuilding the PDFs.
The eligibility-app printouts, by contrast, are flattened PDFs with no form fields.

## Reading the placeholders

Text answers were filled with tokens that name their variable: `[V22]` = variable `___ivn_22`, `[V03fc83]` = variable
`___ivn_03fc83…` (first 6 characters of long ids). Look up any token in [../variables.md](../variables.md) to find its question,
and therefore which blank on the form each answer fills. Yes/no and radio answers show up as check marks (`✓`) or as
selected wording in the PDF. Compare the variants of the same template to see which answer controls which box.

`*writable` templates (final documents) are delivered as **fillable** PDFs, so users can still type in the form fields after
download (the app tells users they can handwrite or type SSN/DOB later). Non-writable versions are the "see what your petition looks like so far"
previews.

## Templates (Afterpattern name → official form)

| Afterpattern template (global id) | Official form in the PDF | Pages | Given on |
|---|---|---|---|
| Felony Conviction petition (6-23) (18 / 18*writable) | AOC-496.3 Application to Vacate and Expunge Felony Conviction + AOC-496.4 Order (Rev. 6-23) | 7 | felony preview screens / felony final screen |
| ` Misdemeanor  Conviction` (2 / 2*writable) | AOC-496.2 Petition for Expungement (misdemeanor/violation) + order (Rev. 7-16) | 4 | misdemeanor preview / final |
| Addendum-Lower court-Misdemeaor-Conviction (11 / 11*writable) | "ADDENDUM LISTING RELATED COURT PROCEEDINGS" to AOC-496.2 | 1 | misdemeanor, only if "Was your case ever in another court?" = Yes |
| Non_Conviction_Petition (8 / 8*writable) | AOC-497.2 Petition + AOC-497 Order (Rev. 7-20) | 4 | non-conviction preview / final |
| Addendum -Lower CT-Non_Conviction (12 / 12*writable) | "ADDENDUM LISTING RELATED COURT PROCEEDINGS" to AOC-497.2 | 1 | non-conviction, only if the "other court" box is ticked |
| In Forma Pauperis (9*writable) | AOC-026 Motion for Waiver of Costs and Fees + order (Rev. 10-18) | 3 | after the petition loop, if the user wants it |
| 2019 Re-Docket Form (4*writable) | Jefferson District Court re-docket form | 1 | after the loop, if any case is in Jefferson County District Court |
| Sample_Petition (10) | AOC-496.2 sample filled with the user's personal information | 4 | optional preview right after the personal-information screens |

The template names contain the author's typos and spacing (e.g. leading/double spaces in ` Misdemeanor  Conviction`). They are internal
names; the user-visible download **file names** are listed per screen in [../screens.md](../screens.md) (e.g.
`<Your Full Name> -<Case Number>  -Felony-Conviction-petition…`).

## Variants captured (final, fillable documents)

| File prefix | Case type | Answers that differ |
|---|---|---|
| `block1571076__…` | Felony | pardon = Yes, lower-court case = Yes |
| `variant_Felony_no_lower_court` | Felony | pardon = Yes, lower-court case = No |
| `variant_Felony_no_pardon_classD` | Felony | pardon = No, not on the listed-offense list, Class D = Yes, no disqualifying features, single felony. Adds the rehabilitation answers `[V68]`–`[V74]` |
| `variant_Felony_classD_multiple` | Felony | same as above but expunging more than one felony |
| `variant_Felony_listed_single` | Felony | pardon = No, all convictions on the listed-offense list, single felony |
| `variant_Felony_listed_multiple_series` | Felony | listed offenses, more than one felony, from a single incident |
| `variant_Felony_listed_multiple_separate` | Felony | listed offenses, more than one felony, not a single incident (asks rehabilitation questions) |
| `variant_Misd_no_other_court` | Misdemeanor | never in another court |
| `variant_Misd_other_court` | Misdemeanor | was in another court: petition **plus** addendum |
| `variant_Misd_VS275` / `variant_Misd_VS276` | Misdemeanor | conviction voided and sealed under KRS 218A.275 / 218A.276 |
| `variant_Misd_notVoided_CDyes` / `…_CDno` | Misdemeanor | not voided; sentence conditionally discharged yes / no |
| `variant_NC_Acquittal`, `variant_NC_DWP`, `variant_NC_DWOP_Felony`, `variant_NC_DWOP_Misdemeanor`, `variant_NC_Ref_GJ` | Non-conviction | how the case ended (each ticks a different box on AOC-497.2) |
| `variant_NC_other_court` | Non-conviction | case was also in another court: petition **plus** addendum |
| `block1571037__2019_Re-Docket_Form`, `block1571039__In_Forma_Pauperis`, `block1571030__Sample_Petition` | shared | – |

Not every combination of answers was generated (there are thousands). The variants cover every template, and every answer identified (from the screen logic) as changing which template is attached
or which statutory box is ticked on the official form. To check any other combination, take
the attach conditions in [../screens.md](../screens.md) together with the token map.
