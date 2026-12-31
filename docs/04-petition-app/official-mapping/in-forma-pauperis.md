# In Forma Pauperis: official AOC-026 (Rev. 10-22) field mapping

Form: AOC-026 Rev. 10-22, 3 pages, 128 fillable widgets plus 2 buttons (#110, #111). Field names below are the PDF's own names
(the legend's `F.` prefix is omitted in the table; "Text Field 6" means `F.Text Field 6`). The old template (Rev. 10-18) is
the app's "In Forma Pauperis" template (Afterpattern template 30937). The interview asks personal information once (S02:
`___ivn_4` .. `___ivn_9`, `___ivn_12`), the lawyer (S03: `___ivn_82`, `___ivn_196`), and then only S68 `___ivn_406` "Do you want a
Motion to Proceed In Forma Pauperus?" (the document is produced when Yes, at S73). It asks nothing about income, expenses,
assets, debts, employment, marital status or dependents, so the whole financial affidavit stays for the user to complete by hand.
That is confirmed by the old sample (`block1571039__In_Forma_Pauperis.pdf.txt`: only name, address, DOB, phone; everything
else blank) and by `src/pdf/petition/mapping.ts` (`inFormaPauperis` has 7 rules, all personal/lawyer). Doc 07 section E also
states: "they contain personal information and the attorney only, no case details".

Conditions: the old mapping uses no `when` for these rules (always filled). Variables are global (`___ivn_4` = P.FULL_NAME,
`___ivn_5` = P.STREET, `___ivn_6` = P.CITY, `___ivn_7` = P.PHONE, `___ivn_8` = P.DOB, `___ivn_196` = P.ATTORNEY_NAME).

Case caption decision: the old document used **no** petition's case data (the document is session-level, generated after the
loop; Case No., Court, County, Division were left blank on both header blocks). Kept as is, see owner question 1.

## Decided 2026-12-30

- IFP-1 (changed): when the session has exactly one petition, Case No., Court, County and Division (pages 1 and 3) are filled from it (felony, misdemeanor or non-conviction by `___ivn_16`); with none or several they stay blank. The County list of the built template does have the county names, so it is matched like the other forms (typed text as a free choice when unmatched).
- Kept as built: IFP-2 plaintiff line as captured, defendant = full name; IFP-3 unsplittable phone whole in the number box; IFP-4 totals empty; IFP-5 Affiant's name = full name; IFP-6 lawyer not printed; IFP-7 AOC-026 Rev. 10-22.

## 1. Table

Notes: "money cell" = a single-line text box next to a `$`. `blank(user)` = the movant completes by hand (the interview never
asks). `blank(court)` = for the judge/clerk.

| # | Full name | Page | What the form asks here | Rule | Old-mapping field | Confidence |
|---|---|---|---|---|---|---|
| 1 | F.Text Field 6 | 1 | NAME: | `answer(___ivn_4, global)` | `Full_Name` (first widget) | high |
| 2 | F.Text Field 7 | 1 | ADDRESS: line 1 | `answer(___ivn_5, global)` | `Street_Address` | high |
| 3 | F.Text Field 8 | 1 | ADDRESS: line 2 | `answer(___ivn_6, global)` (the whole "City, State, Zip" text; no parsing) | `City__State__Zip_Code` | high |
| 4 | F.Text Field 9 | 1 | DOB: | `answer(___ivn_8, global)` | `DOB` | high |
| 5 | F.Text Field 10 | 1 | Telephone: area code (3 digits) | `part(___ivn_7, global, areaCode)`: strip every non-digit; if 10 digits (or 11 with leading 1), first 3 digits; otherwise leave empty | new (old had no area-code box; whole number went after "( )") | medium |
| 6 | F.Text Field 11 | 1 | Telephone: rest of number | `part(___ivn_7, global, phoneRest)`: remaining 7 digits formatted `NNN-NNNN` when parsing in #5 succeeded; when it did not, the answer exactly as typed | `Phone_Number` | medium |
| 7-8 | F.Text Field 12, 13 | 1 | 1. Employer name and address (2 lines) | `blank(notAsked)` | new | high |
| 9 | F.Text Field 14 | 1 | 2. Marital status | `blank(notAsked)` | new | high |
| 10 | F.Text Field 15 | 1 | If married, spouse's name | `blank(notAsked)` | new | high |
| 11-13 | F.Text Field 16, 17, 18 | 1 | 3. Number of dependents / relationship / ages | `blank(notAsked)` | new | high |
| 14 | F.Text Field 19 | 1 | Income: Gross salary | `blank(user)` | new | high |
| 15 | F.Text Field 41 | 1 | Income: "Other ____" label under Public/Gov't assistance | `blank(user)` | new | high |
| 16 | F.Text Field 42 | 1 | Income: bottom "Other ____" label | `blank(user)` | new | high |
| 17 | F.Text Field 20 | 1 | Income: Food stamps/SNAP amount | `blank(user)` | new | high |
| 18-34 | F.Text Field 44-60 | 1 | Expense amounts: Mortgage/Rent .. Child support, Other (#34 = last "Other" amount) | `blank(user)` | new | high |
| 35 | F.Text Field 61 | 1 | 5. TOTAL MONTHLY INCOME (form default value "0") | `blank(user)`; leave the form's default | new | medium |
| 36 | F.Text Field 62 | 1 | 6. TOTAL MONTHLY EXPENSES (form default "0") | `blank(user)`; leave the form's default | new | medium |
| 37-53 | F.Text Field 24-40 | 1 | Income amounts: TANF, K-TAP, KCHIP, LIHEAP, WIC, Child Care, Foster care, Other assistance, SSI/SSD, Worker's Comp, Unemployment, Retirement, Child support, Alimony, Stocks, Student aid, Other | `blank(user)` | new | high |
| 54 | F.Text Field 43 | 1 | Expenses: "Other ____" label | `blank(user)` | new | high |
| 55 | F.Employed=Yes | 1 | 1. Employed: Yes, full-time | `blank(notAsked)` (never ticked) | new | high |
| 56 | F.Employed=Yes part | 1 | 1. Employed: Yes, part-time | `blank(notAsked)` | new | high |
| 57 | F.Employed=No | 1 | 1. Employed: No | `blank(notAsked)` | new | high |
| 58 | F.Married=yes | 1 | 4. Spouse employed: Yes | `blank(notAsked)` | new | high |
| 59 | F.Married=no | 1 | 4. Spouse employed: No | `blank(notAsked)` | new | high |
| 60 | F.Check Box 2 | 1 | Expenses: Mortgage | `blank(user)` | new | high |
| 61 | F.Check Box 3 | 1 | Expenses: Rent payment | `blank(user)` | new | high |
| 62 | F.Text Field 63 | 2 | Assets: Bank accounts "Other ____" label | `blank(user)` | new | high |
| 63 | F.Assests 1 | 2 | Assets: Cash on hand | `blank(user)` | new | high |
| 64-68 | F.Debts 1-5 | 2 | Debts: Home loan, Vehicle, Credit card, Student loan, Medical | `blank(user)` | new | high |
| 69-73 | F.Debts 6-10 | 2 | Debts: five "Other" amounts | `blank(user)` | new | high |
| 74 | F.Debts Total | 2 | 8. TOTAL DEBTS (form default "0") | `blank(user)`; leave the form's default | new | medium |
| 75-77 | F.Text Field 106, 107, 108 | 2 | 9. Additional comments (3 lines) | `blank(user)` | new | high |
| 78 | F.Text Field 109 | 2 | Affiant's signature date | `blank(user)` (standing default) | new | high |
| 79 | F.Text Field 1010 | 2 | Affiant's Name (print or type) | `answer(___ivn_4, global)` | `Full_Name` (third widget, inferred) | medium |
| 80-84 | F.Text Field 95, 98, 100, 102, 104 | 2 | Debts: five "Other ____" labels | `blank(user)` | new | high |
| 85-88 | F.Assests 2-5 | 2 | Assets: Checking, Savings, Other bank, Value of home | `blank(user)` | new | high |
| 89-91 | F.Text Field 69, 71, 73 | 2 | Other real estate: descriptions | `blank(user)` | new | high |
| 92-94 | F.Text Field 75, 77, 79 | 2 | Vehicles (1)-(3) Yr/Make | `blank(user)` | new | high |
| 95-98 | F.Text Field 81, 83, 85, 87 | 2 | Personal possessions: descriptions | `blank(user)` | new | high |
| 99-101 | F.Assests 6-8 | 2 | Other real estate: amounts | `blank(user)` | new | high |
| 102-104 | F.Assests 9-11 | 2 | Vehicle values | `blank(user)` | new | high |
| 105-108 | F.Assests 12-15 | 2 | Personal possessions: amounts | `blank(user)` | new | high |
| 109 | F.Assests Total | 2 | 7. TOTAL ASSETS (form default "0") | `blank(user)`; leave the form's default | new | medium |
| 110 | F.Clear Form 2 | 3 | Reset button | not a data field, never touched | n/a | high |
| 111 | F.Print Form 2 | 3 | Print button | not a data field, never touched | n/a | high |
| 112 | F.Case Number (p.1) | 1 | Header: Case No. | `answer(case number of the only petition, item)`; blank unless exactly one | new (old header blank) | high |
| 113 | F.Case Number (p.3) | 3 | Header: Case No. (same field as #112) | as #112 | new | high |
| 114, 115 | F.Court | 1, 3 | Header: Court | `answer(from the only petition, item)`; blank unless exactly one | new | medium |
| 116, 117 | F.Division | 1, 3 | Header: Division | `answer(from the only petition, item)`; blank unless exactly one | new | medium |
| 118, 119 | F.County Dropdown | 1, 3 | Header: County | `choice(county of the only petition, item, county)`; blank unless exactly one | new | high |
| 120, 121 | F.Plaintiff | 1, 3 | Plaintiff/Petitioner line | `constant("COMMONWEALTH OF KENTUCKY")` (always) | static page text in old template (not in constants.json) | medium |
| 122, 123 | F.Defendant | 1, 3 | Defendant/Respondent line | `answer(___ivn_4, global)` | `Full_Name` (second widget, inferred) | medium |
| 124 | F.Granted/Denied=Granted | 3 | Order: GRANTED | `blank(court)` | new | high |
| 125 | F.Granted/Denied=Denied | 3 | Order: DENIED | `blank(court)` | new | high |
| 126 | F.Granted 1=A | 3 | Order: unable to pay without depriving necessities | `blank(court)` | new | high |
| 127 | F.Granted 1=B | 3 | Order: income at or below 100% of scale | `blank(court)` | new | high |
| 128 | F.Text Field 1011 | 3 | Judge's date | `blank(court)` | new | high |

Widget counts: 128 fillable (#1-#109 and #112-#128), 2 buttons (#110, #111).

Widget-count summary: filled from answers or constants = #1-#6, #79, #120-#123 (11 widgets). Everything else is `blank(...)`.
Of the 128: `blank(user)` / `blank(notAsked)` financial and interview-less = #7-#78, #80-#109 (excluding #79) and #112-#119
(case caption, 8 widgets, blank by choice); `blank(court)` = #124-#128. Low-confidence: none; medium-confidence (each with an
owner question): #5, #6, #35, #36, #74, #109, #112-#123, #79.

## 2. Differences from the old output

- **Caption:** the old template printed static "COMMONWEALTH OF KENTUCKY" as plaintiff and the user's name as defendant (visible in the
  old sample under "VS."). The official form has fillable Plaintiff and Defendant boxes on pages 1 and 3, so both must now be
  filled by constants/answers: plaintiff `COMMONWEALTH OF KENTUCKY`, defendant the user's name (the same arrangement the felony
  petition uses, "COMMONWEALTH OF KENTUCKY ... PLAINTIFF / [V4] ... DEFENDANT"). The page-3 order block carries the caption again
  and now gets it too (the old output had no filled page 3 caption).
- **Header block** (Case No., Court, County, Division) exists as fields on pages 1 and 3. The old output left them blank and
  this mapping keeps them blank (the fee waiver is not tied to one petition). County is a dropdown with no options on the
  official form, so it cannot be filled at all without changing the form.
- **Telephone:** the old template had no area-code box; the whole typed number was placed right of "( )". The new form has an
  area-code box (#5) and a number box (#6), so the free-text phone answer (`___ivn_7`, max 15 characters) must be split.
- **Affiant's Name (print or type)** (#79) is a field on page 2. The old Full_Name field had 3 widgets (name, defendant, and
  most likely this print-name line); kept filled.
- **Lawyer:** `Attorney_Name_Address_Phone` and the `AttorneyB` label ("ATTORNEY:") had a place on the old template. The official
  form has no lawyer box at all; the lawyer answer (`___ivn_196`, shown when `___ivn_82` is Yes) and the label selector
  `___ivn_233` have no place. This follows the form's own text: a fee-waiver affidavit has no attorney line.
- **Totals:** the old output showed "0.00" / "$ 0.00"; the official form has default value "0" in #35, #36, #74, #109. These are
  left at the form's default (not touched by the app).
- **Rev. 10-18 to 10-22:** web address changed from www.courts.ky.gov to www.kycourts.gov (static form text, nothing to fill); all
  amounts, labels and the order section are now real named fields; Granted/Denied and the two Granted sub-choices are radio-style
  groups (states Granted/Denied and A/B) for the court only; the Employed (Yes / Yes part / No) group and the Married group
  (which is really "spouse employed? Yes/No") have misleading names; they stay empty.
- The old template's extra Rev. 10-18 content (e.g. old affidavit wording) is irrelevant, only widgets are mapped.

## 3. Answers with no place on the official form

- `___ivn_196` Attorney_Name_Address_Phone ("What is your lawyer's name, Address and phone number?") and `___ivn_82` (do you have
  a lawyer): no lawyer line on AOC-026 Rev. 10-22.
- `___ivn_233` attorney label selector (old `AttorneyB`): same reason.
- `___ivn_9` SSN and `___ivn_12` Personal_Information: never on this form (old mapping did not use them either).
- All petition-loop (`item` scope) answers (case number, court, county, division, charges, ...): not used on this document (the
  header is left blank, see owner question 1).
- `___ivn_406` (IFP is true): only decides whether the document is produced.

## 4. Questions for the owner

All answered on 2026-12-30 (see "Decided 2026-12-30" above and `decisions/12-decisions-2026-12-30.md`); kept as asked.

1. **Case number, court, county and division on the fee waiver (AOC-026, boxes "Case No.", "Court", "County", "Division" at the
   top of page 1 and page 3).** The old PDF left them empty and so does this plan; the fee waiver is offered after all petitions,
   so it may belong to several cases in different counties. Should we (a) keep them empty for the user to write in (assumed), or
   (b) fill them from the first petition entered in the session, or (c) from the last one? Note the County box on the official
   form is a list with no entries, so county could not be filled by the app either way.
2. **"PLAINTIFF/PETITIONER" line (AOC-026, page 1 and page 3).** The old PDF had the words COMMONWEALTH OF KENTUCKY printed there and
   the user's name on the "DEFENDANT/RESPONDENT" line, as on the felony petition. The wording is in the old form's printed
   text, not in the app's stored phrases. Assumed: print "COMMONWEALTH OF KENTUCKY" on the plaintiff line and the user's full name
   (question "Your Full Name") on the defendant line. Is that right, or should the user be shown as "Petitioner" and the
   Commonwealth as "Respondent"?
3. **Telephone (AOC-026, "Telephone: ( ) ___").** The interview asks "Your Phone Number" as free text. The official form has a
   separate 3-digit area-code box. Assumed: if the answer has 10 digits (or 11 starting with 1), put the first three digits in
   the area-code box and the other seven as NNN-NNNN in the number box; otherwise leave the area-code box empty and put the
   answer exactly as typed in the number box. Accept, or should the app instead always put the whole answer in the number box
   (as the old form did) and leave the area-code box empty?
4. **Printed totals "0" (items 5, 6, 7 and 8: TOTAL MONTHLY INCOME / EXPENSES / TOTAL ASSETS / TOTAL DEBTS).** The official form
   shows "0" in these boxes by itself, and the user will fill the amounts by hand; the form may not recalculate the totals in
   every PDF viewer, so a "0" could stay printed beside real amounts. Leave as the form delivers (assumed), or should the app
   clear these four boxes so the user writes the totals?
5. **Affiant's Name (print or type), page 2.** Assumed: filled with "Your Full Name" like the old form did (inferred, because the old
   template's name field appears in three places). Confirm, or leave it blank for the user to hand-print under their signature?
6. **Lawyer.** The official form has no place for the lawyer entered at "Do you have a lawyer? / What is your lawyer's name,
   Address and phone number?". Assumed: dropped on this form. OK?
