// The checks every document of a scenario goes through, as vitest tests. tests/placement/*.test.ts choose the scenarios.
import { describe, expect, it } from "vitest";
import { checkDocument, collisions, fieldProblems, hiddenPrint, movedWords, open, openStored, plainText, type Expectation, type Opened } from "./placement-oracle.ts";
import { buildDocument, storedTexts, type Offered } from "./placement.ts";
import { redrawProblems } from "./redraw-viewers.ts";
import { answerTo, app, run, type Scenario, type Session } from "./placement-scenarios.ts";
import { templateKeyFor } from "../../src/pdf/petition/templates.ts";
import { OFFICIAL_TEMPLATE_KEYS } from "../../src/apps/petition-documents.ts";

/** No problems: a failure lists them all, one per line. */
export const expectNone = (problems: string[]): void => expect(problems, `\n${problems.join("\n")}\n`).toEqual([]);

const cache = new Map<string, Promise<Opened>>();
/** Documents are built and read once per test file. */
export function opened(s: Scenario, session: Session, offered: Offered, writable?: boolean): Promise<Opened> {
  const id = `${s.name}|${offered.globalTemplateId}|${writable ?? "offered"}`;
  let d = cache.get(id);
  if (!d) cache.set(id, (d = buildDocument(app, session.state, offered, writable).then(open)));
  return d;
}

/** Nothing the program says to itself may be printed or stored. */
const LEAKS = /undefined|\bnull\b|\btrue\b|\bfalse\b|NaN|\[object|\[V\w*\]|___ivn/;

export interface SuiteOptions {
  oracle: (key: string, session: Session) => Expectation[];
  /** Also check that the answers cover none of the form's printing (renders the document: slower). */
  covering?: (s: Scenario) => boolean;
}

export function describeScenario(s: Scenario, { oracle, covering }: SuiteOptions): void {
  const session = run(s.path);
  describe(`${s.name} (${s.note})`, () => {
    for (const offered of session.offered) {
      const key = templateKeyFor(offered.globalTemplateId);
      const fillable = offered.writable ?? offered.globalTemplateId.endsWith("*writable");
      describe(key, () => {
        it("prints every answer beside its label and nothing anywhere else", async () => {
          expectNone(checkDocument(await opened(s, session, offered), session.state, oracle(key, session)));
        });
        it("prints no answer over the form's words, over another answer or off the page", async () => {
          expectNone(collisions(await opened(s, session, offered)));
        });
        it("prints nothing like undefined, true, null or a placeholder", async () => {
          const doc = await opened(s, session, offered);
          expect(plainText(doc)).not.toMatch(LEAKS);
          expect((await storedTexts(doc.built.bytes)).map((f) => f.value).filter((v) => LEAKS.test(v))).toEqual([]);
        });
        if (fillable) {
          it("stores in each field what it draws, uncut, in 6 pt type or larger", async () => {
            expectNone(await fieldProblems(await opened(s, session, offered)));
          });
          it("is just as right in a viewer that draws the appearances stored in the file", async () => {
            const doc = await opened(s, session, offered);
            const stored = await openStored(doc);
            if (stored === doc) return; // no /NeedAppearances: there is only one way to draw it
            expectNone([...checkDocument(stored, session.state, oracle(key, session)), ...collisions(stored)]);
          });
          if (OFFICIAL_TEMPLATE_KEYS.has(key)) {
            it("shows every answer in viewers that redraw fields from their values (Apple, Firefox lists)", async () => {
              expectNone(await redrawProblems((await opened(s, session, offered)).built.bytes));
            });
          }
          it("reads the same as its flattened preview, word for word and place for place", async () => {
            expectNone(movedWords(await openStored(await opened(s, session, offered)), await opened(s, session, offered, false)));
          });
        }
        if (covering?.(s)) {
          it("covers none of the form's own printing", async () => {
            expectNone(hiddenPrint(await opened(s, session, offered)));
          });
        }
      });
    }
  });
}

/** Text answers given in the session that no expectation of `expected` mentions, by question. */
export function unmentioned(session: Session, expected: Expectation[]): string[] {
  const known = new Set(expected.flatMap((e) => (e.q ? [answerTo(session.state, e.q)] : [])));
  const visited = new Set(session.state.history);
  return app.content.screens
    .filter((x) => visited.has(x.id))
    .flatMap((x) =>
      x.fields
        .filter((f) => f.datatype === "text" || f.datatype === "area")
        .filter((f) => {
          const v = session.state.draftItem?.answers[f.var] ?? session.state.globals[f.var];
          return typeof v === "string" && v !== "" && !known.has(v);
        })
        .map((f) => `${x.id} ${f.label.replace(/\*\*/g, "").slice(0, 40)}`),
    );
}
