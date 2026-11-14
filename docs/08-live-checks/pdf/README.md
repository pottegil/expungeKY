# Generated PDFs captured live (lawyer = No, two petitions, long agencies text, blank DOB/SSN)

Date: 2026-11-13. Target: petition app 587023 (`kentucky-create-a-petition-1-1`), production, one session in flight at a time,
at least 2.6 s between requests, no 429/5xx. Placeholder tokens only (`[V4]` ...), no feedback screen reached, S74 not reached or
submitted. Each answer path is the recorded path of a sample in `docs/04-petition-app/generated-samples/` with only the changes
named below. Per PDF there are four files: `<name>.pdf`, `<name>.pdf.txt` (`pdftotext -layout`), `<name>.fields.json` (every AcroForm widget:
name, type, page, value or on/off) and `<name>.path.json` (exact answers submitted; entries named REPEAT_LOOP / TERMINATE_LOOP are
`update_type` loop actions, not submissions).

**File name given by the app.** The served block lists `pdfAttachments[].attachmentFilename`; that is the name the app gives the
download (shown below, tokens left as they are). The S3 response only says `content-disposition: attachment`, so the name and the
`.pdf` extension come from the client; I did not observe the browser's save dialog. Files here carry my own short names.
Documents were ready on the first poll (within about 4 s).

Differences below are `fields.json` of the new PDF compared with the same extraction on the sample PDF named in the "versus" column
(old -> new; empty string shown as `(empty)`).

| Capture | Changed vs recorded path | Files (this folder) | File name given by the app | Versus sample |
|---|---|---|---|---|
| A. Misdemeanor, no lawyer | `variant_Misd_no_other_court`; S03 `___ivn_82` false, `___ivn_196` omitted | `A_misd_nolawyer__2writable` | `[V4] -[V87] -Misdemeanor-Conviction-Petition` | `variant_Misd_no_other_court___Misdemeanor__Conviction.pdf` |
| B. Felony, no lawyer | `variant_Felony_no_lower_court`; same S03 change | `B_felony_nolawyer__18writable` | `[V4] -[V22]  -Felony-Conviction-Petition (6-23)` | `variant_Felony_no_lower_court__Felony_Conviction_petition_(6-23).pdf` |
| C. Non-conviction, no lawyer | `variant_NC_Acquittal`; same S03 change | `C_nc_nolawyer__8writable` | `[V4] - [V121] -Non_Conviction_Petition` | `variant_NC_Acquittal__Non_Conviction_Petition.pdf` |
| D2. Second petition (misdemeanor) after a first NC petition | lawyer Yes. First petition = `variant_NC_Acquittal` to S57, S57 Continue, `repeat_loop` (re-enters S04), then `variant_Misd_no_other_court` from S04 with `b` appended to the per-case text answers (S11 `___ivn_87,89,90,92,91,404`; S16 `___ivn_514..519`; S50 `___ivn_158,159`; S64 `___ivn_168`) | `D2_misd_second_petition__2writable` | `[V4] -[V87b] -Misdemeanor-Conviction-Petition` | `variant_Misd_no_other_court___Misdemeanor__Conviction.pdf` |
| D3. Re-docket form after two petitions | D2, then S75 Continue, `terminate_loop`, S59 `___ivn_201` true | `D3_redocket__4writable` | `2019 Re-Docket Form` | `block1571037__2019_Re-Docket_Form.pdf` |
| D4. In Forma Pauperis after two petitions | D3, S67 `___ivn_206` true, S68 `___ivn_406` true (S73 reached, not continued) | `D4_ifp__9writable` | `In Forma Pauperis` | `block1571039__In_Forma_Pauperis.pdf` |
| E1. NC, agencies 260 characters | `variant_NC_Acquittal`; S46 `___ivn_170` = `[V170]` + 254 x `X` (260) | `E1_nc_agencies260__8writable` (petition), `E1_nc_agencies260__16writable` (new addendum) | `[V4] - [V121] -Non_Conviction_Petition`, `[V4] - [V121] -Addendum-Agencies` | `variant_NC_Acquittal__Non_Conviction_Petition.pdf` |
| E2. Misdemeanor, agencies 260 characters | `variant_Misd_no_other_court`; S64 `___ivn_168` = `[V168]` + 254 x `X` (260) | `E2_misd_agencies260__2writable` (petition), `E2_misd_agencies260__17writable` (new addendum) | `[V4] -[V87] -Misdemeanor-Conviction-Petition`, `[V4] - [V87]  - Addendum - Agencies` | `variant_Misd_no_other_court___Misdemeanor__Conviction.pdf` |
| F. Blank DOB and SSN | `variant_Misd_no_other_court` (lawyer Yes); S02 `___ivn_8` and `___ivn_9` omitted (not sent at all; accepted, S02 has no required fields) | `F_misd_blank_dob_ssn__2writable` | `[V4] -[V87] -Misdemeanor-Conviction-Petition` | same as A |
| G. S05 sample petition, no lawyer | manifest path of block 1571030; S03 `___ivn_82` false, `___ivn_196` omitted, `___ivn_599` Yes true | `G_sample_petition_nolawyer__10` | `Sample Petition` | `block1571030__Sample_Petition.pdf` |

## Key observations (differing widgets only)

**A, B, C (lawyer = No).** Exactly two widgets differ in each, nothing else (all other widgets identical; extracted text differs only in these two lines):
- `AttorneyB` (A page 4, B page 3, C page 2): `?ATTORNEY?:` -> (empty). The "ATTORNEY:" label disappears with the value.
- `Attorney_Name_Address_Phone` (same pages): `[V196]` -> (empty).

**G (sample petition).** Flattened, no AcroForm widgets (0 in both). Text diff: the `ATTORNEY:  [V196]` line is gone on both
occurrences (label and value). Everything else identical.

**D2 (second petition).** The petition shows the second case's tokens and the shared personal information; no trace of the first case.
Differing widgets, all old -> new token with `b`: `M_Case_Number` [V87] -> [V87b]; `M_County` [V89]; `M_Division` [V90]; `M_Jail_ID` [V91];
`M_Arrest_Date` [V92]; `M_Addl_Case_Info` [V404]; `M_Charge_1..6` [V514..V519]; `M_Victims` [V158]; `M_Relevant_Information` [V159];
`M_Agencies*t*182674` [V168] -> [V168b]; plus `M_Agencies*t*182678` `6` -> `7` (it holds the character count of the agencies text).
`M_Court` (CIRCUIT) and the personal fields ([V4]..[V12], [V196]) are unchanged. None of the first case's tokens ([V121] ...) appear.

**D3 (re-docket) and D4 (IFP) after two petitions.** 0 differing widgets against the single-petition samples: both forms hold only the
personal information and the attorney (`Full_Name`/`Full_Name*t*182680` [V4], address, phone, DOB, SSN, `Attorney_Name_Address_Phone` [V196]). They carry no case data
from either petition, so "which case" does not arise.

**E1 / E2 (agencies text of 260 characters).** The main petition no longer holds the text. Instead a second document is attached on
the final screen (a new template, "Addendum listing agencies to be notified", global ids 16*writable for NC and 17*writable for
misdemeanor, filename pattern above) that holds the whole 260-character text in `NC_Agencies*t*182706` / `M_Agencies*t*182696`
(length 260; also carries case number, court, county, division and the personal fields; related-case fields empty). In the petition:
- E1 (NC) differences: `NC_Agencies*t*182701` (page 1) and `NC_Agencies*t*182700` (page 4) `[V170]` -> (empty); `See_Addendum*t*182698`, `*182699` (page 4) and `*182702`, `*182703` (page 1) (empty) -> `SEE ADDENDUM`; `Left_Blank*t*182697` (page 4) (empty) -> `INTENTIONALLY LEFT BLANK`.
- E2 (misdemeanor) differences: `M_Agencies*t*182674` [V168] -> (empty); `M_Agencies*t*182678` `6` -> (empty); `See_Addendum*t*182676`, `*182677` (page 2), `*182723`, `*182724` (page 4) (empty) -> `SEE ADDENDUM`; `Left_Blank*t*182672`, `*182673` (page 4), `*182675` (page 2) (empty) -> `INTENTIONALLY LEFT BLANK`.
So the overflow is a real mechanism on the printed form. The threshold (250 or another value) was not probed: only 260 characters here and a short text
([V170]/[V168]) in the samples.

**F (blank DOB and SSN).** Only `DOB` [V8] -> (empty) and `SSN` [V9] -> (empty) differ (page 3); the lines "Defendant's Birthdate" and "SSN" print as
empty blanks, nothing else changes. These fields are still fillable text widgets (the type is unchanged).

## Budget and errors

8 sessions of 9; 171 requests counted by my script (new, submissions, GET polls, 12 S3 PDF downloads); no browser-pane loads. No 429, no 5xx, no failed submission,
no retries. Documents were `completed` at the first poll in every case. Not captured: nothing from the list is missing; not probed are the
exact overflow threshold and whether the browser adds anything to the file name. Raw request/response logs are in the scratchpad only.

## Agencies addendum (follow-up, same day)

Capture H: `variant_Felony_no_lower_court` (lawyer Yes) with S32 `___ivn_187` = `[V187]` + X to 260 characters, S41 `___ivn_638` Yes ticked
(preview box). Served: S52 preview (block 1571072), acknowledgement `___ivn_644` true, then S53 (1571076). Files:
`H1_felony_preview__18` / `__13` (non-writable preview petition and addendum, `H1_felony_preview.path.json` logic) and
`H2_felony_agencies260__18writable` / `__13writable` (final). Session 9 of the run, 23 more requests (194 requests in total, 9 sessions, no errors).

**Felony petition widgets vs `variant_Felony_no_lower_court` (10 differing of 62):** `F_Agencies*t*182709` (page 7) and
`F_Agencies*t*182710` (page 2) `[V187]` -> (empty); `See_Addendum*t*182713`, `*182714` (page 2), `*182717`, `*182718` (page 7) (empty) -> `SEE ADDENDUM`;
`Left_Blank*t*182711`, `*182712` (page 2), `*182715`, `*182716` (page 7) (empty) -> `INTENTIONALLY LEFT BLANK`. Same mechanism as E1/E2.

**The three attachment entries** (full blocks in `block_S53_overflow.json`, `block_S57_overflow.json`, `block_S75_overflow.json`, each with the attachment-condition
variable definition; the preview block is `block_S52_preview_overflow.json`):

| Screen | templateName | templateId | globalTemplateId | condition variable | filename pattern | writable |
|---|---|---|---|---|---|---|
| S53 | `Addendum-Agencies-Felony-Conviction` | 30928 | `13*writable` (preview `13`) | `___ivn_4b31c9195fd84cb8919ad38d0c7768a1` | `[V4] -[V22] adendum-Agencies` (sic) | yes (preview: no, filename `Addendum-Agencies`) |
| S57 | `Addendum-Agencies-Non-Conviction` | 30932 | `16*writable` | `___ivn_aa66626cbe8940e4bb24be3dc15133be` | `[V4] - [V121] -Addendum-Agencies` | yes |
| S75 | `Addendum- Agencies-Misdemeaor-Conviction` (sic) | 30936 | `17*writable` | `___ivn_b939362f13f54e159d1bc6e04f98afcb` | `[V4] - [V87]  - Addendum - Agencies` | yes |

All three: `attachConditionally: true`, `scope: "14"`, `kind: "pdf"`; order/runtimeOrder null or "" (see the block files for the exact values). The main petition entry has no condition.

**Preview behaviour.** The felony preview screen S52 also attaches the agencies addendum when the text is long, as a non-writable (flattened,
0 widgets) template: `18` (petition) and `13` (addendum) with plain filenames `Felony Conviction petition (6-23)` and `Addendum-Agencies`. The preview
addendum shows the full 260-character text and the same caption. Preview petition: flattened, same as the existing sample (0 widgets). S41's
preview box does exist and was ticked. The preview of NC and misdemeanor was not captured.

**Threshold.** In each state's `variables.definitions` the condition variable is two expressions: `string_length(<agencies variable>)` linked with
`number_greater_or_equal` to the constant `250` (agencies variables `___ivn_187` felony, `___ivn_170` non-conviction, `___ivn_168` misdemeanor). So the addendum is attached when the
character length is >= 250. This is the definition as served, not a boundary test (249/250 not tried).

**Addendum widgets** (from the `.fields.json` files; the layout is one page; the text is static except for these fields):
- Felony `13writable`: `F_Case_Number` [V22], `F_Court` CIRCUIT (S09 choice), `F_County` [V33], `F_Division` [V34], `F_Addl_Info_case` [V78], `F_Agencies*t*182679` (the full agencies text),
  `Personal_Information` [V12], `Full_Name` [V4], `Street_Address` [V5], `City__State__Zip_Code` [V6], `Phone_Number` [V7], `DOB` [V8], `SSN` [V9];
  `F_Lower_Ct_Label` and `F_Lower_Ct_Case_No` empty here (no lower-court case in this path).
- Non-conviction `16writable`: `NC_Case_No` [V121], `NC_Court` DISTRICT, `NC_County` [V123], `NC_Division` [V124], `NC_Agencies*t*182706` (full text), `Personal_Information` [V12], `Full_Name` [V4], `Street_Address` [V5],
  `City__State__Zip_Code` [V6], `Phone_Number` [V7], `DOB` [V8], `SSN` [V9]; `NC_Related_Case_Label`, `NC_other_Ct_Case_No` empty.
- Misdemeanor `17writable`: `M_Case_Number` [V87], `M_Court` CIRCUIT, `M_County` [V89], `M_Division` [V90], `M_Agencies*t*182696` (full text), `Full_Name` [V4], `Street_Address` [V5], `City__State__Zip_Code` [V6],
  `Phone_Number` [V7], `DOB` [V8], `SSN` [V9]; `M_Related_Case _Label`, `M_Other_Ct_No*t*182737` empty. No lawyer widget in any of the three.
Titles: felony "ADDENDUM TO FELONY APPLICATION - LISTING AGENCIES" (AOC-496.3 addendum, Doc. Code AFEX), non-conviction and misdemeanor "ADDENDUM LISTING AGENCIES TO BE NOTIFIED" (AOC-497.2 PEXA / AOC-496.2 PEXC).
