// Non-conviction petition and order (AOC-497.2, AOC-497) and their addenda: every answer in its printed place.
import { describe, expect, it } from "vitest";
import { ticks } from "../helpers/placement-oracle.ts";
import { SCENARIOS, run, scenario } from "../helpers/placement-scenarios.ts";
import { describeScenario, opened, unmentioned } from "../helpers/placement-suite.ts";
import { squeezed } from "./oracle/common.ts";
import { oracleFor } from "./oracle/index.ts";
import { ENDINGS } from "./oracle/non-conviction.ts";

const covering = new Set(["non-conviction-acquittal", "non-conviction-longest", "non-conviction-agencies-overflow-other-court"]);
for (const s of SCENARIOS.filter((s) => s.name.startsWith("non-conviction-")))
  describeScenario(s, { oracle: (key, session) => oracleFor(key, session.state), covering: (x) => covering.has(x.name) });

describe("non-conviction: how the case ended", () => {
  for (const [name, statement] of Object.entries(ENDINGS))
    it(`${name}: ticks only "${statement}", and nothing on the order`, async () => {
      const s = scenario(name);
      const session = run(s.path);
      const offered = session.offered.find((o) => /^8(\*|$)/.test(o.globalTemplateId))!;
      const { byState, byInk } = await ticks(await opened(s, session, offered));
      expect(byInk).toEqual(byState);
      expect(byState.map((t) => t.page)).toEqual([1]);
      expect(squeezed(byState[0]!.statement).startsWith(squeezed(statement)), byState[0]!.statement).toBe(true);
      const preview = await ticks(await opened(s, session, offered, false));
      expect(preview.byInk).toEqual(byState);
    });
});

describe("non-conviction: answers with no blank on the form", () => {
  it("are only the extra identifying information and the lawyer; the other court is on the addendum", () => {
    const s = run(scenario("non-conviction-other-court").path);
    const left = unmentioned(s, [...oracleFor("non-conviction", s.state), ...oracleFor("non-conviction-addendum", s.state)]);
    expect(left.map((x) => x.slice(0, 3))).toEqual(["S03", "S10"]);
    expect(unmentioned(s, oracleFor("non-conviction", s.state)).filter((x) => x.startsWith("S28"))).toHaveLength(7);
  });
});
