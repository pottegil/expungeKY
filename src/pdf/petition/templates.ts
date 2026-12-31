// Types and keys of the petition-app PDF templates (templates/petition/, built by scripts/build-petition-templates.ts).
// No JSON imports here, so the build script can use it before any generated file exists.

/** Afterpattern global template id (without the "*writable" suffix) -> our template key. */
export const TEMPLATE_KEYS: Record<string, string> = {
  "18": "felony",
  "2": "misdemeanor",
  "11": "misdemeanor-addendum",
  "8": "non-conviction",
  "12": "non-conviction-addendum",
  "9": "in-forma-pauperis",
  "4": "redocket",
  "10": "sample-petition",
  // "Addendum listing agencies to be notified": attached when the agencies answer has 250+ characters (live capture).
  "13": "felony-agencies-addendum",
  "16": "non-conviction-agencies-addendum",
  "17": "misdemeanor-agencies-addendum",
};

/**
 * Documents with no template of their own, printed as a flattened (never fillable) preview of an official form, with that
 * form's mapping and no petition answers. The sample petition is the misdemeanor petition and order without a watermark
 * (X-6, decided 2026-12-30): at its screen only the personal information exists.
 */
export const SAMPLE_FORM: Record<string, string> = { "sample-petition": "misdemeanor" };

/** "18*writable" -> "felony". Throws for an unknown id. */
export function templateKeyFor(globalTemplateId: string): string {
  const key = TEMPLATE_KEYS[globalTemplateId.replace(/\*writable$/, "")];
  if (!key) throw new Error(`No petition template for global template id ${globalTemplateId}`);
  return key;
}

/** One widget of a fillable template, in AcroForm /Fields order. Every widget is its own top-level field (no /Kids). */
export interface TemplateField {
  /** Position in the AcroForm /Fields array. */
  index: number;
  /** Field name (/T). Several widgets share a name (one per page); unnamed widgets have "". */
  name: string;
  type: "text" | "checkbox";
  /** 0-based page index. */
  page: number;
  /** [x1, y1, x2, y2] in PDF user space. */
  rect: [number, number, number, number];
  /** Font size from the field's /DA (text fields), else null. */
  fontSize: number | null;
  /** Ff bit 13 (multiline). Every named text field in the captured templates has it. */
  multiline: boolean;
  /** Name of the checkbox's on appearance state ("Yes"), else null. */
  onState: string | null;
  /**
   * Set on every named text field of the addenda and the re-docket form: the answer is never cut off (fill.ts `fitText`).
   * "line": one line, smaller when wider than the field (never below 6 pt), centred in the field's height.
   * "wrap": as "line" while that stays readable, else several lines in the field grown upwards to `top`.
   * "area": a paragraph from the top of the field, smaller when it does not fit the height.
   */
  fit?: "line" | "wrap" | "area";
  /** "wrap": the field's top edge when the answer takes more than one line. A caption (`alignWith`): how high its capitals may reach. */
  top?: number;
  /** A caption field: its text stands on the same baseline as the first line of the named field. */
  alignWith?: string;
}

export interface PetitionTemplateEntry {
  key: string;
  /** Afterpattern template name (from content/apps/petition.json), e.g. " Misdemeanor  Conviction". */
  templateName: string;
  /** Global template ids served from this file, e.g. ["18", "18*writable"]. */
  globalTemplateIds: string[];
  /** An AcroForm template: finals filled, previews flattened. */
  kind: "fillable";
  file: string;
  sha256: string;
  pages: number;
  pageSizes: { width: number; height: number }[];
  /** The captured sample the template was made from. */
  source: string;
  /** Other captured finals of this template whose field inventory and page content were verified identical to `source`. */
  sameAs: string[];
  /** Captured previews (flattened) of this template; page count and sizes verified equal. */
  previews: string[];
  fields: TemplateField[];
}

export type PetitionTemplateIndex = Record<string, PetitionTemplateEntry>;
