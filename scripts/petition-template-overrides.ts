// Position and name corrections applied by scripts/build-petition-templates.ts to the OLD-path templates that have no
// official source (the addenda). They are layout defects of the old platform's captured forms: a widget on top of the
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
  /** "skip": the appearance is not compared with the capture at all (the width changed, so the wrapping changed). */
  appearance?: "skip";
  why: string;
}

/** [x1, T+0.5, x2, T+17.7] for an underline whose top edge is at T (17.2 pt high: poppler's baseline is 14.9 pt below the top, so its descenders are not clipped). */
const onRule = (x1: number, T: number, x2: number): [number, number, number, number] => [x1, T + 0.5, x2, T + 17.7];

export const OVERRIDES: Record<string, WidgetOverride[]> = {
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
};
