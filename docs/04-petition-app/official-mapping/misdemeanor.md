# Official forms mapping: misdemeanor flow (AOC-496.2 Petition `P.` + AOC-496 Order `O.`)

Sources: overlay renders and legends of `496.2` and `496`; `src/pdf/petition/mapping.ts` (old rules); `variables.md` / `screens.md`; recorded paths and old output text.
Variable names as in mapping.ts: `P.*` personal (global), `M.*` misdemeanor loop (item), `V.*` engine ids, `OVERFLOW.misdemeanor` = agencies answer of 250+ characters.
Shorthand used below:
- `NO_SEX` = M_SEX_OFF (___ivn_368) is No; `NO_5YR` = M_5YR (___ivn_369) is No; `NO_PEND` = M_PEND_CHG (___ivn_372) is No; `NO_ENH` = M_ENHANC (___ivn_370) is No OR M_ENHANC_PASS (___ivn_376) is Yes.
- `VS275` = `V.M_VOID_SEAL` yes AND `V.M_VS_STATUTE` = "275"; `VS276` likewise "276"; `FIVE` = `V.M_FINIS_SENT_5YRS` (___ivn_2f1a...) is Yes.
- Trap in the field names: on both forms the field called `Case.Division` is the COURT box (CIRCUIT/DISTRICT); the DIVISION box is `Court Division` (P.) / `Text1` (O.).
- `Text11`, `Text12` and P.`Text1` are READ-ONLY printed labels (default value "County" / "LIST AGENCIES AND ADDRESSES HERE:"): never written.

## Decided 2026-12-30

- M-7 (changed): charges go down the left column, then down the right: Charge1, Charge3, Charge5 get charges 1-3; Charge2, Charge4, Charge6 get charges 4-6 (rows 17-22 of both tables).
- M-5 (more forgiving): "City, State Zip" is also split without a comma when it ends in a listed state (two-letter code or full name) and a ZIP; otherwise the whole answer goes in the city box, shrunk to fit, never cut.
- Kept as built: M-1 judge's findings boxes blank; M-2 SEE ADDENDUM at 250+ characters; M-3 the related case number only on the "related court proceedings" addendum; M-4 phone as typed; M-6 county matched ignoring case, spacing and a trailing "County"/"Co.", else the typed text; M-8 conditional discharge ticks the same first box of item 6, no added wording.
- X-6: the sample petition (screen S05) is this form and order, flattened, with the personal information only.

## 1. Table

| # | Field | Page | Form asks | Rule | Old-mapping field | Conf. |
|---|---|---|---|---|---|---|
| 1 | P.Case.Division | 1 | Court (header box) | answer(M.COURT, item) ("CIRCUIT"/"DISTRICT" as stored) | M_Court (a constant per choice) | high |
| 2 | P.Case.County | 1 | County (header) | choice(M.COUNTY, item, county) | M_County | medium |
| 3 | P.Case.County | 2 | County (page 2 header) | choice(M.COUNTY, item, county) | M_County | medium |
| 4 | P.Case.CaseNum | 1 | Case No. | answer(M.CASE_NUMBER, item) | M_Case_Number | high |
| 5 | P.Case.CaseNum | 2 | Case No. (page 2 header) | answer(M.CASE_NUMBER, item) | M_Case_Number | high |
| 6 | P.Court Division | 1 | Division (header) | answer(M.DIVISION, item) | M_Division | high |
| 7 | P.Def.Name.Company | 1 | Defendant name | answer(P.FULL_NAME, global) | Full_Name | high |
| 8 | P.Def.Address.Line1 | 1 | Address, street line | answer(P.STREET, global) | Street_Address | high |
| 9 | P.Def.Address.City | 1 | Address, city (max 20 chars) | part(P.CITY, global, city): city text before the state/zip, cut to 20 characters | City__State__Zip_Code (whole answer in one box) | medium |
| 10 | P.Def.Address.State | 1 | Address, state dropdown | part(P.CITY, global, stateCode) matched to the dropdown; no match -> leave " " | same | medium |
| 11 | P.Def.Address.Zip | 1 | Address, ZIP (max 5 chars) | part(P.CITY, global, zip): first 5 digits (drop +4) | same | medium |
| 12 | P.Def.PhoneNo | 1 | Phone number (form prints "( )" above) | answer(P.PHONE, global) | Phone_Number | medium |
| 13 | P.Def.Info.JailId | 1 | Jail ID number (optional) | answer(M.JAIL_ID, item) | M_Jail_ID | high |
| 14 | P.Def.VitalStats.DOB | 1 | Defendant's birthdate | answer(P.DOB, global) (may be blank) | DOB | high |
| 15 | P.Def.VitalStats.SSN | 1 | Defendant's SSN | answer(P.SSN, global) (may be blank) | SSN | high |
| 16 | P.Charge.violation.date | 1 | Violation/Arrest date | answer(M.ARREST_DATE, item) | M_Arrest_Date | high |
| 17 | P.Charge1 | 1 | CHARGE, row 1 left | answer(M.CHARGES[0], item) | M_Charge_1 | high |
| 18 | P.Charge2 | 1 | CHARGE, row 1 right | answer(M.CHARGES[3], item) | M_Charge_4 | high |
| 19 | P.Charge3 | 1 | CHARGE, row 2 left | answer(M.CHARGES[1], item) | M_Charge_2 | high |
| 20 | P.Charge4 | 1 | CHARGE, row 2 right | answer(M.CHARGES[4], item) | M_Charge_5 | high |
| 21 | P.Charge5 | 1 | CHARGE, row 3 left | answer(M.CHARGES[2], item) | M_Charge_3 | high |
| 22 | P.Charge6 | 1 | CHARGE, row 3 right | answer(M.CHARGES[5], item) | M_Charge_6 | high |
| 23 | P.Victims.List | 1 | Item 7: victims' names and addresses | answer(M.VICTIMS, item) | M_Victims | high |
| 24 | P.Text11 (widget 1) | 1 | Read-only label beside "Victims" | blank(notAsked) | new | high |
| 25 | P.Text11 (widget 2) | 1 | Read-only label beside "Persons with relevant information" | blank(notAsked) | new | high |
| 26 | P.Text11 (widget 3) | 1 | Read-only strip beside that label | blank(notAsked) | new | high |
| 27 | P.PWRI.List | 1 | Item 7: persons with relevant information | answer(M.RELEVANT_INFO, item) | M_Relevant_Information | high |
| 28 | P.Text12 | 2 | Read-only label "County" | blank(notAsked) | new | high |
| 29 | P.Agencies | 2 | Agencies and addresses to expunge records | answer(M.AGENCIES, item, when NOT OVERFLOW.misdemeanor); constant("SEE ADDENDUM", when OVERFLOW.misdemeanor), source constants.json `See_Addendum*t*182676` | M_Agencies*t*182674 (and the count field *t*182678) | medium |
| 30 | P.Check Box19 | 1 | Item 6: 5 years after sentence/probation | check(when FIVE) | M_Finis_Sent_5Yrs is true*t*182681 | high |
| 31 | P.Check Box20 | 1 | Item 6: 1st possession conviction voided, KRS 218A.275(8) | check(when VS275) | M_Void&Sael is true*t*182682 | high |
| 32 | P.Check Box21 | 1 | Item 6: marijuana/synthetic/salvia voided, KRS 218A.276(8) | check(when VS276) | M_Void&Sael is true*t*182683 | high |
| 33 | P.Print | 2 | Print Form button | blank(notAsked) | new | high |
| 34 | P.Reset | 2 | Reset Form button | blank(notAsked) | new | high |
| 35 | P.Text1 | 2 | Read-only "LIST AGENCIES AND ADDRESSES HERE:" | blank(notAsked) | new | high |
| 1 | O.Case.Division | 1 | Court (header) | answer(M.COURT, item) | M_Court | high |
| 2 | O.Case.County | 1 | County (header) | choice(M.COUNTY, item, county) | M_County | medium |
| 3 | O.Case.County | 2 | County (page 2 header) | choice(M.COUNTY, item, county) | M_County | medium |
| 4 | O.Case.CaseNum | 1 | Case No. | answer(M.CASE_NUMBER, item) | M_Case_Number | high |
| 5 | O.Case.CaseNum | 2 | Case No. (page 2) | answer(M.CASE_NUMBER, item) | M_Case_Number | high |
| 6 | O.Def.Name.Company | 1 | Defendant name | answer(P.FULL_NAME, global) | Full_Name | high |
| 7 | O.Def.Address.Line1 | 1 | Address, street line | answer(P.STREET, global) | Street_Address | high |
| 8 | O.Def.Address.City | 1 | Address, city | part(P.CITY, global, city), 20 chars | City__State__Zip_Code | medium |
| 9 | O.Def.Address.State | 1 | Address, state dropdown | part(P.CITY, global, stateCode) | same | medium |
| 10 | O.Def.Address.Zip | 1 | Address, ZIP | part(P.CITY, global, zip), 5 digits | same | medium |
| 11 | O.Def.PhoneNo | 1 | Phone number | answer(P.PHONE, global) | Phone_Number | medium |
| 12 | O.Def.Info.JailId | 1 | Jail ID number (optional) | answer(M.JAIL_ID, item) | M_Jail_ID | high |
| 13 | O.Def.VitalStats.DOB | 1 | Defendant's birthdate | answer(P.DOB, global) | DOB | high |
| 14 | O.Def.VitalStats.SSN | 1 | Defendant's SSN | answer(P.SSN, global) | SSN | high |
| 15 | O.Text1 | 1 | Division (header) | answer(M.DIVISION, item) | M_Division | high |
| 16 | O.Charge.violation.date | 1 | Arrest date | answer(M.ARREST_DATE, item) | M_Arrest_Date | high |
| 17 | O.Charge1 | 1 | Finding 1: CHARGE row 1 left | answer(M.CHARGES[0], item) | M_Charge_1 | high |
| 18 | O.Charge2 | 1 | Finding 1: CHARGE row 1 right | answer(M.CHARGES[3], item) | M_Charge_4 | high |
| 19 | O.Charge3 | 1 | Finding 1: CHARGE row 2 left | answer(M.CHARGES[1], item) | M_Charge_2 | high |
| 20 | O.Charge4 | 1 | Finding 1: CHARGE row 2 right | answer(M.CHARGES[4], item) | M_Charge_5 | high |
| 21 | O.Charge5 | 1 | Finding 1: CHARGE row 3 left | answer(M.CHARGES[2], item) | M_Charge_3 | high |
| 22 | O.Charge6 | 1 | Finding 1: CHARGE row 3 right | answer(M.CHARGES[5], item) | M_Charge_6 | high |
| 23 | O.Check Box2 | 1 | Finding 2: not a sex offense / against a child | blank(court) (alternative: check(NO_SEX)) | M_Sex_Off is false*t*182686 (never ticked) | low |
| 24 | O.Check Box3 | 1 | Finding 3: no felony/misdemeanor conviction in 5 years | blank(court) (alternative: check(NO_5YR)) | M_5yr is false*t*182687 (never ticked) | low |
| 25 | O.Check Box4 | 1 | Finding 4: no proceeding pending | blank(court) (alternative: check(NO_PEND)) | M_Pend_Chg is false*t*182688 (never ticked) | low |
| 26 | O.Check Box5 | 1 | Finding 5: not subject to enhancement / time expired | blank(court) (alternative: check(NO_ENH)) | M_Enhanc is false*t*182685 + M_Enhanc_Pass is true*t*182689 (never ticked; the old order had two boxes here) | low |
| 27 | O.Check Box6 | 1 | Finding 6: filed 5+ years after sentence/probation | blank(court) (alternative: check(FIVE)) | probably unnamed `*t*182725` (never ticked) | low |
| 28 | O.Check Box7 | 1 | Finding 6: 1st conviction, KRS 218A.275(8) | blank(court) (alternative: check(VS275)) | probably `*t*182726` | low |
| 29 | O.Check Box8 | 1 | Finding 6: marijuana etc., KRS 218A.276(8) | blank(court) (alternative: check(VS276)) | probably `*t*182727` | low |
| 30 | O.Other | 1 | Finding 7: "Other" (judge's own findings) | blank(court) | new | high |
| 31 | O.Text12 | 2 | Read-only label "County" | blank(notAsked) | new | high |
| 32 | O.Check Box9 =OEXD | 2 | Order 1: petition DENIED | blank(court) | new | high |
| 33 | O.Check Box9 =OEXG | 2 | Order 2: petition GRANTED | blank(court) | new | high |
| 34 | O.Agencies | 2 | Order 2b: agencies ordered to expunge | answer(M.AGENCIES, item, when NOT OVERFLOW.misdemeanor); constant("SEE ADDENDUM", when OVERFLOW.misdemeanor), source `See_Addendum*t*182723/182724` | M_Agencies (order page) | medium |
| 35 | O.Print | 2 | Print Form button | blank(notAsked) | new | high |
| 36 | O.Reset | 2 | Reset Form button | blank(notAsked) | new | high |

(The "#" of each row is the legend number of its own form; rows 1-35 are AOC-496.2, the second run 1-36 is AOC-496.)

Not widgets, left as the form prints them: signature, date, notary, hearing, clerk and agency-certification lines have no fields on either form (hand-completed).

## 2. Differences from the old output

- The old template had author-made boxes the official forms lack: Personal_Information (printed by "VS."), M_Addl_Case_Info (beside the city line), the "RELATED CASE NO-" label with the other-court case number, and the appended line "Or the successful discharge of a Conditionally Discharged Sentence" next to item 6. None of these exist on the official forms and the form text must not be altered, so they are dropped (see section 3).
- Agencies: the old petition printed the CHARACTER COUNT ("6", "7") in `M_Agencies*t*182678` and the list only on the order page. Now the list itself is printed in P.Agencies (29) and O.Agencies (34), and no count is printed anywhere.
- Charges: column-wise as the old template did (1-3 left, 4-6 right), although the official fields are numbered across the rows (M-7).
- City/State/Zip: old single free-text box; the official form has three boxes (city 20 chars, state dropdown, ZIP 5 digits) so the one answer must be split.
- County is a dropdown of Kentucky counties, not free text.
- Court and Division: the official field names are swapped (`Case.Division` = Court, `Court Division`/`Text1` = Division); the mapping follows the printed labels.
- Item 6 boxes on the petition are the same logic as before (5 years / 275 / 276). The old order page never ticked any box (findings 2-6 and the two enhancement boxes). Kept blank as judge's findings (standing default), flagged in Q1.
- The old order had two enhancement boxes (M_Enhanc is false, M_Enhanc_Pass is true); the official order has one (finding 5, "not subject to enhancement ... OR time ... has expired").
- Phone: the old form had "( [V7] )"; the official form already prints "( )" near the field (see Q4).
- Petition items 1-5 on the official petition have no checkboxes (printed statements only); the S70 affirmations do not need a place there.

## 3. Answers with no place on the official form

- Personal_Information (S02, ___ivn_12, "additional information to identify you").
- M_Addl_Case_Info (S11, ___ivn_404, e.g. citation number).
- Other-court answers: "Was your case ever in another court?" (___ivn_03fc...), M_Other_Ct_No (___ivn_006448...) and M_Other_Ct_Chg_1..6. The lower-court addendum (separate document) still carries them; the official petition has no related-case box.
- M_CD'd_? (S30, "sentence conditionally discharged?", ___ivn_0da5...): only fed the old extra "Or the successful discharge ..." line.
- M_Court "DISTRICT"/"CIRCUIT" does fill the Court box; the hearing-notice "District / Circuit" boxes are the clerk's and stay blank.
- Attorney name/address (S03, ___ivn_196, "lawyer"): neither form has a lawyer block. Not asked-for place; dropped (the old template printed "?ATTORNEY?:" label and the lawyer).
- S70 affirmations (M_SEX_OFF, M_5YR, M_ENHANC, M_ENHANC_PASS, M_PEND_CHG): eligibility gates only, unless Q1 is answered "tick the findings".
- Progress/preview checkboxes (___ivn_645, 649, 653) and acknowledgements: UI only.

## 4. Questions for the owner

All answered on 2026-12-30 (see "Decided 2026-12-30" above and `decisions/12-decisions-2026-12-30.md`); kept as asked.

1. AOC-496 Order, page 1, "FINDINGS OF FACT" items 2 to 6 (the check boxes for: not a sex offense; no conviction in 5 years; no proceeding pending; not subject to enhancement; the three petition-timing boxes under item 6). The old output left all of these empty. The interview's "Affirmations" screen (S70) asks the same facts (sex offense? convicted in past five years? enhancement? pending charges?) and the "void and seal" / "finished sentence 5 years ago" screens answer item 6. Should these boxes be (a) left empty for the judge, or (b) pre-ticked from the answers (item 2 when "sex offense" = No, item 3 when "convicted in past five years" = No, item 4 when "pending charges" = No, item 5 when "enhanced penalty" = No or "time for enhancement passed" = Yes, item 6 as on the petition)? I assumed (a).
2. AOC-496.2 page 2 "LIST AGENCIES AND ADDRESSES HERE" and AOC-496 page 2 item 2.b (agencies list). The interview (S64 "Agencies") warns that over 300 characters goes to an attached addendum and the old form printed "SEE ADDENDUM" at 250+ characters. The official boxes are three/four lines. Keep that rule (print "SEE ADDENDUM" in both boxes and attach the agencies addendum at 250+ characters), or always print the full list (up to 600 characters) in smaller type? I assumed keep the rule.
3. AOC-496.2 header and the lower-court addendum: the old petition printed "RELATED CASE NO-" and the answer to "What was the case number in that court?" (S29) at the top of the form; the official petition and order have nowhere for it. Should that information appear only on the separate lower-court addendum (as I assumed), or do you want it printed elsewhere (e.g. in the Victims line)? (Same for S02 "additional information to identify you" and S11 "additional information ... for example, a citation number": no place on either form. Assumed: not printed; do you want these dropped or moved to a cover sheet?)
4. AOC-496.2 and AOC-496 "PHONE NUMBER" line: the form already prints "( )" before the line. The S02 question ("Your Phone Number") is free text, so users may type "(502) 555-1234". Print the answer exactly as typed (my assumption; could show double parentheses) or strip to the digits and print it as 502-555-1234 style without parentheses?
5. Address block on both forms ("ADDRESS": line, then city / state / zip). The interview (S02) asks one free-text question "Your City, State, Zip Code". If the answer cannot be split into city, a two-letter state and a ZIP (for example "Louisville Kentucky"), what should be printed: (a) the whole text in the city box (cut to 20 characters), (b) nothing in city/state/zip, or (c) add a note to the screen asking for "City, ST 12345"? I assumed (a) and ZIP cut to 5 digits.
6. AOC-496.2 and AOC-496 "County" boxes (dropdown of Kentucky counties). The interview question S11 "What County was the Court in?" is free text. When the typed text matches no county (misspelling), print nothing in the dropdown (my assumption) or ask the user again on the screen?
7. AOC-496.2 "CHARGE:" boxes (six, two columns) and AOC-496 item 1. The old petition filled the left column top to bottom first, then the right column. The official boxes are numbered across each row (Charge1 left, Charge2 right of it). I assumed first charge top-left, second top-right, third second row left, and so on. Is across-the-rows what you want, or fill the left column first as before?
8. AOC-496.2 item 6 first box ("filed no sooner than five years after completion of sentence or probation") for people whose sentence was conditionally discharged (S30 "Was your sentence conditionally discharged?"). The old form added the line "Or the successful discharge of a Conditionally Discharged Sentence" to the form. The official form must not be altered, so I assumed the same first box is ticked and no extra wording is printed. OK?
