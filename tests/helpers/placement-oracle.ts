// The oracle engine: where an answer must be printed, said only in terms of the printed words of the blank form.
//
// An Expectation names an interview question (or a fixed wording), a page, and relations to printed labels. checkDocument()
// finds every expected answer in the document's answer layer (what was added to the blank form), checks the relations and
// marks the words as accounted for. Whatever is left over was printed somewhere it does not belong.
import type { State } from "../../src/engine/index.ts";
import { answerLayer, extractWords, inkIn, measureInk, rasterize, storedTexts, straightLines, tickBoxes, withStoredAppearances, trimUnderscores, type Box, type Built, type Raster, type Rule, type Word } from "./placement.ts";
import { answerTo, type Question } from "./placement-scenarios.ts";

// ---- geometry of words -------------------------------------------------------------------------------------------------

/** Font size and baseline from a poppler word box (Helvetica / Arial: ascent 0.718, descent 0.207 of the size). */
export const fontSize = (w: Box) => (w.y1 - w.y0) / 0.925;
export const baseline = (w: Box & { base?: number }) => w.base ?? w.y1 - 0.207 * fontSize(w);
/** The visible ink of a word: cap height above the baseline, no descenders. */
export const ink = (w: Box & { inkBox?: Box }): Box => w.inkBox ?? ({ x0: w.x0 + 0.4, x1: w.x1 - 0.4, y0: baseline(w) - 0.69 * fontSize(w), y1: baseline(w) });
export const union = (ws: Box[]): Box => ({ x0: Math.min(...ws.map((w) => w.x0)), y0: Math.min(...ws.map((w) => w.y0)), x1: Math.max(...ws.map((w) => w.x1)), y1: Math.max(...ws.map((w) => w.y1)) });

/** Letters compared between what was typed and what is printed: no spaces, no parentheses, one kind of apostrophe. */
const squeeze = (s: string) => s.replace(/[\s()]/g, "").replace(/[\u2018\u2019]/g, "'");

export interface Hit {
  words: Word[];
  lines: Word[][];
}

const sameLine = (a: Word, b: Word, tol = 4) => Math.abs(baseline(a) - baseline(b)) <= tol;

/**
 * Every place where `phrase` stands in `words`: word after word to the right, or on at the start of a following line.
 * `gap` = widest space (points) allowed between two words of a line, `drop` = farthest next line.
 */
export function findPhrase(words: Word[], phrase: string, { gap = 14, drop = 40 } = {}): Hit[] {
  const target = squeeze(phrase);
  const items = words.map((w) => ({ w, s: squeeze(w.text) })).filter((x) => x.s !== "");
  const starts = items.filter((x) => !items.some((o) => o !== x && sameLine(o.w, x.w) && o.w.x1 <= x.w.x0 + 1.5 && x.w.x0 - o.w.x1 < 14));
  const isStart = new Set(starts);
  const hits: Hit[] = [];
  const extend = (chain: typeof items, at: number): typeof items | null => {
    if (at === target.length) return chain;
    const last = chain[chain.length - 1]!.w;
    const fits = (x: (typeof items)[number]) => !chain.includes(x) && target.startsWith(x.s, at);
    const right = items.filter((x) => fits(x) && sameLine(x.w, last) && x.w.x0 >= last.x1 - 1.5 && x.w.x0 - last.x1 <= gap).sort((a, b) => a.w.x0 - b.w.x0);
    const below = items
      .filter((x) => fits(x) && isStart.has(x) && baseline(x.w) > baseline(last) + 4 && baseline(x.w) <= baseline(last) + drop)
      .sort((a, b) => baseline(a.w) - baseline(b.w) || a.w.x0 - b.w.x0);
    for (const x of [...right, ...below]) {
      const done = extend([...chain, x], at + x.s.length);
      if (done) return done;
    }
    return null;
  };
  for (const x of items) {
    if (!target.startsWith(x.s)) continue;
    const chain = extend([x], x.s.length);
    if (!chain) continue;
    const lines: Word[][] = [];
    for (const { w } of chain) {
      const line = lines[lines.length - 1];
      if (line && sameLine(line[0]!, w)) line.push(w);
      else lines.push([w]);
    }
    hits.push({ words: chain.map((c) => c.w), lines });
  }
  return hits;
}

// ---- the printed form --------------------------------------------------------------------------------------------------

export interface PrintedPage {
  page: number;
  width: number;
  height: number;
  /** The blank form's own words, underscores removed. */
  words: Word[];
  rules: Rule[];
  verticals: Rule[];
  raster: Raster;
}

export interface LabelSpec {
  text: string;
  /** Which one, in reading order, when the words are printed several times. Default 1. */
  nth?: number;
  column?: "left" | "right";
  /** Only labels printed under this one. */
  under?: string;
}
export type Label = string | LabelSpec;

const labelCache = new WeakMap<PrintedPage, Map<string, Hit>>();

/** The printed label; throws when the form does not print it (a mistake in the oracle, or a changed form). */
export function locate(p: PrintedPage, label: Label): Hit {
  const spec = typeof label === "string" ? { text: label } : label;
  let cache = labelCache.get(p);
  if (!cache) labelCache.set(p, (cache = new Map()));
  const key = JSON.stringify(spec);
  const known = cache.get(key);
  if (known) return known;
  const top = spec.under === undefined ? -1 : baseline(locate(p, spec.under).words.at(-1)!);
  const hits = findPhrase(p.words, spec.text, { gap: 30, drop: 24 })
    .filter((h) => (spec.column === undefined || (h.words[0]!.x0 > p.width * 0.5) === (spec.column === "right")) && baseline(h.words[0]!) > top + 2)
    .sort((a, b) => (sameLine(a.words[0]!, b.words[0]!) ? a.words[0]!.x0 - b.words[0]!.x0 : baseline(a.words[0]!) - baseline(b.words[0]!)));
  const hit = hits[(spec.nth ?? 1) - 1];
  if (!hit) throw new Error(`page ${p.page + 1}: the form does not print ${key}`);
  cache.set(key, hit);
  return hit;
}

// ---- relations ---------------------------------------------------------------------------------------------------------

/** null when satisfied, else what is wrong. */
export type Relation = (p: PrintedPage, hit: Hit) => string | null;

export interface LineTolerance {
  /** How far the answer may stand above / below the label's line (baselines, points). */
  up?: number;
  down?: number;
}

const name = (l: Label) => JSON.stringify(typeof l === "string" ? l : l.text + (l.column ? ` (${l.column})` : "") + (l.nth ? ` #${l.nth}` : ""));
const pt = (n: number) => n.toFixed(1);
const printedBetween = (p: PrintedPage, y: number, x0: number, x1: number, skip: Word[]) =>
  p.words.find((w) => !skip.includes(w) && !/^[()\s]*$/.test(w.text) && Math.abs(baseline(w) - y) < 5 && w.x0 >= x0 - 1 && w.x1 <= x1 + 1);

function onLine(p: PrintedPage, hit: Hit, label: Hit, labelWord: Word, l: Label, { up = 9, down = 3 }: LineTolerance): string | null {
  void p;
  void label;
  const d = baseline(hit.lines[0]![0]!) - baseline(labelWord);
  return d < -up || d > down ? `is ${pt(Math.abs(d))} pt ${d < 0 ? "above" : "below"} the line of ${name(l)}` : null;
}

/** On the label's line, after it, with no other printed word in between, and ending before the next printed word. */
export const rightOfLabel = (label: Label, tol: LineTolerance & { gap?: number } = {}): Relation => (p, hit) => {
  const l = locate(p, label);
  const last = l.words.at(-1)!;
  const first = hit.lines[0]![0]!;
  const line = onLine(p, hit, l, last, label, tol);
  if (line) return line;
  if (first.x0 < last.x1 - 2) return `starts left of the end of ${name(label)}`;
  if (first.x0 - last.x1 > (tol.gap ?? 60)) return `is ${pt(first.x0 - last.x1)} pt right of ${name(label)}`;
  if (printedBetween(p, baseline(last), last.x1, first.x0, l.words)) return `another printed word stands between ${name(label)} and the answer`;
  const end = hit.lines[0]!.at(-1)!.x1;
  const next = p.words.find((w) => !l.words.includes(w) && Math.abs(baseline(w) - baseline(last)) < 5 && w.x0 > last.x1 && !/^[()\s]*$/.test(w.text) && w.x0 < end - 1 && w.x1 > first.x0);
  return next ? `runs into the printed word ${JSON.stringify(next.text)}` : null;
};

/** On the label's line, before it (a rule with its caption at the end). */
export const leftOfLabel = (label: Label, tol: LineTolerance = {}): Relation => (p, hit) => {
  const l = locate(p, label);
  const first = l.words[0]!;
  const line = onLine(p, hit, l, first, label, tol);
  if (line) return line;
  const end = hit.lines[0]!.at(-1)!.x1;
  if (end > first.x0 + 1) return `runs into or past ${name(label)}`;
  return printedBetween(p, baseline(first), end, first.x0, l.words) ? `another printed word stands between the answer and ${name(label)}` : null;
};

/** The first line of the answer is the next thing under the label: at most `within` pt lower. */
export const belowLabel = (label: Label, within: number): Relation => (p, hit) => {
  const d = baseline(hit.words[0]!) - baseline(locate(p, label).words.at(-1)!);
  return d <= 4 || d > within ? `starts ${pt(d)} pt below ${name(label)} (allowed: 4 to ${within})` : null;
};

/** On the rule whose small caption is printed underneath: `within` pt above the caption; it may overrun the rule by `left` / `right` pt. */
export const aboveLabel = (label: Label, within: number, left = 3, right = 3): Relation => (p, hit) => {
  const l = locate(p, label);
  const d = baseline(l.words[0]!) - baseline(hit.words.at(-1)!);
  if (d <= 3 || d > within) return `is ${pt(d)} pt above ${name(label)} (allowed: 3 to ${within})`;
  const cap = union(l.words);
  const rule = p.rules.find((r) => r.y < cap.y1 && r.y > baseline(hit.words.at(-1)!) - 2 && r.x0 <= cap.x0 + 2 && r.x1 >= cap.x1 - 2);
  const box = union(hit.words);
  return rule && (box.x0 < rule.x0 - left || box.x1 > rule.x1 + right) ? `is not over the rule of ${name(label)}` : null;
};

/** Higher on the page than the label. */
export const above = (label: Label): Relation => (p, hit) =>
  baseline(hit.words.at(-1)!) < baseline(locate(p, label).words[0]!) - 4 ? null : `reaches down to the line of ${name(label)}`;

/** Every line of the answer sits on a printed rule that is as long as the line (it may start `left` pt before the rule). */
export const onRuleUnder = (up = 9, left = 3): Relation => (p, hit) => {
  for (const line of hit.lines) {
    const box = union(line);
    const y = baseline(line[0]!);
    const rule = p.rules.find((r) => r.y >= y - 1 && r.y <= y + up && r.x0 <= box.x0 + left && r.x1 >= box.x1 - 3);
    if (!rule) return `no printed rule under ${JSON.stringify(line[0]!.text)}`;
  }
  return null;
};

/** Every line of the answer uses its own rule, consecutive ones, none skipped. */
export const consecutiveLines = (pitch: number): Relation => (_, hit) => {
  for (let i = 1; i < hit.lines.length; i++) {
    const d = baseline(hit.lines[i]![0]!) - baseline(hit.lines[i - 1]![0]!);
    if (d > pitch) return `leaves a gap of ${pt(d)} pt between two lines`;
  }
  return null;
};

/** Between the vertical lines of the table cell that starts right after the label's cell. */
export const insideBox = (): Relation => (p, hit) => {
  const b = union(hit.words);
  const crossed = p.verticals.find((v) => v.x0 < b.y1 && v.x1 > b.y0 && v.y > b.x0 + 1 && v.y < b.x1 - 1);
  return crossed ? "crosses a line of the box" : null;
};

/** The first word stands between the printed parentheses of a phone line, the rest after them. */
export const areaCodeInParentheses = (label: Label): Relation => (p, hit) => {
  const l = locate(p, label).words[0]!;
  const near = p.words.filter((w) => Math.abs(baseline(w) - baseline(l)) < 8);
  const open = near.filter((w) => w.text.includes("(")).sort((a, b) => a.x0 - b.x0)[label === "Telephone:" ? 0 : 0];
  const close = near.filter((w) => w.text.includes(")") && open && w.x1 > open.x0).sort((a, b) => a.x0 - b.x0)[0];
  if (!open || !close) return "the form prints no parentheses here";
  const [code, ...rest] = hit.words;
  if (code!.x0 < open.x0 || code!.x1 > close.x1 + 1) return "the area code is not between the printed parentheses";
  return rest.length === 0 || rest[0]!.x0 < close.x1 - 1.5 ? "the number is not after the printed parentheses" : null;
};

/** Beside a label with no caption of its own: within these distances of its first word. */
export const near = (label: Label, dx: [number, number], dy: [number, number]): Relation => (p, hit) => {
  const l = locate(p, label).words[0]!;
  const x = hit.words[0]!.x0 - l.x0;
  const y = baseline(hit.words[0]!) - baseline(l);
  return x < dx[0] || x > dx[1] || y < dy[0] || y > dy[1] ? `is ${pt(x)}, ${pt(y)} pt from ${name(label)}` : null;
};

export const all = (...rs: Relation[]): Relation => (p, hit) => {
  for (const r of rs) {
    const e = r(p, hit);
    if (e) return e;
  }
  return null;
};

// ---- expectations ------------------------------------------------------------------------------------------------------

/** How a typed answer may read on the form; the typed text itself when absent. */
export type Printed = (typed: string) => string | string[];

export interface Expectation {
  /** What it is, for messages. */
  what: string;
  /** 1-based page. */
  page: number;
  /** The question whose answer goes here, or `fixed` wording. */
  q?: Question;
  fixed?: string;
  /** Choice answers and committed petitions: the expected wording itself (undefined: not answered, nothing printed). */
  value?: string | undefined;
  as?: Printed;
  at: Relation;
  /** Widest space allowed inside the answer (split boxes). */
  gap?: number;
  /** Committed petition the answer comes from (documents offered after the petitions). */
  item?: number;
}

export interface Opened {
  built: Built;
  pages: PrintedPage[];
  /** Words added to the blank form, per page. */
  added: Word[][];
}

const blankCache = new Map<Uint8Array, Promise<{ pages: PrintedPage[]; own: Word[][] }>>();
const openBlank = (blank: Uint8Array) => {
  let b = blankCache.get(blank);
  if (!b)
    blankCache.set(
      blank,
      (b = (async () => {
        const rasters = rasterize(blank);
        const own = extractWords(await answerLayer({ bytes: blank, blank }));
        const pages = extractWords(blank).map((words, page) => {
          const raster = rasters[page]!;
          return {
            page,
            width: raster.width / 2,
            height: raster.height / 2,
            words: measureInk(trimUnderscores(words), raster),
            rules: straightLines(raster, page, false),
            verticals: straightLines(raster, page, true),
            raster,
          };
        });
        return { pages, own };
      })()),
    );
  return b;
};

export async function open(built: Built): Promise<Opened> {
  const { pages, own } = await openBlank(built.blank);
  const layer = extractWords(await answerLayer(built));
  const same = (a: Word, b: Word) => a.text === b.text && Math.abs(a.x0 - b.x0) < 0.5 && Math.abs(a.y0 - b.y0) < 0.5;
  // Words the blank's own fields show (captions the court put in read-only fields) are the form's, not answers.
  return { built, pages, added: layer.map((ws, i) => ws.filter((w) => !own[i]!.some((o) => same(o, w)))) };
}

/** The document as a viewer shows it that draws the appearances stored in the file; the same `doc` when there is no difference. */
export async function openStored(doc: Opened): Promise<Opened> {
  const stored = await withStoredAppearances(doc.built);
  return stored ? open(stored) : doc;
}

/** Tick marks drawn as characters are checked by the tick-box tests, not as text. */
export const isTickGlyph = (w: Word) => /^[\u2713\u2714\u2715\u2716\u2717\u2718\u25A0\u25CF]$/.test(w.text);

/** Problems found, one line each; empty when every expected answer is in its place and nothing else is printed. */
export function checkDocument(doc: Opened, state: State, expected: Expectation[], ignore: (w: Word) => boolean = isTickGlyph): string[] {
  const problems: string[] = [];
  const claimed = new Set<Word>();
  for (const e of expected) {
    const typed = e.fixed ?? (e.q ? answerTo(state, e.q, e.item) : e.value);
    if (typed === undefined || typed === "") continue;
    const printed = e.as ? e.as(typed) : typed;
    const p = doc.pages[e.page - 1];
    if (!p) {
      problems.push(`${e.what}: no page ${e.page}`);
      continue;
    }
    const free = doc.added[e.page - 1]!.filter((w) => !claimed.has(w));
    const hits = (Array.isArray(printed) ? printed : [printed]).flatMap((t) => findPhrase(free, t, e.gap === undefined ? {} : { gap: e.gap }));
    const reasons: string[] = [];
    const good = hits.find((h) => {
      const r = e.at(p, h);
      if (r) reasons.push(r);
      return !r;
    });
    if (good) good.words.forEach((w) => claimed.add(w));
    else problems.push(`p${e.page} ${e.what}: ${hits.length ? `printed in the wrong place: it ${reasons.join("; it ")}` : "not printed (complete) on this page"}`);
  }
  doc.added.forEach((ws, i) => {
    const left = ws.filter((w) => !claimed.has(w) && !ignore(w) && squeeze(w.text) !== "");
    if (left.length) problems.push(`p${i + 1}: printed where no answer belongs: ${left.slice(0, 6).map((w) => `${JSON.stringify(w.text)} at ${pt(w.x0)},${pt(baseline(w))}`).join(", ")}${left.length > 6 ? ` and ${left.length - 6} more` : ""}`);
  });
  return problems;
}

// ---- containment and collisions ----------------------------------------------------------------------------------------

const overlap = (a: Box, b: Box) => Math.min(Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** Answers off the page, over the form's own words, or over one another. */
export function collisions(doc: Opened, ignore: (w: Word) => boolean = isTickGlyph): string[] {
  const out: string[] = [];
  doc.added.forEach((ws, i) => {
    const p = doc.pages[i]!;
    const words = ws.filter((w) => !ignore(w));
    // Glyphs of the forms' box fonts ("q", "\uF071") and the seal are not text an answer could hide.
    const printed = p.words.filter((w) => !/^[q\uE000-\uF8FF\s]$/.test(w.text));
    words.forEach((w, k) => {
      const a = ink(w);
      if (a.x0 < 0 || a.y0 < 0 || a.x1 > p.width || a.y1 > p.height) out.push(`p${i + 1}: ${JSON.stringify(w.text)} leaves the page`);
      const over = printed.find((q) => overlap(a, ink(q)) > 0.75);
      if (over) out.push(`p${i + 1}: ${JSON.stringify(w.text)} is printed over the form's ${JSON.stringify(over.text)}`);
      const other = words.slice(k + 1).find((q) => overlap(a, ink(q)) > 0.75);
      if (other) out.push(`p${i + 1}: ${JSON.stringify(w.text)} and ${JSON.stringify(other.text)} overlap`);
    });
  });
  return out;
}

/** Printed text of a tick box: the form's words to the right of it, on its line and as far as `length` characters. */
export function statementAt(p: PrintedPage, box: Box, length = 90): string {
  const mid = (box.y0 + box.y1) / 2;
  const line = p.words.filter((w) => w.y0 <= mid + 1 && w.y1 >= mid - 1 && w.x0 >= box.x1 - 3 && !/^[q\uE000-\uF8FF]$/.test(w.text)).sort((a, b) => a.x0 - b.x0);
  if (line.length === 0) return "";
  const y = baseline(line[0]!);
  const rest = p.words
    .filter((w) => baseline(w) > y + 4 && baseline(w) < y + 40)
    .sort((a, b) => (sameLine(a, b) ? a.x0 - b.x0 : baseline(a) - baseline(b)));
  return [...line, ...rest].map((w) => w.text).join(" ").slice(0, length);
}

// ---- fillable documents: fields against print, tick boxes against print ------------------------------------------------

/** Smallest type the filler may use. */
export const SMALLEST = 6;

/** In a fillable document: a word cut by its field, a field whose value is not what is drawn in it, type under 6 pt. */
export async function fieldProblems(doc: Opened, ignore: (w: Word) => boolean = isTickGlyph): Promise<string[]> {
  const out: string[] = [];
  // Read-only captions of the court's blank keep their value: they are the form's printing, not an answer (not in `added`).
  const own = await storedTexts(doc.built.blank);
  const fields = (await storedTexts(doc.built.bytes)).filter((f) => !own.some((o) => o.value !== "" && o.value === f.value && o.page === f.page && o.x0 === f.x0 && o.y0 === f.y0));
  doc.added.forEach((ws, i) => {
    const here = fields.filter((f) => f.page === i && f.value.trim() !== "");
    const shown = new Map(here.map((f) => [f, [] as Word[]]));
    for (const w of ws) {
      if (ignore(w)) continue;
      if (fontSize(w) < SMALLEST - 0.05) out.push(`p${i + 1}: ${JSON.stringify(w.text)} is set in ${pt(fontSize(w))} pt`);
      const a = ink(w);
      const x = (a.x0 + a.x1) / 2;
      const y = (a.y0 + a.y1) / 2;
      const home = here.filter((f) => squeeze(f.value).includes(squeeze(w.text))).sort((f, g) => distance(f, x, y) - distance(g, x, y))[0];
      if (!home) {
        out.push(`p${i + 1}: ${JSON.stringify(w.text)} is drawn but in no field's value`);
        continue;
      }
      shown.get(home)!.push(w);
      if (a.x0 < home.x0 - 1 || a.x1 > home.x1 + 1 || a.y0 < home.y0 - 1 || a.y1 > home.y1 + 1) out.push(`p${i + 1}: ${JSON.stringify(w.text)} is cut off by the edge of its field`);
    }
    for (const [f, words] of shown) if (squeeze(f.value) !== words.map((w) => squeeze(w.text)).join("")) out.push(`p${i + 1}: the value stored at ${pt(f.x0)},${pt(f.y0)} is not (completely) what is drawn there`);
  });
  return out;
}
const distance = (b: Box, x: number, y: number) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));

/** Words present on both documents but more than `tolerance` pt apart, or on only one of them. */
export function movedWords(a: Opened, b: Opened, tolerance = 2.1): string[] {
  const out: string[] = [];
  a.added.forEach((ws, i) => {
    const rest = b.added[i]!.filter((w) => !isTickGlyph(w));
    for (const w of ws.filter((x) => !isTickGlyph(x))) {
      const k = rest.findIndex((o) => o.text === w.text && Math.abs(o.x0 - w.x0) <= tolerance && Math.abs(baseline(o) - baseline(w)) <= tolerance);
      if (k >= 0) rest.splice(k, 1);
      else out.push(`p${i + 1}: ${JSON.stringify(w.text)} is not at the same place in the other version`);
    }
    out.push(...rest.map((w) => `p${i + 1}: ${JSON.stringify(w.text)} is only in the other version`));
  });
  return out;
}

export interface Ticked {
  page: number;
  statement: string;
}
/** The boxes that are ticked, by the printed words to their right: by field state (fillable documents only) and by ink. */
export async function ticks(doc: Opened): Promise<{ byState: Ticked[]; byInk: Ticked[] }> {
  const statement = (b: Box & { page: number }): Ticked => ({ page: b.page + 1, statement: statementAt(doc.pages[b.page]!, b, 170) });
  const boxes = await tickBoxes(doc.built.blank);
  const now = rasterize(doc.built.bytes);
  const byInk = boxes.filter((b) => inkIn(now[b.page]!, b).count > inkIn(doc.pages[b.page]!.raster, b).count + 12).map(statement);
  return { byState: (await tickBoxes(doc.built.bytes)).filter((b) => b.on).map(statement), byInk };
}

/** The form's own words that can no longer be read on the filled document. */
export function hiddenPrint(doc: Opened): string[] {
  const now = rasterize(doc.built.bytes);
  return doc.pages.flatMap((p, i) =>
    p.words.filter((w) => inkIn(now[i]!, w.inkBox!).count < 0.6 * inkIn(p.raster, w.inkBox!).count).map((w) => `p${i + 1}: the form's ${JSON.stringify(w.text)} is covered`),
  );
}

export const plainText = (doc: Opened): string => doc.added.map((ws) => ws.map((w) => w.text).join(" ")).join("\n");
