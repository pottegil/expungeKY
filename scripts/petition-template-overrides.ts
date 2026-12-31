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
  /** TemplateField.top: how high a "wrap" field grows for a second line. */
  top?: number;
  /** A caption that stands on the baseline of the named field's first line (TemplateField.alignWith). */
  alignWith?: string;
  /** "skip": the appearance is not compared with the capture at all (the width changed, so the wrapping changed). */
  appearance?: "skip";
  why: string;
}

/** [x1, T+0.5, x2, T+17.7] for an underline whose top edge is at T (17.2 pt high: poppler's baseline is 14.9 pt below the top, so its descenders are not clipped). */
const onRule = (x1: number, T: number, x2: number): [number, number, number, number] => [x1, T + 0.5, x2, T + 17.7];

// Fields that take more than one line (TemplateField.fit); every other named text field of these templates is "line": one line,
// set smaller when the answer is longer than the field (never below 6 pt).
const charges = (name: string): Record<string, "wrap"> => Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`${name}${n}`, "wrap"]));
export const FIT: Record<string, Record<string, "wrap" | "area">> = {
  redocket: { Attorney_Name_Address_Phone: "wrap" },
  "misdemeanor-addendum": { M_Other_Ct_No: "wrap", ...charges("M_Other_Ct_Chg_") },
  "non-conviction-addendum": { NC_other_Ct_Case_No: "wrap", ...charges("NC_Other_Chg_") },
  "misdemeanor-agencies-addendum": { "M_Other_Ct_No*t*182737": "wrap", "M_Agencies*t*182696": "area" },
  "non-conviction-agencies-addendum": { "NC_Agencies*t*182706": "area" },
  "felony-agencies-addendum": { "F_Agencies*t*182679": "area", F_Addl_Info_case: "area" },
};

/** A field on the rule at T that grows upwards to T + `high` for a second line. */
const twoOnRule = (x1: number, T: number, x2: number, high = 29): { rect: [number, number, number, number]; top: number } => ({ rect: onRule(x1, T, x2), top: T + high });

/** The area code inside the "(   )" printed on the phone line of the non-conviction addenda (the parentheses span x 41 to 73). */
const AREA_CODE: AddedWidget = { name: "Phone_Area", copyOf: 0, rect: [43, 520, 73, 537.2], why: "the form prints \"(   )\" for the area code: it is split off the phone answer" };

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
  why: string;
}

export const ADDED: Record<string, AddedWidget[]> = {
  redocket: [{ name: "Zip", copyOf: 4, rect: [468, 446, 576, 466], why: "the form's Zip line had no field; the ZIP is split off the City, State Zip answer (X-3)" }],
  "non-conviction-addendum": [{ ...AREA_CODE, copyOf: 10 }],
  "non-conviction-agencies-addendum": [{ ...AREA_CODE, copyOf: 9 }],
};

export const OVERRIDES: Record<string, WidgetOverride[]> = {
  // Re-docket form (X-1, X-3). The lawyer line lies between the Attorney Address/Phone table (bottom y 342.7) and the Deputy
  // Clerk box (top y 319): label and answer share it. Name, date of birth, SSN, phone and street keep their place and only shrink.
  redocket: [
    { index: 0, was: "Redocket_SeeBelowB*t*182735", rect: [177.3, 355, 303.3, 381], why: "kept level with its label \"Attorney Address:\" (one line)" },
    { index: 1, was: "Redocket_SeeBelowB*t*182734", rect: [450.7, 355, 567.3, 381], why: "kept level with its label \"Attorney Phone #\" (one line)" },
    { index: 3, was: "AttorneyB", rect: [29, 319.5, 121, 341.2], alignWith: "Attorney_Name_Address_Phone", top: 342.3, appearance: "skip", why: "\"ATTORNEY:\" was wider than its box (cut to \"?ATTORNE\", the rest wrapped out of sight)" },
    { index: 9, was: "Attorney_Name_Address_Phone", rect: [123, 319.5, 580, 341.2], top: 347.5, why: "beside the widened label, clear of the Deputy Clerk box, high enough for two lines" },
    // Lines (top edges): name, birth date, SSN, phone 478.5; address, city, zip 445.5.
    { index: 4, was: "City__State__Zip_Code", rect: [288.5, 446, 434, 466], why: "the city started left of its line (x 288 to 432) and the field ran under the Zip line" },
    { index: 5, was: "Street_Address", rect: [34, 446, 264.7, 466], why: "level with the city" },
    { index: 6, was: "Phone_Number", rect: [478, 479.5, 586, 500], why: "level with the other answers of the row" },
    { index: 7, was: "DOB", rect: [286.7, 479.5, 374, 500], why: "level with the other answers of the row" },
    { index: 8, was: "Full_Name*t*182680", rect: [35.3, 479.5, 274.7, 500], why: "level with the other answers of the row" },
    { index: 10, was: "SSN", rect: [388.7, 479.5, 469.3, 500], why: "level with the other answers of the row" },
  ],
  // Header rules (top edges): case no 697.0, court 679.0, county 661.0, division 643.0; phone line 493.75, birthdate line 472.75.
  "misdemeanor-addendum": [
    // The header box starts at y 720; label and number share the space above it and below the subtitle.
    { index: 0, was: "M_Related_Case _Label*t*182736", rect: [340, 720.5, 471.3, 737.7], alignWith: "M_Other_Ct_No", why: "label touched the subtitle \"(ATTACH TO PETITION AND ORDER)\" in viewers that use the stored appearance" },
    { index: 18, was: "M_Other_Ct_No", rect: [474.7, 720.5, 608, 737.7], top: 747, why: "kept level with the label (widget 0), with room for two lines of a long number" },
    { index: 1, was: "M_Case_Number", rect: onRule(464, 697.0, 575), why: "level with the other header answers" },
    { index: 2, was: "M_Court", rect: onRule(464, 679.0, 575), why: "court text struck through by the rule" },
    { index: 3, was: "M_County", rect: onRule(449, 661.0, 575), why: "county text on the rule" },
    { index: 4, was: "M_Division", rect: onRule(464, 643.0, 575), why: "division text struck through by the rule" },
    { index: 5, was: "Full_Name", rect: onRule(40, 564.5, 307), why: "on its line" },
    { index: 6, was: "Street_Address", rect: onRule(40, 541.5, 307), why: "on its line" },
    { index: 7, was: "Street_Address", rect: onRule(40, 518.5, 307), rename: "City__State__Zip_Code", why: "the capture names this widget Street_Address like the street line above it and prints the street twice; it is the City/State/Zip line (the form has no other city widget), so it gets the city answer" },
    { index: 8, was: "Phone_Number", rect: onRule(40, 493.0, 223.3), why: "on its line" },
    { index: 9, was: "DOB", rect: onRule(140, 472.5, 222), why: "on its line, after the label \"Birthdate:\"" },
    { index: 10, was: "SSN", rect: onRule(304, 472.5, 393), why: "a long value ran past the end of its line" },
    { index: 11, was: "M_Other_Ct_No", ...twoOnRule(160, 282.5, 307, 27), why: "a long case number did not fit its line" },
    { index: 12, was: "M_Other_Ct_Chg_1", ...twoOnRule(112, 243.5, 299), why: "a long charge did not fit its line" },
    { index: 14, was: "M_Other_Ct_Chg_2", ...twoOnRule(112, 214.5, 299), why: "a long charge did not fit its line" },
    { index: 15, was: "M_Other_Ct_Chg_3", ...twoOnRule(112, 185.5, 299), why: "a long charge did not fit its line" },
    { index: 16, was: "M_Other_Ct_Chg_4", ...twoOnRule(112, 156.5, 299), why: "a long charge did not fit its line" },
    { index: 17, was: "M_Other_Ct_Chg_5", ...twoOnRule(112, 128.0, 299), why: "a long charge did not fit its line" },
    { index: 13, was: "M_Other_Ct_Chg_6", ...twoOnRule(112, 99.0, 299), why: "a long charge did not fit its line" },
  ],
  // Same header rules as the misdemeanor addendum.
  "misdemeanor-agencies-addendum": [
    { index: 0, was: "M_Related_Case _Label", rect: [301, 720.5, 422.5, 737.7], alignWith: "M_Other_Ct_No*t*182737", why: "level with the number" },
    { index: 1, was: "M_Other_Ct_No*t*182737", rect: [424, 720.5, 608, 737.7], top: 747, why: "a long case number did not fit: wider, with room for two lines" },
    { index: 11, was: "M_Court", rect: onRule(464, 679.0, 575), why: "court text on the rule" },
    { index: 12, was: "M_Case_Number", rect: onRule(464, 697.0, 575), why: "case number text on the rule" },
    { index: 10, was: "M_County", rect: onRule(449, 661.0, 575), why: "county text on the rule" },
    { index: 9, was: "M_Division", rect: onRule(464, 643.0, 575), why: "division text struck through by the rule" },
    { index: 8, was: "Full_Name", rect: onRule(40, 564.5, 307), why: "on its line" },
    { index: 7, was: "Street_Address", rect: onRule(40, 541.5, 307), why: "on its line" },
    { index: 6, was: "City__State__Zip_Code", rect: onRule(40, 518.5, 307), why: "on its line" },
    { index: 4, was: "DOB", rect: onRule(140, 472.5, 222), why: "birthdate on the rule and touching the label \"Birthdate:\"" },
    { index: 5, was: "Phone_Number", rect: onRule(40, 493.0, 222.7), why: "phone text on the rule (the \"( )\" that pdftotext finds at x 40 to 64 on the misdemeanor forms is not visible)" },
    { index: 3, was: "SSN", rect: onRule(304, 472.5, 393), why: "a long value ran past the end of its line" },
  ],
  // The related-case label and number are moved right of the title ("PROCEEDINGS" ends at x 490), label above number.
  "non-conviction-addendum": [
    { index: 1, was: "NC_Related_Case_Label", rect: [497, 752, 607, 770], why: "label overprinted the title word PROCEEDINGS (x 386 to 490)" },
    { index: 0, was: "NC_other_Ct_Case_No", rect: [497, 733, 611, 751], why: "case number sat under the label's old position; kept under the label" },
    // Header rules (top edges): case no 705.5, court 685.5, county 665.5, division 645.5.
    { index: 3, was: "NC_Court", rect: onRule(444.5, 685.5, 575), why: "on its line" },
    { index: 4, was: "NC_County", rect: onRule(453, 665.5, 575), why: "county touched its label" },
    { index: 5, was: "NC_Division", rect: onRule(455, 645.5, 575), why: "on its line" },
    { index: 2, was: "NC_Case_No", rect: onRule(466, 705.5, 575), why: "a long case number did not fit: the whole line" },
    { index: 14, was: "NC_other_Ct_Case_No", ...twoOnRule(149, 354.5, 288, 27), why: "a long case number did not fit its line" },
    { index: 15, was: "NC_Other_Chg_1", ...twoOnRule(99.5, 316.0, 286), why: "a long charge did not stand on its line" },
    { index: 16, was: "NC_Other_Chg_2", ...twoOnRule(99.5, 282.5, 316), why: "a long charge did not stand on its line" },
    { index: 17, was: "NC_Other_Chg_3", ...twoOnRule(99.5, 249.0, 316), why: "a long charge did not stand on its line" },
    { index: 18, was: "NC_Other_Chg_4", ...twoOnRule(99.5, 215.0, 309), why: "a long charge did not stand on its line" },
    { index: 19, was: "NC_Other_Chg_5", ...twoOnRule(99.5, 181.5, 316), why: "a long charge did not stand on its line" },
    { index: 20, was: "NC_Other_Chg_6", ...twoOnRule(99.5, 148.0, 316), why: "a long charge did not stand on its line" },
    ...ncHeader({ name: 7, street: 8, city: 9, phone: 10, dob: 11, ssn: 12 }, { name: [38.7, 305.3], street: [40.7, 307.3], city: [40, 300.7], phone: 76, dob: 141, ssn: [318, 420] }, 221.3, 224.7),
  ],
  // The label and the number go on the caption row (y 605 to 623) between "KENTUCKY" (ends x 207.5) and "PLAINTIFF" (from x 423).
  "non-conviction-agencies-addendum": [
    { index: 0, was: "NC_Related_Case_Label", rect: [214, 605, 315, 623], why: "label and number are moved left so the number no longer prints over the printed word PLAINTIFF (x 423 to 476)" },
    { index: 4, was: "NC_other_Ct_Case_No", rect: [308, 605, 421, 623], why: "case number printed over the printed word PLAINTIFF" },
    // Header rules (top edges): case no 705.5, court 685.5, county 665.5, division 645.5.
    { index: 1, was: "NC_Court", rect: onRule(444.5, 685.5, 575), why: "on its line" },
    { index: 2, was: "NC_County", rect: onRule(453, 665.5, 575), why: "county touched its label" },
    { index: 3, was: "NC_Division", rect: onRule(455, 645.5, 575), why: "on its line" },
    { index: 13, was: "NC_Case_No", rect: onRule(466, 705.5, 575), why: "a long case number did not fit: the whole line" },
    ...ncHeader({ name: 6, street: 7, city: 8, phone: 9, dob: 10, ssn: 11 }, { name: [38.7, 305.3], street: [40.7, 307.3], city: [40, 300.7], phone: 76, dob: 141, ssn: [318, 420] }, 221.3, 224.7),
  ],
  // Rules (top edges): case no 734.5, court 714.5, county 694.5, division 674.5, name 612.25, street 594.0, city 576.0,
  // phone 558.0, birthdate/SSN 542.25. The lower-court label (10 pt, 103.4 pt wide) and number go on the caption row and the
  // row below it, between "KENTUCKY" (ends x 229.7) and "PLAINTIFF" (from x 423).
  "felony-agencies-addendum": [
    { index: 0, was: "F_Lower_Ct_Label", rect: [248, 647, 358, 660], appearance: "skip", why: "label (rect y 771 to 786) overprinted the title line (y 769 to 788) at the top of the page, and was 86 pt wide for 103 pt of text, so it wrapped and \"NO.\" was clipped" },
    { index: 1, was: "F_Lower_Ct_Case_No", rect: [248, 633.5, 575, 647], why: "case number (rect y 753 to 768) was printed over the page's top rule (y 755.5) and the title; a long one needs the width of the row" },
    { index: 6, was: "Personal_Information", rect: [344.7, 619, 544, 639], why: "kept clear of the lower-court number above it" },
    { index: 14, was: "F_Addl_Info_case", rect: [362, 566, 576, 601], why: "a long answer was cut: two lines" },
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
