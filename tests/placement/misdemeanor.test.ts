// Misdemeanor petition and order (AOC-496.2, AOC-496) and their addenda: every answer in its printed place.
import { describe, expect, it } from "vitest";
import { ticks } from "../helpers/placement-oracle.ts";
import { SCENARIOS, run, scenario } from "../helpers/placement-scenarios.ts";
import { describeScenario, opened, unmentioned } from "../helpers/placement-suite.ts";
import { squeezed } from "./oracle/common.ts";
import { oracleFor } from "./oracle/index.ts";
import { ITEM_6 } from "./oracle/misdemeanor.ts";

const covering = new Set(["misdemeanor-218A-275", "misdemeanor-longest", "misdemeanor-agencies-overflow-other-court"]);
for (const s of SCENARIOS.filter((s) => s.name.startsWith("misdemeanor-")))
  describeScenario(s, { oracle: (key, session) => oracleFor(key, session.state), covering: (x) => covering.has(x.name) });

describe("misdemeanor: item 6 of the petition", () => {
  for (const [name, statement] of Object.entries(ITEM_6))
    it(`${name}: ticks only "${statement}", and nothing on the order`, async () => {
      const s = scenario(name);
      const session = run(s.path);
      const { byState, byInk } = await ticks(await opened(s, session, session.offered[0]!));
      expect(byInk).toEqual(byState);
      expect(byState.map((t) => t.page)).toEqual([1]);
      expect(squeezed(byState[0]!.statement).startsWith(squeezed(statement)), byState[0]!.statement).toBe(true);
      const preview = await ticks(await opened(s, session, session.offered[0]!, false));
      expect(preview.byInk).toEqual(byState);
    });
});

describe("misdemeanor: answers with no blank on the form", () => {
  it("are only the extra identifying information and the lawyer", () => {
    const s = run(scenario("misdemeanor-218A-275").path);
    expect(unmentioned(s, oracleFor("misdemeanor", s.state))).toEqual([
      expect.stringMatching(/^S02 Any additional Information/),
      expect.stringMatching(/^S03 What is your lawyer/),
      expect.stringMatching(/^S11 Any additional Information/),
    ]);
  });
  it("are, with another court, also that court's case number and charges, which the addendum carries", () => {
    const s = run(scenario("misdemeanor-other-court").path);
    const left = unmentioned(s, [...oracleFor("misdemeanor", s.state), ...oracleFor("misdemeanor-addendum", s.state)]);
    expect(left.map((x) => x.slice(0, 3))).toEqual(["S02", "S03", "S11"]);
    expect(unmentioned(s, oracleFor("misdemeanor", s.state)).filter((x) => x.startsWith("S29"))).toHaveLength(7);
  });
});
