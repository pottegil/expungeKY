# Official-form mapping: non-conviction flow (AOC-497.2 petition + AOC-497 order)

Forms: `P.` = AOC-497.2 Petition for Expungement (acquittal, dismissal, failure to indict), Rev. 7-20; `O.` = AOC-497 Expungement Order, Rev. 7-20.
Widget numbers follow the legends (`497.2.legend.md`, `497.legend.md`). Variable ids: `NC.*` are the constants of `src/pdf/petition/mapping.ts`
(NC_Court `___ivn_485`, NC_Case_No `___ivn_121`, NC_County `___ivn_123`, NC_Division `___ivn_124`, NC_Addition_Info `___ivn_131`, NC_jail_ID `___ivn_138`,
NC_Arrest_Date `___ivn_139`, NC_Agencies `___ivn_170`, NC_Charge_1..6 `___ivn_521..526`); global personal answers are `P.FULL_NAME` `___ivn_4`, `P.STREET` `___ivn_5`,
`P.CITY` `___ivn_6` ("Your City, State, Zip Code"), `P.PHONE` `___ivn_7`, `P.DOB` `___ivn_8`, `P.SSN` `___ivn_9`.

## Conditions used in the table

| Name | Meaning |
|---|---|
| `ACQ` | NC_Type_of_Resolution (`___ivn_261`) = Acquittal AND `shortcut(NC.A_60D_T)` (acquittal on/before 14 July 2020, or after it and user chose "No, I want to proceed" at S45). The type test is added so a stale answer from a path the user left cannot tick the box. |
| `DWP` | NC_Type_of_Resolution = DWP AND NC_DWP_60D_T shortcut (`NC.DWP_60D_T`: before/on 14 July 2020 = No, or "60 days passed" = Yes). Plea-deal question (`___ivn_464`) must be "No." to get here. |
| `DWOP_F` | Type = DWOP AND NC_DWOP_F_or_M? (`___ivn_284`) = Felony AND NC_DWOP_F_3_Yr? (`___ivn_288`) = Yes. |
| `DWOP_M` | Type = DWOP AND NC_DWOP_F_or_M? = Misdemeanor AND NC_DWOP_M_1 (`___ivn_290`) = Yes. |
| `GJ` | Type = Ref_GJ AND NC_GJ_6_Mo_Ago? (`___ivn_292`) = Yes. |
| `OVERFLOW` | shortcut `___ivn_aa66626cbe8940e4bb24be3dc15133be` = `OVERFLOW.nonConviction` (NC_Agencies 250 characters or more). |

(All five ground conditions are exclusive in the interview: one resolution type per petition. The "NC_Deferred" answer ends the app at S37 and produces no petition.)

## Decided 2026-12-30

- M-7: charges fill the left column (1-3), then the right (4-6), as on every form.
- Kept as built: NC-1 the judge's findings boxes blank; NC-2 SEE ADDENDUM at 250+ characters on both forms; NC-3 a phone that cannot be split goes whole into the number box; NC-4 answers with no field are not printed; NC-5 county matched ignoring case, spacing and a trailing "County"/"Co.", else the typed text.

## 1. Mapping table

| # | Field (full name) | Page | What the form asks here | Rule | Old-mapping field | Conf. |
|---|---|---|---|---|---|---|
| 1 | P.Court | 1 | Court (District/Circuit) in header | answer(`___ivn_485`, item) (stored value DISTRICT / CIRCUIT as old printed) | NC_Court | high |
| 2 | P.County (dropdown) | 1 | County of the court | choice(`___ivn_123`, item, county): match free text to option display name, case-insensitive, ignoring a trailing "County"; no match leaves it unselected | NC_County (text) | high |
| 3 | P.Division | 1 | Division of the court | answer(`___ivn_124`, item) | NC_Division | high |
| 4 | P.NAME | 1 | Defendant's name | answer(`___ivn_4`, global) | Full_Name | high |
| 5 | P.ADDRESS | 1 | Defendant's street address | answer(`___ivn_5`, global) | Street_Address | high |
| 6 | P.address2 | 1 | Address second line | answer(`___ivn_6`, global) (city, state, zip as typed) | City__State__Zip_Code | high |
| 7 | P.area | 1 | Phone area code | part(`___ivn_7`, global, areaCode): the 3 digits of a 10-digit number (drop leading 1); if fewer than 10 digits, blank | new (old had one phone field) | medium |
| 8 | P.phone number | 1 | Phone number | part(`___ivn_7`, global, phoneRest): remaining 7 digits formatted `555-1234`; if the answer cannot be split, whole answer as typed | Phone_Number | medium |
| 9 | P.Jail ID Number | 1 | Jail ID (optional) | answer(`___ivn_138`, item) | NC_jail_ID | high |
| 10 | P.Defendants Birthdate | 1 | Defendant's birthdate | answer(`___ivn_8`, global) | DOB | high |
| 11 | P.Defendants SSN | 1 | Defendant's SSN | answer(`___ivn_9`, global) | SSN | high |
| 12 | P.ViolationArrest Date | 1 | Violation/arrest date | answer(`___ivn_139`, item) | NC_Arrest_Date | high |
| 13 | P.CHARGE | 1 | Charge, left column row 1 | answer(`___ivn_521`, item) | NC_Charge_1 | high |
| 14 | P.CHARGE_2 | 1 | Charge, right column row 1 | answer(`___ivn_524`, item) | NC_Charge_4 | high |
| 15 | P.CHARGE_3 | 1 | Charge, left column row 2 | answer(`___ivn_522`, item) | NC_Charge_2 | high |
| 16 | P.CHARGE_4 | 1 | Charge, right column row 2 | answer(`___ivn_525`, item) | NC_Charge_5 | high |
| 17 | P.CHARGE_5 | 1 | Charge, left column row 3 | answer(`___ivn_523`, item) | NC_Charge_3 | high |
| 18 | P.CHARGE_6 | 1 | Charge, right column row 3 | answer(`___ivn_526`, item) | NC_Charge_6 | high |
| 19 | P.check acquitted charges | 1 | Acquitted 60+ days ago, not expunged | check(when `ACQ`) | NC_A_60D_T is true*t*182690 | high |
| 20 | P.check chgs dismissed | 1 | Dismissed with prejudice 60+ days ago, no plea | check(when `DWP`) | NC_DWP_60D_T is true | high |
| 21 | P.check dismissed without | 1 | Felony dismissed without prejudice 3+ years ago | check(when `DWOP_F`) | NC_DWOP_F_3_Yr? is true | high |
| 22 | P.check felony chg | 1 | Misdemeanor dismissed without prejudice 1+ year ago (name is misleading) | check(when `DWOP_M`) | NC_DWOP_M_1 is true | high |
| 23 | P.check no current chg | 1 | Felony not indicted, 6 months since District Court decision | check(when `GJ`) | NC_GJ_6_Mo_Ago? is true | high |
| 24 | P.multiple agencies | 1 | Agencies and addresses holding records | answer(`___ivn_170`, item, when NOT `OVERFLOW`); constant("SEE ADDENDUM", when `OVERFLOW`; constants.json `See_Addendum*t*182698`) | NC_Agencies*t*182700/182701, See_Addendum*t*182698/9/2/3 | medium |
| 25 | P.Case  No (page 1) | 1 | Case number (header) | answer(`___ivn_121`, item) | NC_Case_No | high |
| 26 | P.Case  No (page 2) | 2 | Case number (header) | answer(`___ivn_121`, item); same field name as #25, so one value fills both widgets | NC_Case_No | high |
| 27 | P.Print | 2 | Print button | blank(notAsked) (button, no value) | none | high |
| 28 | P.Reset | 2 | Reset button | blank(notAsked) (button, no value) | none | high |
| 29 | P.signature date | 2 | Date signed (month and day) | blank(user) | none (old left blank) | high |
| 30 | P.signature year | 2 | Year signed (after printed "2") | blank(user) | none | high |
| 1 | O.Case No | 1 | Case number (header) | answer(`___ivn_121`, item) | NC_Case_No | high |
| 2 | O.Court | 1 | Court | answer(`___ivn_485`, item) | NC_Court | high |
| 3 | O.County dropdown | 1 | County | choice(`___ivn_123`, item, county) as #2 | NC_County | high |
| 4 | O.Division | 1 | Division | answer(`___ivn_124`, item) | NC_Division | high |
| 5 | O.NAME | 1 | Defendant's name | answer(`___ivn_4`, global) | Full_Name | high |
| 6 | O.ADDRESS | 1 | Street address | answer(`___ivn_5`, global) | Street_Address | high |
| 7 | O.address2 | 1 | Address second line | answer(`___ivn_6`, global) | City__State__Zip_Code | high |
| 8 | O.area code | 1 | Phone area code | part(`___ivn_7`, global, areaCode) as #7 | new | medium |
| 9 | O.phone number | 1 | Phone number | part(`___ivn_7`, global, phoneRest) as #8 | Phone_Number | medium |
| 10 | O.Jail ID Number | 1 | Jail ID | answer(`___ivn_138`, item) | NC_jail_ID | high |
| 11 | O.Defendants Birthdate | 1 | Birthdate | answer(`___ivn_8`, global) | DOB | high |
| 12 | O.ssn | 1 | SSN | answer(`___ivn_9`, global) | SSN | high |
| 13 | O.ViolationArrest Date | 1 | Violation/arrest date | answer(`___ivn_139`, item) | NC_Arrest_Date | high |
| 14 | O.check sixty days | 1 | Finding: acquitted 60+ days, not expunged | blank(court) | order-page NC_A_60D_T is true*t*182695/182728 (never ticked) | medium |
| 15 | O.check sixty  before filing | 1 | Finding: dismissed with prejudice 60+ days | blank(court) | NC_DWP_60D_T ...*t*182694/182729 (never ticked) | medium |
| 16 | O.check five years | 1 | Finding: felony dismissed w/o prejudice 3+ years (name misleading) | blank(court) | NC_DWOP_F_3_Yr? ...*t*182693/182730 (never ticked) | medium |
| 17 | O.CHARGE | 1 | Charge, left column row 1 | answer(`___ivn_521`, item) | NC_Charge_1 | high |
| 18 | O.CHARGE_2 | 1 | Charge, right column row 1 | answer(`___ivn_524`, item) | NC_Charge_4 | high |
| 19 | O.CHARGE_3 | 1 | Charge, left column row 2 | answer(`___ivn_522`, item) | NC_Charge_2 | high |
| 20 | O.CHARGE_4 | 1 | Charge, right column row 2 | answer(`___ivn_525`, item) | NC_Charge_5 | high |
| 21 | O.CHARGE_5 | 1 | Charge, left column row 3 | answer(`___ivn_523`, item) | NC_Charge_3 | high |
| 22 | O.CHARGE_6 | 1 | Charge, right column row 3 | answer(`___ivn_526`, item) | NC_Charge_6 | high |
| 23 | O.check not current charges | 1 | "2. Other" findings box (name misleading) | blank(court) | new | high |
| 24 | O.other charges | 1 | "Other" findings text (five lines) | blank(court) | new | high |
| 25 | O.requiring expungement | 2 | Agencies ordered to expunge and certify | answer(`___ivn_170`, item, when NOT `OVERFLOW`); constant("SEE ADDENDUM", when `OVERFLOW`; `See_Addendum*t*182698`) | NC_Agencies*t* (old order page) | medium |
| 26 | O.2_2 | 2 | Date of order (month and day) | blank(court) | none | high |
| 27 | O.undefined_2 | 2 | Year of order | blank(court) | none | high |
| 28 | O.Print | 2 | Print button | blank(notAsked) (button) | none | high |
| 29 | O.Reset | 2 | Reset button | blank(notAsked) (button) | none | high |
| 30 | O.check offenses listed | 1 | Finding: misdemeanor dismissed w/o prejudice 1+ year (name misleading) | blank(court) | NC_DWOP_M_1 ...*t*182692/182731 (never ticked) | medium |
| 31 | O.check denied=Yes | 2 | "1. The Petition is DENIED" | blank(court) | none | high |
| 32 | O.check denied=No | 2 | "2. The Petition is GRANTED" | blank(court) | none | high |
| 33 | O.check felony chg | 1 | Finding: felony not indicted, 6 months elapsed (name misleading) | blank(court) | NC_GJ_6_Mo_Ago? ...*t*182691/182732 (never ticked) | medium |

Position check used for the checkbox names (misleading in the PDF): on both forms the five findings/grounds run top to bottom
acquittal, dismissed with prejudice, felony dismissed without prejudice, misdemeanor dismissed without prejudice, failure to indict.
P.19-23 and O.14, 15, 16, 30, 33 are in that order by their y-coordinates. O.31 sits on the DENIED line (y 681) and O.32 on the GRANTED line (y 658); the two widgets are one radio-style group (`check denied`, on-states Yes / No).

Order of the six charges: the old template filled the left column with charges 1 to 3 and the right with 4 to 6 (visible in `variant_NC_*.pdf.txt`); kept, so rows 14/16/18 take charges 4, 5, 6.

Counts: 63 widgets = 46 filled by a rule, 11 blank(court) (incl. 5 findings boxes, 'Other' box and text, order date, granted/denied states), 2 blank(user), 4 buttons (P.27, P.28, O.28, O.29). Low confidence: 0; medium: 11 rows.

## 2. Differences from the old output

- The old template had no phone area split; the official form has separate area code and number boxes, so the single "Your Phone Number" answer must be parsed (new logic, #7-9, O.8-9).
- Old petition printed the defendant's name again on the notary line ("Subscribed and sworn to before me by [V4]") and a lawyer line (`?ATTORNEY?:` with the lawyer's name/address/phone). The official 497.2 has no field for either; both disappear.
- Old template printed Personal_Information (`___ivn_12`) and NC_Addition_Info (`___ivn_131`) near the name and Jail ID. The official forms have no field for either (see section 3).
- Old agencies answer went into two lines of the template (NC_Agencies*t*182700 and 182701), with "SEE ADDENDUM" on four lines and "INTENTIONALLY LEFT BLANK" on others when 250+ characters. The official petition and order each have ONE multi-line box, so one answer or one "SEE ADDENDUM". The old `Left_Blank*t*...` lines have no counterpart.
- Old "Related Case No." label with the other-court case number appeared on the petition page. The official form has nowhere for it; the other-court information lives only in the separate "Addendum - Lower CT - Non Conviction" document.
- The old grounds boxes existed twice on the petition (two widgets per ground) plus four order-page duplicates per ground; the official forms have one widget per ground on each page. Order-page boxes stay unticked as before (the Court's findings).
- Old County was free text. The official County is a 121-option dropdown (export code + display name), so the typed county must be matched to an option.
- The old order's granted/denied decision does not exist as a field in the old output; official O.31/O.32 stay blank for the judge.
- Official checkbox names are misleading (e.g. P.`check felony chg` is the misdemeanor ground, O.`check offenses listed` is the misdemeanor finding, O.`check not current charges` is the "Other" box). Mapping is by position and printed text, not by name. Do not map by the old name patterns.
- Order page 1 now carries the full caption and the charges (repeating the petition), as the old order did.

## 3. Answers with no place on the official form

- Personal_Information `___ivn_12` ("Any additional Information ... prior names, maiden name, etc.").
- NC_Addition_Info `___ivn_131` ("any other information that would help identify the Defendant").
- Lawyer: "Do you have a lawyer?" `___ivn_82` and Attorney_Name_Address_Phone `___ivn_196` (neither form has an attorney block).
- Other court: NC_In_other_Court? `___ivn_e99c07d2e8c44e16ba8128c1f0299462`, NC_other_Ct_Case_No and NC_Other_Chg_1..6 (only on the separate addendum document).
- All gating answers (plea deal `___ivn_464`, pending charges `___ivn_548`, "after 14 July 2020" questions, "60 days / 3 years / 1 year / 6 months passed", "stop and check?") only decide which ground box is ticked or whether the petition is produced; they are not printed.
- The interview allows one resolution type per petition, while the form says "check all that apply". A user whose single case ended in several ways must file separate petitions or tick extra boxes by hand.
- Full phone number when it cannot be split into area code and number (printed whole in the number box only; area code blank).

## 4. Questions for the owner

All answered on 2026-12-30 (see "Decided 2026-12-30" above and `decisions/12-decisions-2026-12-30.md`); kept as asked.

1. **Order (AOC-497), "FINDINGS OF FACT" item 1 (five check boxes: acquitted / dismissed with prejudice / dismissed without prejudice felony / misdemeanor / not indicted) and item 2 "Other".** The interview answers already tell us which one applies. Should the order come out with the matching finding box ticked as a proposed order for the judge, or stay completely blank for the judge? Assumed: left blank (the Court "FINDS", and the old output never ticked them). If ticked, the same conditions as the petition boxes (P.19-23) would be used.
2. **Petition (AOC-497.2) "LIST AGENCIES AND ADDRESSES HERE" box and Order (AOC-497) item 2.c agencies box.** The interview (agencies question, up to 600 characters) says answers over 300 characters go to an attached addendum; the old rule switches at 250 characters and prints "SEE ADDENDUM" instead of the list. The official boxes are one large field each. Options: (a) keep the 250-character switch and "SEE ADDENDUM" on both forms; (b) always print the full list in the box and attach the addendum only when it would not fit. Assumed (a).
3. **Petition and Order, "Phone number" (area code box plus number box).** The interview asks one free-text "Your Phone Number" (up to 15 characters). We will split ten digits into area code and the remaining seven. If the user typed something we cannot split (for example only seven digits), should the whole text go into the number box with the area code blank (assumed), or leave both boxes blank?
4. **Interview answers with no field on the official forms:** "Any additional Information that would be helpful in identifying you (prior names, maiden name)" (screen S02), "Is there any other information that would help identify the Defendant's case?" (S10), and the lawyer's name, address and phone (S03). They will no longer appear on the filing. Is that acceptable? Alternatives: tell the user on the download screen to add them by hand, or print them on the separate addendum. Assumed: omitted. (This needs wording approval in `owner-approvals.md` if any notice is added.)
5. **Petition (AOC-497.2) County box and Order (AOC-497) County box (a list of Kentucky counties).** The interview asks the county as free text. If what the user types does not match any county in the list (for example a misspelling), should the box stay empty (assumed) or should we ask the user to pick from a list? Asking would change the interview, so tell us if you want that.
