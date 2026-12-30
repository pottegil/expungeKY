// Felony application and order (AOC-496.3, AOC-496.4) and the agencies addendum: every answer in its printed place.
import { describe, expect, it } from "vitest";
import { ticks } from "../helpers/placement-oracle.ts";
import { SCENARIOS, hasInstallmentScreen, run, scenario } from "../helpers/placement-scenarios.ts";
import { describeScenario, opened, unmentioned } from "../helpers/placement-suite.ts";
import { squeezed } from "./oracle/common.ts";
import { GROUNDS, INSTALLMENT_FREQUENCY, INSTALLMENT_REQUEST } from "./oracle/felony.ts";
import { oracleFor } from "./oracle/index.ts";

const covering = new Set(["felony-class-d-multiple", "felony-longest", "felony-agencies-overflow-lower-court"]);
for (const s of SCENARIOS.filter((s) => s.name.startsWith("felony-")))
  describeScenario(s, { oracle: (key, session) => oracleFor(key, session.state), covering: (x) => covering.has(x.name) });

describe("felony: the ground for expungement", () => {
  for (const [name, { application, order }] of Object.entries(GROUNDS))
    it(`${name}: ticks only "${application}" and, on the order, "${order}"`, async () => {
      const s = scenario(name);
      const session = run(s.path);
      const { byState, byInk } = await ticks(await opened(s, session, session.offered[0]!));
      expect(byInk).toEqual(byState);
      expect(byState.map((t) => t.page)).toEqual([1, 4]);
      expect(squeezed(byState[0]!.statement).startsWith(squeezed(application)), byState[0]!.statement).toBe(true);
      expect(squeezed(byState[1]!.statement).startsWith(squeezed(order)), byState[1]!.statement).toBe(true);
      const preview = await ticks(await opened(s, session, session.offered[0]!, false));
      expect(preview.byInk).toEqual(byState);
    });
});

describe("felony: answers with no blank on the form", () => {
  it("are only the extra identifying information and the lawyer", () => {
    const s = run(scenario("felony-class-d-multiple").path);
    expect(unmentioned(s, oracleFor("felony", s.state))).toEqual([
      expect.stringMatching(/^S02 Any additional Information/),
      expect.stringMatching(/^S03 What is your lawyer/),
      expect.stringMatching(/^S09 List any additional Information/),
    ]);
  });
});

// Skipped until the interview has the installment screen (S79, block x-installment).
describe.skipIf(!hasInstallmentScreen)("felony: request for an installment payment plan (screen S79)", () => {
  for (const [frequency, words] of Object.entries(INSTALLMENT_FREQUENCY))
    it(`${frequency}: ticks the request and only "${words}"`, async () => {
      const s = scenario(`felony-installment-${frequency.replace(/_/g, "-")}`);
      const session = run(s.path);
      const { byState, byInk } = await ticks(await opened(s, session, session.offered[0]!));
      expect(byInk).toEqual(byState);
      const page3 = byState.filter((t) => t.page === 3);
      expect(page3).toHaveLength(2);
      expect(squeezed(page3.find((t) => squeezed(t.statement).startsWith(squeezed(INSTALLMENT_REQUEST)))?.statement ?? "")).not.toBe("");
      expect(page3.some((t) => squeezed(t.statement).startsWith(squeezed(words)))).toBe(true);
      expect(byState.map((t) => t.page)).toEqual([1, 3, 3, 4]);
    });
  it("ticks nothing on page 3 when no plan is asked for", async () => {
    const s = scenario("felony-single");
    const session = run(s.path);
    const { byInk } = await ticks(await opened(s, session, session.offered[0]!));
    expect(byInk.map((t) => t.page)).toEqual([1, 4]);
  });
});
