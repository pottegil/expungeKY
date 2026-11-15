// Parsers and list matching for the official-form mappings. Pure. They only split or select what the user typed; they never
// invent or correct text.
import type { PartKind } from "./types.ts";

export interface CityStateZip {
  city: string;
  /** The state as typed ("KY", "Kentucky"); matched to the form's list by the resolver. */
  state: string;
  /** Five digits (a ZIP+4 loses its +4). */
  zip: string;
}

/**
 * Strict split of "City, State Zip": a comma after the city, then a state of letters (a name or a code, comma optional before
 * the ZIP), then a 5-digit ZIP with an optional "-1234". Anything else (no comma, no ZIP, digits in the state) is null.
 */
export function parseCityStateZip(text: string): CityStateZip | null {
  const m = /^([^,\d]+?)\s*,\s*([A-Za-z][A-Za-z. ]*?)\s*,?\s+(\d{5})(?:-\d{4})?$/.exec(text.trim().replace(/\s+/g, " "));
  if (!m) return null;
  const [, city, state, zip] = m;
  return { city: city!.trim(), state: state!.trim(), zip: zip! };
}

export interface PhoneParts {
  area: string;
  /** "555-1234". */
  rest: string;
}

/** Ten digits, optionally with a leading 1 and the usual punctuation ("(502) 555-1234", "1-502-555-1234"). Else null. */
export function parsePhone(text: string): PhoneParts | null {
  const t = text.trim();
  if (t === "" || /[^\d\s().+-]/.test(t)) return null;
  let d = t.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  if (d.length !== 10) return null;
  return { area: d.slice(0, 3), rest: `${d.slice(3, 6)}-${d.slice(6)}` };
}

/** Which parser a part belongs to, and which part receives the whole answer when parsing fails. */
export const PART_GROUPS: Record<PartKind, { group: "cityStateZip" | "phone"; fallback: PartKind }> = {
  city: { group: "cityStateZip", fallback: "city" },
  stateCode: { group: "cityStateZip", fallback: "city" },
  zip: { group: "cityStateZip", fallback: "city" },
  areaCode: { group: "phone", fallback: "phoneRest" },
  phoneRest: { group: "phone", fallback: "phoneRest" },
};

/** The text of one part of `answer`; `parsed` is false when the answer could not be split (then only the fallback part has text). */
export function partOf(part: PartKind, answer: string): { text: string; parsed: boolean } {
  const { group, fallback } = PART_GROUPS[part];
  if (group === "cityStateZip") {
    const p = parseCityStateZip(answer);
    if (!p) return { text: part === fallback ? answer.trim() : "", parsed: false };
    return { text: part === "city" ? p.city : part === "stateCode" ? p.state : p.zip, parsed: true };
  }
  const p = parsePhone(answer);
  if (!p) return { text: part === fallback ? answer.trim() : "", parsed: false };
  return { text: part === "areaCode" ? p.area : p.rest, parsed: true };
}

// ---- matching typed text to a combo's options ---------------------------------------------------------------------------

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The typed county without a trailing "County", "Co" or "Co." (case and spacing ignored by the match). */
function stripCounty(s: string): string {
  return s.trim().replace(/[\s.]+(county|co\.?)\s*$/i, "");
}

/** The form's own spelling "Massachusettes" is a typo; people type the right one. */
const STATE_ALIASES: Record<string, string> = { massachusetts: "massachusettes" };

/**
 * The option [export, display] a typed county or state names, or null. County: display name (or export) equal ignoring case,
 * spaces, punctuation and a trailing "County"/"Co."; state: a two-letter code or the full name, same leniency.
 */
export function matchOption(list: "county" | "state", typed: string, options: [string, string][]): [string, string] | null {
  const t = list === "county" ? key(stripCounty(typed)) : key(typed);
  if (t === "") return null;
  const wanted = list === "state" ? (STATE_ALIASES[t] ?? t) : t;
  for (const o of options) {
    if (key(o[1]) === wanted || (list === "state" && key(o[0]) === wanted && o[0].trim() !== "")) return o;
  }
  return null;
}
