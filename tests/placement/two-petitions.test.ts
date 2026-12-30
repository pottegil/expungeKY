// Two petitions of different kinds in one session: each document carries its own case and the shared personal answers.
import { describe, expect, it } from "vitest";
import { plainText } from "../helpers/placement-oracle.ts";
import { SCENARIOS, petition, run, type PathKey } from "../helpers/placement-scenarios.ts";
import { describeScenario, opened } from "../helpers/placement-suite.ts";
import { oracleFor } from "./oracle/index.ts";

const twos = SCENARIOS.filter((s) => s.name.startsWith("two-petitions-"));
for (const s of twos) describeScenario(s, { oracle: (key, session) => oracleFor(key, session.state) });

describe("nothing of the first petition is on the second one's documents", () => {
  for (const s of twos)
    it(s.name, async () => {
      const session = run(s.path);
      expect(session.state.items).toHaveLength(1);
      const first = Object.values(session.state.items[0]!).filter((v): v is string => typeof v === "string" && /^ZQ|^\d\d\/|^Jefferson$/.test(v));
      expect(first.length).toBeGreaterThan(10);
      for (const offered of session.offered) {
        const words = new Set(plainText(await opened(s, session, offered)).split(/\s+/));
        expect(first.filter((v) => words.has(v))).toEqual([]);
      }
    });
});

describe("the first petition's documents do not change when a second one follows", () => {
  const cases: [PathKey, string][] = [["felonyClassDMultiple", "two-petitions-felony-then-misdemeanor"]];
  for (const [key, name] of cases)
    it(name, () => {
      const alone = run(petition(key));
      const both = run(SCENARIOS.find((s) => s.name === name)!.path);
      expect(both.state.items[0]).toMatchObject(alone.state.draftItem!.answers);
    });
});
