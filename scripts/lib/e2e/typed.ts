// Independent check: what the driver TYPED must be readable in the PDF. This file holds everything that check assumes, so
// that it can be read in one place: which questions have a blank on which document, and the few deliberate transformations.
// It does not use the mappings or builders under test.
import constants from "../../../src/pdf/petition/constants.json" with { type: "json" };
import { extractedText } from "./compare.ts";

const id = (...n: (number | string)[]) => n.map((x) => (typeof x === "number" || /^[0-9a-f]{32}$/.test(x) ? `___ivn_${x}` : x));
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// ---- which answers have a blank on which document -------------------------------------------------------------------
// Personal information: 4 name, 5 street, 6 city/state/zip, 7 phone, 8 birth date, 9 SSN, 12 other information, 196 lawyer.
const PERSON = id(4, 5, 6, 7, 8, 9);
/** Questions asked once, before the petition loop. */
export const GLOBAL_VARS = new Set(id(4, 5, 6, 7, 8, 9, 12, 196));

const M_OTHER = id(
  "006448ae648a46bdbc5f773d7cdaea7f",
  "c911ee02232d47759a98590e30994495",
  "3272eae1d952489caf2eabf8c9008992",
  "83782672a3354be78ffa464078640b24",
  "f01d63376f934432993741d460d1926f",
  "10096f8cd4a04163a6ae9026e79a895f",
  "3cff06ec0ef54b43a1fc8675055f96de",
);
const NC_OTHER = id(
  "f4799555b27345bab116f370d633f583",
  "1d5b6d05b44740bb837be4cef48f6491",
  "cec33f8f3cb149c4a9f2501bcd7a5c45",
  "01f2aded016f46e18f229ce85b85b8b3",
  "a6a45f1cff7f46368ec98a4837378b7b",
  "25b47dcf5a454101adf6e2df0b223b87",
  "7adeeddbc8534344adddf1da3b83bbb8",
);
// The fee waiver caption (only when the session has exactly one petition): case number, county, division of each flow.
export const CAPTION_VARS = id(22, 33, 34, 87, 89, 90, 121, 123, 124);

export const BLANKS: Record<string, string[]> = {
  felony: [...PERSON, ...id(22, 33, 34, 35, 36, ...range(48, 54), ...range(506, 512), ...range(68, 74), 187, "x_installment_amount", "x_installment_other")],
  misdemeanor: [...PERSON, ...id(87, 89, 90, 91, 92, ...range(514, 519), 158, 159, 168)],
  "non-conviction": [...PERSON, ...id(121, 123, 124, 138, 139, ...range(521, 526), 170)],
  "misdemeanor-addendum": [...PERSON, ...id(87, 89, 90), ...M_OTHER],
  "non-conviction-addendum": [...PERSON, ...id(12, 121, 123, 124), ...NC_OTHER],
  "felony-agencies-addendum": [...PERSON, ...id(12, 22, 33, 34, 48, 78, 187)],
  "misdemeanor-agencies-addendum": [...PERSON, ...id(87, 89, 90, M_OTHER[0]!, 168)],
  "non-conviction-agencies-addendum": [...PERSON, ...id(12, 121, 123, 124, NC_OTHER[0]!, 170)],
  "in-forma-pauperis": [...id(4, 5, 6, 7, 8), ...CAPTION_VARS],
  redocket: [...PERSON, ...id(196)],
  "sample-petition": [...PERSON],
};

// ---- transformations -------------------------------------------------------------------------------------------------

const PHONE_VAR = "___ivn_7";
const CITY_VAR = "___ivn_6";
const COUNTY_VARS = new Set(id(33, 89, 123));
const AMOUNT_VAR = "x_installment_amount";
const AGENCIES_VARS = new Set(id(187, 168, 170));
/** The petitions themselves print SEE ADDENDUM for a long agencies list; the list goes on the agencies addendum. */
const PETITIONS = new Set(["felony", "misdemeanor", "non-conviction"]);
const AGENCIES_LIMIT = 250;
const SEE_ADDENDUM = (constants.final as Record<string, string>)["See_Addendum*t*182713"]!;

/** The pieces that must all be present for one typed answer. */
function pieces(v: string, typed: string): string[] {
  if (v === PHONE_VAR) {
    const d = typed.replace(/\D/g, "");
    if (d.length === 10) return [d.slice(0, 3), `${d.slice(3, 6)}-${d.slice(6)}`];
  }
  if (v === CITY_VAR) {
    const m = /^(.+?)\s*,?\s+([A-Za-z]{2}|Kentucky)\s+(\d{5})$/.exec(typed.trim());
    if (m) return [m[1]!, m[2] === "Kentucky" ? "KY" : m[2]!, m[3]!];
  }
  if (v === AMOUNT_VAR) return [typed.trim().replace(/^\$\s*/, "")];
  if (COUNTY_VARS.has(v)) return [typed.replace(/[\s.]+(county|co\.?)\s*$/i, "")];
  return [typed];
}

const squash = (s: string) => s.replace(/\s+/g, "");

export interface Typed {
  var: string;
  value: string;
}

export interface TypedReport {
  checked: number;
  failures: string[];
}

/**
 * `present` are the answers that belong in this document; `absent` are answers that must not be in it (overwritten ones and
 * other petitions'). Failures name the variable only.
 */
export function checkTyped(bytes: Uint8Array, documentKey: string, present: Typed[], absent: Typed[]): TypedReport {
  const blanks = new Set(BLANKS[documentKey] ?? []);
  const text = squash(extractedText(bytes, ["-raw"])) + "\u0000" + squash(extractedText(bytes, ["-layout"])) + "\u0000" + squash(extractedText(bytes, []));
  const lower = text.toLowerCase();
  const has = (v: string, s: string) => (COUNTY_VARS.has(v) ? lower.includes(squash(s).toLowerCase()) : text.includes(squash(s)));
  const out: TypedReport = { checked: 0, failures: [] };
  if (!BLANKS[documentKey]) out.failures.push(`no blank table for document ${documentKey}`);
  for (const t of present) {
    if (!blanks.has(t.var) || t.value.trim() === "") continue;
    out.checked++;
    if (AGENCIES_VARS.has(t.var) && [...t.value].length >= AGENCIES_LIMIT && PETITIONS.has(documentKey)) {
      if (!has(t.var, SEE_ADDENDUM)) out.failures.push(`long agencies list: SEE ADDENDUM wording missing`);
      if (has(t.var, t.value.slice(0, 40))) out.failures.push(`long agencies list (${t.var}) still printed on the petition`);
      continue;
    }
    if (!pieces(t.var, t.value).every((p) => has(t.var, p))) out.failures.push(`typed answer not found in the PDF text: ${t.var}`);
  }
  for (const t of absent) {
    if (!blanks.has(t.var) || t.value.trim().length < 4) continue;
    // A value that is also part of a current answer proves nothing either way.
    if (present.some((p) => squash(p.value).toLowerCase().includes(squash(t.value).toLowerCase()))) continue;
    out.checked++;
    if (has(t.var, t.value)) out.failures.push(`an answer that must not be there is in the PDF: ${t.var}`);
  }
  return out;
}
