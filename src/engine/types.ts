// Types shared by the engine. Pure data: nothing here touches the DOM, the network or the clock.

/** One answer value as stored: boolean (yesnoradio, acknowledgement), string (radio, text, area) or {choice: bool} (checkboxes). */
export type AnswerValue = boolean | string | Record<string, boolean>;
/** Answers keyed by the platform's variable name (`___ivn_N`). */
export type Answers = Record<string, AnswerValue>;

export type FieldDatatype = "note" | "yesnoradio" | "acknowledgement" | "radio" | "checkboxes" | "text" | "area";

export interface Choice {
  value: string;
  label: string;
}

export interface Field {
  var: string;
  datatype: FieldDatatype;
  label: string;
  required: boolean;
  /** A variable name or shortcut name, or null when the field is always shown. */
  showIf: string | null;
  /** Optional compound condition: `showIf <operator> showIfRight` (boolean_and / boolean_or). */
  showIfOperator: string | null;
  showIfRight: string | null;
  choices: Choice[];
  min: number | null;
  max: number | null;
  default: unknown;
}

export interface FilenamePart {
  text?: string;
  var?: string;
}

export interface Attachment {
  templateName: string;
  globalTemplateId: string;
  writable: boolean;
  /** Variable or shortcut name; null = no condition. */
  condition: string | null;
  attachConditionally: boolean;
  filenameParts: FilenamePart[];
}

export type ScreenType = "question" | "info" | "loop_review" | "final";

export interface Screen {
  id: string;
  blockId: string;
  type: ScreenType;
  backButton: boolean;
  fields: Field[];
  attachments: Attachment[];
}

/** Raw shortcut definitions as captured (see docs/<app>/raw/shortcut_definitions.json). Read loosely on purpose. */
export interface ShortcutExpression {
  order?: number;
  leftHandValue?: string;
  rightHandValue?: string;
  operatorIdentifier?: string | null;
  linkingOperatorIdentifier?: string | null;
  leftHandSyntacticType?: string | null;
  rightHandSyntacticType?: string | null;
}

export interface ConditionalBranch {
  order?: string | number;
  value?: string;
  condition?: string;
  valueSyntacticType?: string;
}

export interface ShortcutDefinition {
  mode: "expressions" | "conditional" | string;
  expressions?: ShortcutExpression[];
  fallback?: string;
  conditions?: ConditionalBranch[];
}

export type Shortcuts = Record<string, ShortcutDefinition>;

/** The generated content file (content/apps/<app>.json), the parts the engine reads. */
export interface AppContent {
  app: { key: string; loopVariable?: string | null; nullDisposition?: string | null };
  screens: Screen[];
  shortcuts: Shortcuts;
  strings: Record<string, string>;
}

// ---- Routing DSL (data, so it can be printed for the owner) -----------------

export type Expr =
  | { op: "all"; of: Expr[] }
  | { op: "any"; of: Expr[] }
  | { op: "not"; of: Expr }
  /** answer of `var` equals the string `value` (radio choices, "Yes"/"No" radios) */
  | { op: "eq"; var: string; value: string }
  /** answer of `var` is truthy (yes/no answered Yes, acknowledgement given, text non-empty) */
  | { op: "truthy"; var: string }
  /** `var` was explicitly answered No (value false). An unanswered question is neither truthy nor "no". */
  | { op: "no"; var: string }
  /** checkbox group `var` has `key` ticked */
  | { op: "ticked"; var: string; key: string }
  /** a named shortcut condition is truthy */
  | { op: "shortcut"; name: string };

export interface Rule {
  when: Expr;
  to: string;
}

export interface Route {
  rules: Rule[];
  /** Used when no rule matches. */
  otherwise: string;
  /**
   * Set where `otherwise` is only a PROVISIONAL guess for an unanswered optional question that has not been observed on the
   * live app. `vars` lists the optional variables the guess is about; `why` says what was assumed.
   */
  provisional?: { vars: string[]; why: string };
  /** Same variables, but the unanswered behaviour was checked on the live app; `evidence` names the file. */
  verified?: { vars: string[]; evidence: string };
}

export interface LoopConfig {
  variable: string;
  /** First screen inside the loop (Add and Edit land here). */
  first: string;
  /** The loop review screen. */
  review: string;
  /** Screens that are NOT part of the loop (answers stored globally). Every other screen is inside it. */
  outside: string[];
}

export interface AppDefinition {
  key: string;
  start: string;
  /** Reaching this screen ends the session. */
  end: string;
  loop: LoopConfig | null;
  routing: Record<string, Route>;
  /** variable id -> author's readable name, for printing rules and reports. */
  names: Record<string, string>;
  /** Declarative description of the app's optional feedback screen (data only; the engine itself never reads it). */
  feedback?: FeedbackScreen;
}

/** Which screen asks for feedback and which variables hold what the user typed there. */
export interface FeedbackScreen {
  /** Screen id of the feedback screen. */
  screen: string;
  /** Variable holding the feedback text. */
  message: string;
  /** Variable holding the optional email address. */
  email: string;
  /** The control that says the user wants to leave feedback; omit when the screen has none. */
  optIn?: {
    var: string;
    /** For a checkbox group: the choice key that must be ticked. Omit for a yes/no question that must be answered Yes. */
    key?: string;
  };
}

export interface App {
  content: AppContent;
  def: AppDefinition;
  screenById: Record<string, Screen>;
  screenByBlock: Record<string, Screen>;
}

export function makeApp(content: AppContent, def: AppDefinition): App {
  const screenById: Record<string, Screen> = {};
  const screenByBlock: Record<string, Screen> = {};
  for (const s of content.screens) {
    screenById[s.id] = s;
    screenByBlock[s.blockId] = s;
  }
  return { content, def, screenById, screenByBlock };
}

// ---- Session state (plain, JSON-serialisable) --------------------------------

export interface DraftItem {
  /** Index in `items` this pass will write to (items.length for a new item). */
  index: number;
  answers: Answers;
  /** true = created by Add (or the first pass); false = Edit of an existing item. */
  isNew: boolean;
}

export interface State {
  screen: string;
  /** Answers on screens outside the loop. */
  globals: Answers;
  /** Committed loop items (an item is committed when its pass reaches the review screen). */
  items: Answers[];
  /** The item currently being entered or edited, if any. */
  draftItem: DraftItem | null;
  /** Screens already left, oldest first (for Back). */
  history: string[];
  ended: boolean;
}

export interface FieldErrors {
  /** variable id -> message */
  errors: Record<string, string>;
  /** Summary shown with the errors (validations.required-warning), or null when valid. */
  summary: string | null;
}

export type SubmitResult =
  | { ok: true; state: State }
  | { ok: false; errors: Record<string, string>; summary: string };

export interface OfferedAttachment {
  templateName: string;
  globalTemplateId: string;
  writable: boolean;
  filename: string;
}
