# Official blank forms behind the petition app's documents

Checked 2026-11-13. The owner found no downloadable templates in the Afterpattern account (07 §C4), so the original blank forms
were traced to their official sources instead. Every court form the petition app generates is an official Kentucky Court of
Justice (AOC) form, and the blank versions are already mirrored byte-for-byte in `../linked-documents/`.

| App template | Official form | Revision used by the app | Current revision on kycourts.gov (2026-11-13) | Blank PDF in these docs (SHA-256 prefix) |
|---|---|---|---|---|
| Felony Conviction petition (6-23) | AOC-496.3 Application to Vacate and Expunge Felony Conviction | Rev. 6-23 | Rev. 6-23 (same) | `../linked-documents/kycourts.gov/Legal-Forms/Legal Forms/496.3.pdf` (3225f34ea85bb9e4) |
| (same template, pages 4–7) | AOC-496.4 Order | Rev. 6-23 | Rev. 6-23 (same) | `…/Legal Forms/496.4.pdf` (70f9540b2a6ce517) |
| Misdemeanor Conviction, Sample_Petition | AOC-496.2 Petition for Expungement (misdemeanor, violation or traffic) | Rev. 7-16 | Rev. 7-16 (same) | `…/Legal Forms/496.2.pdf` (5d1ca608d94911a3) |
| (same template, pages 3–4) | AOC-496 Expungement Order | Rev. 7-16 | Rev. 7-16 (same) | `…/Legal Forms/496.pdf` (4c4658780c576300) |
| Non_Conviction_Petition | AOC-497.2 Petition to Expunge (non-conviction) | Rev. 7-20 | Rev. 7-20 (same) | `…/Legal Forms/497.2.pdf` (080acd68f99ff84a) |
| (same template, pages 3–4) | AOC-497 Order | Rev. 7-20 | Rev. 7-20 (same) | `…/Legal Forms/497.pdf` (715c00db62e19f07) |
| In Forma Pauperis | AOC-026 Motion for Waiver of Costs and Fees + order | **Rev. 10-18** | **Rev. 10-22 (newer)** | 10-18: `../linked-documents/expungeky.com/2020/11/AOC-026-Rev-10-18-In-Forma-PauperisRE.pdf` (5769b637bed911d9). 10-22: [AOC-026-Rev-10-22-current.pdf](AOC-026-Rev-10-22-current.pdf) (070d21d9283dd9c8), downloaded from https://www.kycourts.gov/Legal-Forms/Legal%20Forms/026.pdf |
| 2019 Re-Docket Form | Jefferson District Court "District Court Expungement Re-Docket Form" (local form, not AOC) | 2018 PDF | Not published online (searched kycourts.gov and the Jefferson Circuit Court Clerk's site) | `../linked-documents/expungeky.com/2021/11/2019-Re-Docket-Form_N_RE.pdf` (669c8437fdb16c97) |
| Addendum-Lower court-Misdemeaor-Conviction, Addendum -Lower CT-Non_Conviction | "Addendum listing related court proceedings": made by the site author, not an official form | – | – | Only the generated samples in `../../04-petition-app/generated-samples/` |

## How the app's PDFs relate to the official blanks

- **Same source files.** The app's generated PDFs have the same page size (US Letter), page count and printed text as the official
  blanks, and the same producer (Adobe InDesign CS5 for AOC-496/496.2). Extracted-text comparison shows only these differences:
  - the official forms' **Print Form / Reset Form** buttons are gone;
  - the official form fields (for example the county drop-down) are replaced by the author's own fields, named as in
    [FIELD-MAP.md](../../04-petition-app/generated-samples/FIELD-MAP.md);
  - the filled values.
- **Field names differ.** The official blanks have their own fields (for example 137 on AOC-496.3 + 496.4) with different names
  from the app's fields (62 on the generated felony petition). Use FIELD-MAP.md for what goes where, and the generated samples
  for exact positions.
- **AOC-026 10-18 → 10-22 changes** (word-level comparison of the two blanks), none of them to the motion or affidavit wording:
  - the revision date;
  - the court website, `www.courts.ky.gov` → `www.kycourts.gov`;
  - the `$0.00` fee lines are pre-printed as `0`;
  - a space in `Telephone: (`;
  - an added "PLAINTIFF/PETITIONER VS. DEFENDANT/RESPONDENT" caption label.

  The owner decided to launch with the forms as they are today (07 §C5), so the rebuild reproduces Rev. 10-18. Adopting 10-22
  is a later, owner-approved change.
