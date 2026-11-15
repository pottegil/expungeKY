# Official forms: questions for the owner

These are the open questions from mapping the interview answers onto the official kycourts.gov forms. Each question says what the site does now ("Assumed"), and you can write your answer after "Answer:" under it.

## Questions that come up on more than one form

| Theme | Question ids |
| --- | --- |
| County name not matching the list | F-6, M-6, NC-5 |
| Splitting city/state/zip | M-5 |
| Splitting the phone number | NC-3, IFP-3 |
| Judge's findings on the order pre-ticked or blank | F-2, M-1, NC-1 |
| Long answers / SEE ADDENDUM overflow | F-3, F-4, M-2, NC-2 |
| Answers with no place on the form | M-3, NC-4 |
| Lawyer details | NC-4, IFP-6 |

## Felony (AOC-496.3 + 496.4)

**F-1.** Installment plan (AOC-496.3 page 3, "REQUEST FOR INSTALLMENT PLAN": box "The Defendant requests that the Court establish an installment plan...", amount in dollars, weekly / every other week / twice per month / monthly / other). The interview never asks whether the user wants to pay the $250 expungement fee in installments, so I assumed all of these stay blank for the user to complete by hand. Options: (a) leave blank; (b) add a screen asking yes/no, the amount and the frequency, and fill the boxes. (b) adds new interview text that needs your approval.

Answer:

**F-2.** Order, AOC-496.4 page 1, "B. (Check only one)" boxes (1) to (4). These read "The Court FINDS", so the judge decides them, but the old output pre-ticked the matching box from the user's answers. I assumed pre-ticked, using the same rule as item 2 of the application. Options: (a) pre-tick as the old output did; (b) leave all four blank for the judge.

Answer:

**F-3.** Long answers in item 7a to 7g of the application (page 2): each has room for roughly 200 to 250 characters (3 lines; 2 lines for 7g), but the interview allows up to 300 characters for 7b to 7g (250 for 7b, 160 for 7a). I assumed the full answer is written and the font shrinks to fit. Options: (a) shrink font; (b) cut the interview's character limits to what fits; (c) print as much as fits, which would cut off the user's text. The form itself says "Attach additional sheets, if needed."

Answer:

**F-4.** Agencies list that is too long (item "LIST AGENCIES AND ADDRESSES HERE", application page 2 and the order's last page). When the answer is 250 characters or more, the old output printed "SEE ADDENDUM" and "INTENTIONALLY LEFT BLANK" in various lines. I assumed the first line says "SEE ADDENDUM" and the rest of the lines say "INTENTIONALLY LEFT BLANK", on both forms. The official forms have 4 lines (application) and 5 lines (order), about 400 to 500 characters in total, so the 250-character threshold may now be too low. Options: keep 250; raise it (say to the number of characters that fit); or fill the lines in a different pattern.

Answer:

**F-5.** Order, first page: "Defendant's Birthdate" and "Defendant's SSN". The old output printed them on the order too, and I assumed the same. The order is a court document that may be copied to several agencies. Options: (a) print both on the order; (b) print them on the application only.

Answer:

**F-6.** County box (top right of both forms). The interview asks "What County was the Court in?" as free text but the forms have a list of 120 counties. I assumed a typed answer is matched to the list ignoring capitals and a trailing word "County", and the box stays empty if there is no match. Options: (a) as assumed; (b) change the interview question to a list of counties (needs approval).

Answer:

**F-7.** Item 2 of the application, "(1)(d)" boxes, for someone with several listed felonies that did not arise from one incident (answers: "all convictions on the list" Yes, "more than one conviction" Yes, "series from a single incident" No). The old output ticked "the offenses are multiple eligible offenses under KRS 431.073(1)(d)" and the interview then asks the item 7 questions. I kept that. Is this right, or should such users get a different box?

Answer:

## Misdemeanor (AOC-496.2 + 496)

**M-1.** AOC-496 Order, page 1, "FINDINGS OF FACT" items 2 to 6 (the check boxes for: not a sex offense; no conviction in 5 years; no proceeding pending; not subject to enhancement; the three petition-timing boxes under item 6). The old output left all of these empty. The interview's "Affirmations" screen (S70) asks the same facts (sex offense? convicted in past five years? enhancement? pending charges?) and the "void and seal" / "finished sentence 5 years ago" screens answer item 6. Should these boxes be (a) left empty for the judge, or (b) pre-ticked from the answers (item 2 when "sex offense" = No, item 3 when "convicted in past five years" = No, item 4 when "pending charges" = No, item 5 when "enhanced penalty" = No or "time for enhancement passed" = Yes, item 6 as on the petition)? I assumed (a).

Answer:

**M-2.** AOC-496.2 page 2 "LIST AGENCIES AND ADDRESSES HERE" and AOC-496 page 2 item 2.b (agencies list). The interview (S64 "Agencies") warns that over 300 characters goes to an attached addendum and the old form printed "SEE ADDENDUM" at 250+ characters. The official boxes are three/four lines. Keep that rule (print "SEE ADDENDUM" in both boxes and attach the agencies addendum at 250+ characters), or always print the full list (up to 600 characters) in smaller type? I assumed keep the rule.

Answer:

**M-3.** AOC-496.2 header and the lower-court addendum: the old petition printed "RELATED CASE NO-" and the answer to "What was the case number in that court?" (S29) at the top of the form; the official petition and order have nowhere for it. Should that information appear only on the separate lower-court addendum (as I assumed), or do you want it printed elsewhere (e.g. in the Victims line)? (Same for S02 "additional information to identify you" and S11 "additional information ... for example, a citation number": no place on either form. Assumed: not printed; do you want these dropped or moved to a cover sheet?)

Answer:

**M-4.** AOC-496.2 and AOC-496 "PHONE NUMBER" line: the form already prints "( )" before the line. The S02 question ("Your Phone Number") is free text, so users may type "(502) 555-1234". Print the answer exactly as typed (my assumption; could show double parentheses) or strip to the digits and print it as 502-555-1234 style without parentheses?

Answer:

**M-5.** Address block on both forms ("ADDRESS": line, then city / state / zip). The interview (S02) asks one free-text question "Your City, State, Zip Code". If the answer cannot be split into city, a two-letter state and a ZIP (for example "Louisville Kentucky"), what should be printed: (a) the whole text in the city box (cut to 20 characters), (b) nothing in city/state/zip, or (c) add a note to the screen asking for "City, ST 12345"? I assumed (a) and ZIP cut to 5 digits.

Answer:

**M-6.** AOC-496.2 and AOC-496 "County" boxes (dropdown of Kentucky counties). The interview question S11 "What County was the Court in?" is free text. When the typed text matches no county (misspelling), print nothing in the dropdown (my assumption) or ask the user again on the screen?

Answer:

**M-7.** AOC-496.2 "CHARGE:" boxes (six, two columns) and AOC-496 item 1. The old petition filled the left column top to bottom first, then the right column. The official boxes are numbered across each row (Charge1 left, Charge2 right of it). I assumed first charge top-left, second top-right, third second row left, and so on. Is across-the-rows what you want, or fill the left column first as before?

Answer:

**M-8.** AOC-496.2 item 6 first box ("filed no sooner than five years after completion of sentence or probation") for people whose sentence was conditionally discharged (S30 "Was your sentence conditionally discharged?"). The old form added the line "Or the successful discharge of a Conditionally Discharged Sentence" to the form. The official form must not be altered, so I assumed the same first box is ticked and no extra wording is printed. OK?

Answer:

## Non-conviction (AOC-497.2 + 497)

**NC-1.** **Order (AOC-497), "FINDINGS OF FACT" item 1 (five check boxes: acquitted / dismissed with prejudice / dismissed without prejudice felony / misdemeanor / not indicted) and item 2 "Other".** The interview answers already tell us which one applies. Should the order come out with the matching finding box ticked as a proposed order for the judge, or stay completely blank for the judge? Assumed: left blank (the Court "FINDS", and the old output never ticked them). If ticked, the same conditions as the petition boxes (P.19-23) would be used.

Answer:

**NC-2.** **Petition (AOC-497.2) "LIST AGENCIES AND ADDRESSES HERE" box and Order (AOC-497) item 2.c agencies box.** The interview (agencies question, up to 600 characters) says answers over 300 characters go to an attached addendum; the old rule switches at 250 characters and prints "SEE ADDENDUM" instead of the list. The official boxes are one large field each. Options: (a) keep the 250-character switch and "SEE ADDENDUM" on both forms; (b) always print the full list in the box and attach the addendum only when it would not fit. Assumed (a).

Answer:

**NC-3.** **Petition and Order, "Phone number" (area code box plus number box).** The interview asks one free-text "Your Phone Number" (up to 15 characters). We will split ten digits into area code and the remaining seven. If the user typed something we cannot split (for example only seven digits), should the whole text go into the number box with the area code blank (assumed), or leave both boxes blank?

Answer:

**NC-4.** **Interview answers with no field on the official forms:** "Any additional Information that would be helpful in identifying you (prior names, maiden name)" (screen S02), "Is there any other information that would help identify the Defendant's case?" (S10), and the lawyer's name, address and phone (S03). They will no longer appear on the filing. Is that acceptable? Alternatives: tell the user on the download screen to add them by hand, or print them on the separate addendum. Assumed: omitted. (This needs wording approval in `owner-approvals.md` if any notice is added.)

Answer:

**NC-5.** **Petition (AOC-497.2) County box and Order (AOC-497) County box (a list of Kentucky counties).** The interview asks the county as free text. If what the user types does not match any county in the list (for example a misspelling), should the box stay empty (assumed) or should we ask the user to pick from a list? Asking would change the interview, so tell us if you want that.

Answer:

## Fee waiver (AOC-026)

**IFP-1.** **Case number, court, county and division on the fee waiver (AOC-026, boxes "Case No.", "Court", "County", "Division" at the top of page 1 and page 3).** The old PDF left them empty and so does this plan; the fee waiver is offered after all petitions, so it may belong to several cases in different counties. Should we (a) keep them empty for the user to write in (assumed), or (b) fill them from the first petition entered in the session, or (c) from the last one? Note the County box on the official form is a list with no entries, so county could not be filled by the app either way.

Answer:

**IFP-2.** **"PLAINTIFF/PETITIONER" line (AOC-026, page 1 and page 3).** The old PDF had the words COMMONWEALTH OF KENTUCKY printed there and the user's name on the "DEFENDANT/RESPONDENT" line, as on the felony petition. The wording is in the old form's printed text, not in the app's stored phrases. Assumed: print "COMMONWEALTH OF KENTUCKY" on the plaintiff line and the user's full name (question "Your Full Name") on the defendant line. Is that right, or should the user be shown as "Petitioner" and the Commonwealth as "Respondent"?

Answer:

**IFP-3.** **Telephone (AOC-026, "Telephone: ( ) ___").** The interview asks "Your Phone Number" as free text. The official form has a separate 3-digit area-code box. Assumed: if the answer has 10 digits (or 11 starting with 1), put the first three digits in the area-code box and the other seven as NNN-NNNN in the number box; otherwise leave the area-code box empty and put the answer exactly as typed in the number box. Accept, or should the app instead always put the whole answer in the number box (as the old form did) and leave the area-code box empty?

Answer:

**IFP-4.** **Printed totals "0" (items 5, 6, 7 and 8: TOTAL MONTHLY INCOME / EXPENSES / TOTAL ASSETS / TOTAL DEBTS).** The official form shows "0" in these boxes by itself, and the user will fill the amounts by hand; the form may not recalculate the totals in every PDF viewer, so a "0" could stay printed beside real amounts. Leave as the form delivers (assumed), or should the app clear these four boxes so the user writes the totals?

Answer:

**IFP-5.** **Affiant's Name (print or type), page 2.** Assumed: filled with "Your Full Name" like the old form did (inferred, because the old template's name field appears in three places). Confirm, or leave it blank for the user to hand-print under their signature?

Answer:

**IFP-6.** **Lawyer.** The official form has no place for the lawyer entered at "Do you have a lawyer? / What is your lawyer's name, Address and phone number?". Assumed: dropped on this form. OK?

Answer:

## Fee waiver: notes added after the build

- **IFP-2 (update).** The plaintiff line now prints the same words the old document printed there, taken by script from the
  captured old fee waiver. The question (is that the right caption?) is still open.
- **IFP-4 (update).** The built form shows the four totals boxes empty, not "0". Nothing to decide unless you want the "0" back.
- **IFP-7.** **Form revision.** kycourts.gov now publishes AOC-026 Rev. 10-22; the old site generated Rev. 10-18. Assumed: use
  Rev. 10-22, the one the court publishes today. OK?

Answer:

## Other documents (no kycourts.gov source)

These keep their existing templates: the Jefferson District Court re-docket form, the author-made addenda and the watermarked
sample petition. None of them has checkboxes. Fields that were struck through, clipped or printed over other text are being
moved without asking; the questions below change wording or content, so they wait for you.

**X-1.** **Re-docket form and fee waiver label: question marks.** With a lawyer, the re-docket form prints `?ATTORNEY?:` and
`?SEE BELOW?` with literal question marks (the old platform did the same). Assumed: left as is. Remove the question marks?

Answer:

**X-2.** **Re-docket form: lawyer details.** With a lawyer, "SEE BELOW" fills the Printed-name-of-Attorney, Attorney Address and
Phone lines, and the lawyer's name, address and phone print as one line above "Deputy Clerk". Assumed: left as is. Should the
single lawyer answer go on the Printed-name line instead, with the address and phone lines left for hand completion?

Answer:

**X-3.** **Re-docket form: city, state and zip.** The whole "City, State Zip" answer prints on the City line and Zip stays empty.
Assumed: left as is. Split it as on the misdemeanor petition?

Answer:

**X-4.** **"Personal information" answer on the addenda and sample petition.** The answer to the personal-information question
(often "None") prints near the name with no label. Assumed: left as is. Remove it from these documents?

Answer:

**X-5.** **Felony agencies addendum: additional case information.** That answer prints beside "ADDRESS" with no label. Assumed:
left as is. Remove it from this addendum?

Answer:

**X-6.** **Sample petition.** It is still the old watermarked layout, not the official AOC-496.2. Assumed: left as is. Rebuild
it from the official form with the SAMPLE watermark?

Answer:
