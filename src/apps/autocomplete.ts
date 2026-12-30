// Browser autofill hints for text fields, chosen from the AUTHOR's variable name (content `fields[].name`), never from the
// label text. Only names whose meaning is unambiguous get a token; everything else is "off", so a browser does not offer
// to fill a court case number with an address. Sensitive items (date of birth, SSN) are explicitly "off".
// "City__State__Zip_Code" is one box holding three things, which no single autofill token describes, so it is "off" too.
const BY_NAME: Record<string, string> = {
  Full_Name: "name",
  Street_Address: "street-address",
  Phone_Number: "tel",
  USER_EMAIL: "email", // eligibility feedback screen: "Your email."
  User_Email: "email", // petition feedback screen: "Your email (optional)"
};

export function autocompleteFor(name: string | null): string {
  return (name !== null && BY_NAME[name]) || "off";
}

// On-screen keyboard for the same unambiguous fields. Date of birth and ZIP have none on purpose: a numeric keypad has no "/"
// for a date, and the ZIP code shares one box with the city and state.
const MODE_BY_TOKEN: Record<string, "tel" | "email"> = { tel: "tel", email: "email" };

export function inputModeFor(name: string | null): "tel" | "email" | undefined {
  return MODE_BY_TOKEN[autocompleteFor(name)];
}
