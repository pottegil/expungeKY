// Types of templates/petition/official/index.json: the petition app's templates built from the official Kentucky court
// blanks (scripts/build-official-templates.ts). No JSON imports here; callers load index.json themselves.

export type OfficialWidgetType = "text" | "checkbox" | "combo";

/** One widget annotation of a template. Its `name` is the full field name, prefixed P (petition), O (order) or F (026). */
export interface OfficialWidget {
  name: string;
  type: OfficialWidgetType;
  /** Page index in the template (petition pages first, then the order's). */
  page: number;
  /** [x1, y1, x2, y2], x1 <= x2 and y1 <= y2, PDF user space. */
  rect: [number, number, number, number];
  /** Font size from the field's /DA; 0 = auto. */
  fontSize: number;
  /** Font resource name from the /DA ("Helv", "ArialMT", ...); "" when none. */
  fontName: string;
  multiline: boolean;
  /** Multi-line fields over printed rules: the y of each rule (PDF user space, top first). The filler puts one line on each. */
  rules?: number[];
  maxLen: number | null;
  /** /Q: 0 left, 1 centre, 2 right. */
  align: number;
  /** Checkboxes: this widget's non-Off appearance state (decoded name; may be "1", "Yes", "4 " ...); else null. */
  onState: string | null;
  /** Combos: [export value, display text] pairs; else null. */
  options: [string, string][] | null;
}

export interface OfficialSource {
  /** The court form number: "496.3", "496.4", "496.2", "496", "497.2", "497", "026". */
  form: string;
  /** File name of the blank in docs/assets/official-forms/kycourts-2026-11-15/. */
  file: string;
  sha256: string;
  pages: number;
}

export interface OfficialTemplateEntry {
  key: string;
  kind: "official";
  file: string;
  sha256: string;
  pages: number;
  pageSizes: { width: number; height: number }[];
  sources: OfficialSource[];
  widgets: OfficialWidget[];
}

export type OfficialTemplateIndex = Record<string, OfficialTemplateEntry>;
