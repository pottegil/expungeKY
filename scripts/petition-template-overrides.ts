// Position and name corrections applied by scripts/build-petition-templates.ts to the OLD-path templates that have no
// official source (the addenda and the re-docket form). They are layout defects of the old platform's captured forms: a widget on top of the
// printed underline it should sit above, over a printed label, clipped at the page edge, or one name used twice. Nothing
// here changes printed text or which answer a widget gets (except the misdemeanor addendum's widget 7, see there):
// only rectangles, and one widget name. The captures stay the evidence; tests/documents-petition.test.ts compares every
// final against its capture with this table applied (same names, same values; appearance equal up to the position).
//
// How the rectangles were chosen (measured, not by eye): the printed underlines come from rendering the blank template at
// 288 dpi and taking the horizontal dark runs (`T` below is the TOP edge of such a rule, in PDF points); labels from
// `pdftotext -bbox`. Every widget is multiline, so viewers put the first baseline near the TOP of the rectangle: the stored
// appearance 10.17 pt below it (12 pt font), poppler 14.9 pt, Acrobat in between. A rectangle [T+0.5, T+17.7] keeps all of them
// between 2.8 and 8.1 pt above the rule (the next rule up is 18 pt away, text is 8.6 pt tall), so the text clears it in every viewer (tests/petition-addenda-layout.test.ts).
//
// An entry names the widget by its /Fields index AND the name it has in the capture: the build fails if the source changed.
export interface WidgetOverride {
  /** Position in the AcroForm /Fields array of the captured template. */
  index: number;
  /** The captured widget's name at that index (checked). */
  was: string;
  /** New /Rect [x1, y1, x2, y2]; omitted when only the name changes. */
  rect?: [number, number, number, number];
  /** New field name (/T). */
  rename?: string;
  /** One line, in a smaller size when the answer is wider than the field (TemplateField.shrink). */
  shrink?: true;
  /** "skip": the appearance is not compared with the capture at all (the width changed, so the wrapping changed). */
  appearance?: "skip";
  why: string;
}

/** [x1, T+0.5, x2, T+17.7] for an underline whose top edge is at T (17.2 pt high: poppler's baseline is 14.9 pt below the top, so its descenders are not clipped). */
const onRule = (x1: number, T: number, x2: number): [number, number, number, number] => [x1, T + 0.5, x2, T + 17.7];

// Shared by the two non-conviction addenda (identical header geometry). Rules (top edges): name 573.5, street 555.5,
// city 537.5, phone 519.5, birthdate/SSN 496.0. The printed "( )" of the phone line ends at x 72.7; "Birthdate:" ends at 139.1.
const ncHeader = (idx: { name: number; street: number; city: number; phone: number; dob: number; ssn: number }, w: { name: [number, number]; street: [number, number]; city: [number, number]; phone: number; dob: number; ssn: [number, number] }, dobEnd: number, phoneEnd: number): WidgetOverride[] => [
  { index: idx.name, was: "Full_Name", rect: onRule(w.name[0], 573.5, w.name[1]), why: "name text sat on the underline (poppler baseline 574.4 against the rule top 573.5)" },
  { index: idx.street, was: "Street_Address", rect: onRule(w.street[0], 555.5, w.street[1]), why: "street text cut by the underline" },
  { index: idx.city, was: "City__State__Zip_Code", rect: onRule(w.city[0], 537.5, w.city[1]), why: "city text cut by the underline" },
  { index: idx.phone, was: "Phone_Number", rect: onRule(w.phone, 519.5, phoneEnd), why: "phone text cut by the underline and printed over the form's own \"( )\" (which ends at x 72.7)" },
  { index: idx.dob, was: "DOB", rect: onRule(w.dob, 496.0, dobEnd), why: "birthdate cut by the underline and printed over the label \"Birthdate:\" (which ends at x 139.1)" },
  { index: idx.ssn, was: "SSN", rect: onRule(w.ssn[0], 496.0, w.ssn[1]), why: "SSN text cut by the underline" },
];

/** A widget the captured template lacks: a copy of the widget at /Fields index `copyOf`, appended with a new name and /Rect. */
export interface AddedWidget {
  name: string;
  copyOf: number;
  rect: [number, number, number, number];
  shrink?: true;
  why: string;
}

export const ADDED: Record<string, AddedWidget[]> = {
  redocket: [{ name: "Zip", copyOf: 4, rect: [468, 444.7, 576, 465.3], shrink: true, why: "the form's Zip line had no field; the ZIP is split off the City, State Zip answer (X-3)" }],
};

export const OVERRIDES: Record<string, WidgetOverride[]> = {
  // Re-docket form (X-1, X-3). The lawyer line lies between the Attorney Address/Phone table (bottom y 342.7) and the Deputy
  // Clerk box (top y 319): label and answer share it. Name, date of birth, SSN, phone and street keep their place and only shrink.
  redocket: [
    { index: 3, was: "AttorneyB", rect: [29, 320, 121, 340], shrink: true, appearance: "skip", why: "\"ATTORNEY:\" was wider than its box (cut to \"?ATTORNE\", the rest wrapped out of sight)" },
    { index: 9, was: "Attorney_Name_Address_Phone", rect: [123, 320, 606, 340], shrink: true, why: "beside the widened label, on the same line, clear of the Deputy Clerk box" },
    { index: 4, was: "City__State__Zip_Code", rect: [267.3, 444.7, 464, 465.3], shrink: true, why: "the City line ends at x 432 and the Zip line starts at x 468: the field ran under both" },
    { index: 5, was: "Street_Address", shrink: true, why: "a long street wrapped out of sight" },
    { index: 6, was: "Phone_Number", shrink: true, why: "a long value wrapped out of sight" },
    { index: 7, was: "DOB", shrink: true, why: "a long value wrapped out of sight" },
    { index: 8, was: "Full_Name*t*182680", shrink: true, why: "a long name wrapped out of sight" },
    { index: 10, was: "SSN", shrink: true, why: "a long value wrapped out of sight" },
  ],
  // Header rules (top edges): case no 697.0, court 679.0, county 661.0, division 643.0; phone line 493.75, birthdate line 472.75.
  "misdemeanor-addendum": [
    { index: 0, was: "M_Related_Case _Label*t*182736", rect: [340, 716, 471.3, 742.7], why: "label touched the subtitle \"(ATTACH TO PETITION AND ORDER)\" in viewers that use the stored appearance (its baseline 2 pt above the number's)" },
    { index: 18, was: "M_Other_Ct_No", rect: [474.7, 716, 584.7, 742.7], why: "kept level with the label (widget 0)" },
    { index: 2, was: "M_Court", rect: onRule(462, 679.0, 573.3), why: "court text struck through by the rule" },
    { index: 3, was: "M_County", rect: onRule(451.3, 661.0, 601.3), why: "county text on the rule" },
    { index: 4, was: "M_Division", rect: onRule(462, 643.0, 573.3), why: "division text struck through by the rule" },
    { index: 7, was: "Street_Address", rename: "City__State__Zip_Code", why: "the capture names this widget Street_Address like the street line above it and prints the street twice; it is the City/State/Zip line (the form has no other city widget), so it gets the city answer" },
  ],
  // Same header rules as the misdemeanor addendum.
  "misdemeanor-agencies-addendum": [
    { index: 11, was: "M_Court", rect: onRule(462, 679.0, 572.7), why: "court text on the rule" },
    { index: 12, was: "M_Case_Number", rect: onRule(462, 697.0, 572.7), why: "case number text on the rule" },
    { index: 10, was: "M_County", rect: onRule(446.7, 661.0, 596.7), why: "county text on the rule" },
    { index: 9, was: "M_Division", rect: onRule(460.7, 643.0, 571.3), why: "division text struck through by the rule" },
    { index: 4, was: "DOB", rect: onRule(140, 472.75, 219.3), why: "birthdate on the rule and touching the label \"Birthdate:\"" },
    { index: 5, was: "Phone_Number", rect: onRule(40, 493.75, 222.7), why: "phone text on the rule (the \"( )\" that pdftotext finds at x 40 to 64 on the misdemeanor forms is not visible)" },
  ],
  // The related-case label and number are moved right of the title ("PROCEEDINGS" ends at x 490), label above number.
  "non-conviction-addendum": [
    { index: 1, was: "NC_Related_Case_Label", rect: [497, 752, 607, 770], why: "label overprinted the title word PROCEEDINGS (x 386 to 490)" },
    { index: 0, was: "NC_other_Ct_Case_No", rect: [497, 733, 611, 751], why: "case number sat under the label's old position; kept under the label" },
    ...ncHeader({ name: 7, street: 8, city: 9, phone: 10, dob: 11, ssn: 12 }, { name: [38.7, 305.3], street: [40.7, 307.3], city: [40, 300.7], phone: 76, dob: 141, ssn: [318, 414.7] }, 221.3, 224.7),
  ],
  // The label and the number go on the caption row (y 605 to 623) between "KENTUCKY" (ends x 207.5) and "PLAINTIFF" (from x 423).
  "non-conviction-agencies-addendum": [
    { index: 0, was: "NC_Related_Case_Label", rect: [214, 605, 316, 623], why: "label and number are moved left so the number no longer prints over the printed word PLAINTIFF (x 423 to 476)" },
    { index: 4, was: "NC_other_Ct_Case_No", rect: [316, 605, 420, 623], why: "case number printed over the printed word PLAINTIFF" },
    ...ncHeader({ name: 6, street: 7, city: 8, phone: 9, dob: 10, ssn: 11 }, { name: [38.7, 305.3], street: [40.7, 307.3], city: [40, 300.7], phone: 76, dob: 141, ssn: [318, 414.7] }, 229.3, 224.7),
  ],
  // Rules (top edges): case no 734.5, court 714.5, county 694.5, division 674.5, name 612.25, street 594.0, city 576.0,
  // phone 558.0, birthdate/SSN 542.25. The lower-court label (10 pt, 103.4 pt wide) and number go on the caption row and the
  // row below it, between "KENTUCKY" (ends x 229.7) and "PLAINTIFF" (from x 423).
  "felony-agencies-addendum": [
    { index: 0, was: "F_Lower_Ct_Label", rect: [248, 647, 358, 660], appearance: "skip", why: "label (rect y 771 to 786) overprinted the title line (y 769 to 788) at the top of the page, and was 86 pt wide for 103 pt of text, so it wrapped and \"NO.\" was clipped" },
    { index: 1, was: "F_Lower_Ct_Case_No", rect: [248, 631, 358, 646.5], why: "case number (rect y 753 to 768) was printed over the page's top rule (y 755.5) and the title" },
    { index: 2, was: "F_Case_Number", rect: onRule(464, 734.5, 574.7), why: "case number below the rule" },
    { index: 3, was: "F_Court", rect: onRule(442, 714.5, 575.3), why: "court text on the rule" },
    { index: 4, was: "F_County", rect: onRule(451.3, 694.5, 565.3), why: "county text on the rule" },
    { index: 5, was: "F_Division", rect: onRule(453.3, 674.5, 575.3), why: "division text struck through by the rule" },
    { index: 7, was: "Full_Name", rect: onRule(41.3, 612.25, 308), why: "name text on the rule" },
    { index: 8, was: "Street_Address", rect: onRule(40, 594.0, 306.7), why: "street text cut by the rule" },
    { index: 9, was: "City__State__Zip_Code", rect: onRule(40, 576.0, 295.3), why: "city text on the rule" },
    { index: 10, was: "Phone_Number", rect: [40.7, 558.75, 223.3, 576.0], why: "phone text cut by the rule" },
    // The birthdate row has only 15.75 pt between its rule (542.25) and the phone rule (558.0): the top is 558.0, not T+17.7 (digits only, so nothing hangs below the baseline).
    { index: 12, was: "SSN", rect: [308, 540.7, 384.2, 560.7], why: "SSN started at x 304, under the end of the printed word NUMBER (x 263 to 306.6; the phone label sits on the same height)" },
    { index: 11, was: "DOB", rect: [143.5, 543.25, 218.7, 558.0], why: "birthdate cut by the rule" },
  ],
};
