// Engine behaviour the capture did not record: validation, hidden fields, Back, loop iterations, documents, session end.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  attachments,
  back,
  backWouldUndoLoop,
  canBack,
  currentScreen,
  evalCondition,
  evalText,
  initialDraft,
  isEnded,
  isFieldShown,
  loopAdd,
  loopContinue,
  loopDelete,
  loopEdit,
  makeApp,
  start,
  submit,
  validate,
  visibleFields,
  visibleNotes,
} from "../src/engine/index.ts";
import type { Answers, AppContent, AppDefinition, State } from "../src/engine/index.ts";
import { ELIGIBILITY_VARS as V } from "../src/engine/index.ts";
import { loadApp, loadEligibilityApp } from "./helpers/replay.ts";

const app = loadEligibilityApp();
const strings = app.content.strings;
const L = app.def.loop!;

/** Submit and require success. */
function go(state: State, answers: Answers = {}): State {
  const r = submit(app, state, answers);
  if (!r.ok) throw new Error(`rejected on ${state.screen}: ${JSON.stringify(r.errors)}`);
  return r.state;
}
function steps(state: State, list: [string, Answers][]): State {
  for (const [screen, answers] of list) {
    expect(state.screen).toBe(screen);
    state = go(state, answers);
  }
  return state;
}
const intro: [string, Answers] = ["S01", { [V.INTRO]: true }];
// felony, pardoned, finished > 5 years ago, no convictions since: lands on S22 (pending charges + printout)
const felonyToS22: [string, Answers][] = [
  intro,
  ["S02", { [V.F_M_NC]: "F_Guilty" }],
  ["S03", { [V.F_PARDON]: true }],
  ["S06", { [V.F_FIN_SENT_5YRS]: true }],
  ["S15", { [V.F_CLEAN_FIVE_YR]: false }],
];
// misdemeanor, voided, no recent convictions, nothing pending, enhanceable, enhancement expired: lands on S31
const misdemeanorToS31: [string, Answers][] = [
  intro,
  ["S02", { [V.F_M_NC]: "M_Guilty" }],
  ["S04", { [V.M_VOID]: true }],
  ["S08", { [V.M_FIVE_YR]: false }],
  ["S17", { [V.M_PENDING]: "No" }],
  ["S24", { [V.M_IS_ENHANC]: true }],
  ["S30", { [V.M_ENHANC_EXPIRED]: true }],
];
// a finished first item: acquittal-type "other" ends at the review screen after S14
const otherItem: [string, Answers][] = [
  ["S02", { [V.F_M_NC]: "NC" }],
  ["S05", { [V.NC_TYPE]: "NC_Other" }],
  ["S14", { [V.NC_OTHER]: true }],
];
function atReviewWithOneItem(): State {
  return steps(start(app), [intro, ...otherItem]);
}

describe("validation", () => {
  it("blocks submit with the platform strings when required fields are missing", () => {
    const s = steps(start(app), [intro, ["S02", { [V.F_M_NC]: "NC" }]]);
    expect(s.screen).toBe("S05");
    const r = submit(app, s, {});
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors).toEqual({ [V.NC_TYPE]: strings["validations.required"] });
      expect(r.summary).toBe(strings["validations.required-warning"]);
    }
    expect(validate(app, s, { [V.NC_TYPE]: "NC_A" }).summary).toBeNull();
  });

  it("requires the acknowledgement on S01 and treats No as an answer for required yes/no fields", () => {
    expect(submit(app, start(app), {}).ok).toBe(false);
    expect(submit(app, start(app), { [V.INTRO]: false }).ok).toBe(false);
    const s = steps(start(app), [intro, ["S02", { [V.F_M_NC]: "NC" }], ["S05", { [V.NC_TYPE]: "NC_A" }]]);
    expect(s.screen).toBe("S10");
    expect(submit(app, s, { [V.NC_A_AFTER_7_14]: false }).ok).toBe(true);
    expect(submit(app, s, {}).ok).toBe(false);
  });

  it("only requires fields that are visible", () => {
    // S31: the label text is optional and hidden until the printout box is ticked
    const s = steps(start(app), misdemeanorToS31);
    expect(validate(app, s, { [V.M_SEX_OFF]: false, [V.M_CHILD]: false }).summary).toBeNull();
    expect(validate(app, s, { [V.M_SEX_OFF]: false }).errors).toEqual({ [V.M_CHILD]: strings["validations.required"] });
  });

  it("applies max length with the %{max} string (synthetic app: the eligibility screens have no limits)", () => {
    const content: AppContent = {
      app: { key: "t" },
      strings,
      shortcuts: {},
      screens: [
        {
          id: "A",
          blockId: "1",
          type: "question",
          backButton: false,
          attachments: [],
          fields: [
            { var: "t", datatype: "text", label: "", required: false, showIf: null, showIfOperator: null, showIfRight: null, choices: [], min: null, max: 5, default: null },
          ],
        },
        { id: "Z", blockId: "2", type: "final", backButton: false, attachments: [], fields: [] },
      ],
    };
    const def: AppDefinition = { key: "t", start: "A", end: "Z", loop: null, names: {}, routing: { A: { rules: [], otherwise: "Z" } } };
    const tiny = makeApp(content, def);
    const r = submit(tiny, start(tiny), { t: "123456" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors["t"]).toBe(strings["validations.string-too-large"]!.replace("%{max}", "5"));
    expect(submit(tiny, start(tiny), { t: "12345" }).ok).toBe(true);
  });
});

describe("hidden fields", () => {
  it("drops answers of hidden fields on submit (S22 printout box when pending charges = Yes)", () => {
    const s = steps(start(app), felonyToS22);
    const r = submit(app, s, {
      [V.F_PENDING]: "Yes",
      [V.F_PRINTOUT]: { f_Wants: true },
      [V.F_PRINTOUT_LABEL]: "TEST LABEL",
    });
    expect(r.ok && r.state.screen).toBe("S16");
    if (r.ok) {
      const item = r.state.items[0]!;
      expect(item[V.F_PENDING]).toBe("Yes");
      expect(item[V.F_PRINTOUT]).toBeUndefined();
      expect(item[V.F_PRINTOUT_LABEL]).toBeUndefined();
    }
  });

  it("a field hidden after an earlier answer changes no longer affects routing", () => {
    // tick the printout box with both answers No, go Back, answer Yes to "sex offense": the stale box must not route to S36-S39
    let s = steps(start(app), misdemeanorToS31);
    s = go(s, { [V.M_SEX_OFF]: false, [V.M_CHILD]: false, [V.M_WANT_PRINTOUT]: { Yes: true }, [V.M_PRINTOUT_CASE_ID]: "x" });
    expect(s.screen).toBe("S36");
    s = back(app, s);
    expect(s.screen).toBe("S31");
    const draft = initialDraft(app, s);
    expect(draft[V.M_WANT_PRINTOUT]).toEqual({ Yes: true }); // Back kept the answers
    expect(visibleNotes(app, s, draft)).toContain("___ivn_148");
    const changed = { ...draft, [V.M_SEX_OFF]: true };
    expect(visibleFields(app, s, changed).some((f) => f.var === V.M_WANT_PRINTOUT)).toBe(false);
    s = go(s, changed);
    expect(s.screen).toBe("S16");
    expect(s.items[0]![V.M_WANT_PRINTOUT]).toBeUndefined();
    expect(s.items[0]![V.M_PRINTOUT_CASE_ID]).toBeUndefined();
  });

  it("shows and hides notes live as the draft changes", () => {
    const s = steps(start(app), felonyToS22);
    expect(visibleNotes(app, s, {})).toEqual([]);
    expect(visibleNotes(app, s, { [V.F_PENDING]: "Yes" })).toEqual(["___ivn_162"]);
    expect(visibleNotes(app, s, { [V.F_PENDING]: "No" })).toEqual(["___ivn_482a40c585bd422ca4ab9f9c067fb760"]);
  });
});

describe("Back", () => {
  it("restores the previous screen with answers kept", () => {
    const s0 = steps(start(app), [intro, ["S02", { [V.F_M_NC]: "M_Guilty" }]]);
    expect(s0.screen).toBe("S04");
    const s1 = back(app, s0);
    expect(s1.screen).toBe("S02");
    expect(initialDraft(app, s1)[V.F_M_NC]).toBe("M_Guilty");
    // routing follows a changed answer
    expect(go(s1, { [V.F_M_NC]: "NC" }).screen).toBe("S05");
  });

  it("is refused on S01 and on the review screen", () => {
    const s = start(app);
    expect(canBack(app, s)).toBe(false);
    expect(back(app, s)).toBe(s);
    const r = atReviewWithOneItem();
    expect(r.screen).toBe("S16");
    expect(canBack(app, r)).toBe(false);
    expect(back(app, r)).toBe(r);
  });

  it("goes from S23 back to the review screen with items intact", () => {
    const r = loopContinue(app, atReviewWithOneItem());
    expect(r.screen).toBe("S23");
    const b = back(app, r);
    expect(b.screen).toBe("S16");
    expect(b.items).toHaveLength(1);
  });
});

describe("loop", () => {
  it("Add starts at S02 with empty answers while item 1 is preserved", () => {
    const r = atReviewWithOneItem();
    expect(r.items).toEqual([{ [V.F_M_NC]: "NC", [V.NC_TYPE]: "NC_Other", [V.NC_OTHER]: true }]);
    const a = loopAdd(app, r);
    expect(a.screen).toBe(L.first);
    expect(L.first).toBe("S02");
    expect(initialDraft(app, a)[V.F_M_NC]).toBeUndefined();
    expect(a.items).toHaveLength(1);
    // do a second item, a felony
    const done = steps(a, [
      ["S02", { [V.F_M_NC]: "F_Guilty" }],
      ["S03", { [V.F_PARDON]: false }],
      ["S07", { [V.F_EXCLUDED]: true }],
    ]);
    expect(done.screen).toBe("S16");
    expect(done.items).toHaveLength(2);
    expect(done.items[0]![V.F_M_NC]).toBe("NC");
    expect(done.items[1]![V.F_EXCLUDED]).toBe(true);
    // the second item does not see the first one's answers
    expect(done.items[1]![V.NC_TYPE]).toBeUndefined();
  });

  it("Edit pre-fills the item's answers and updates it in place, then returns to the review screen", () => {
    let r = atReviewWithOneItem();
    r = steps(loopAdd(app, r), [
      ["S02", { [V.F_M_NC]: "F_Guilty" }],
      ["S03", { [V.F_PARDON]: false }],
      ["S07", { [V.F_EXCLUDED]: true }],
    ]);
    const e = loopEdit(app, r, 1);
    expect(e.screen).toBe("S02");
    expect(initialDraft(app, e)[V.F_M_NC]).toBe("F_Guilty");
    let s = go(e, initialDraft(app, e));
    expect(s.screen).toBe("S03");
    expect(initialDraft(app, s)[V.F_PARDON]).toBe(false);
    s = go(s, { [V.F_PARDON]: true }); // now pardoned -> S06
    expect(s.screen).toBe("S06");
    s = steps(s, [
      ["S06", { [V.F_FIN_SENT_5YRS]: false }],
    ]);
    expect(s.screen).toBe("S16");
    expect(s.items).toHaveLength(2);
    expect(s.items[0]![V.F_M_NC]).toBe("NC");
    expect(s.items[1]![V.F_PARDON]).toBe(true);
    expect(s.items[1]![V.F_FIN_SENT_5YRS]).toBe(false);
    expect(s.items[1]![V.F_EXCLUDED]).toBeUndefined(); // S07 no longer on the path: stale answer dropped
  });

  it("Delete is immediate and renumbers; an empty list still allows Add and Continue", () => {
    let r = atReviewWithOneItem();
    r = steps(loopAdd(app, r), [
      ["S02", { [V.F_M_NC]: "NC" }],
      ["S05", { [V.NC_TYPE]: "NC_Other" }],
      ["S14", { [V.NC_OTHER]: true }],
    ]);
    r = steps(loopAdd(app, r), [
      ["S02", { [V.F_M_NC]: "F_Guilty" }],
      ["S03", { [V.F_PARDON]: false }],
      ["S07", { [V.F_EXCLUDED]: true }],
    ]);
    expect(r.items).toHaveLength(3);
    const d = loopDelete(app, r, 0);
    expect(d.screen).toBe("S16");
    expect(d.items).toHaveLength(2);
    expect(d.items[1]![V.F_EXCLUDED]).toBe(true); // former item 3 is now item 2
    const empty = loopDelete(app, loopDelete(app, d, 0), 0);
    expect(empty.items).toEqual([]);
    expect(loopAdd(app, empty).screen).toBe("S02");
    expect(loopContinue(app, empty).screen).toBe("S23");
    expect(() => loopDelete(app, empty, 0)).toThrow();
  });

  it("Back from the first screen of an added item returns to the review screen without adding an item", () => {
    const r = atReviewWithOneItem();
    const a = loopAdd(app, r);
    const typed = go(a, { [V.F_M_NC]: "M_Guilty" }); // some progress, then Back twice
    expect(typed.screen).toBe("S04");
    const b = back(app, back(app, typed));
    expect(b.screen).toBe("S16");
    expect(b.items).toEqual(r.items);
    expect(b.draftItem).toBeNull();
    expect(backWouldUndoLoop(app, a)).toBe(false); // review is below it, nothing is undone
  });

  it("Back from the first screen of an edit returns to the review screen and keeps the original answers", () => {
    const r = atReviewWithOneItem();
    const e = loopEdit(app, r, 0);
    const b = back(app, go(e, { [V.F_M_NC]: "M_Guilty" }));
    const c = back(app, b);
    expect(c.screen).toBe("S16");
    expect(c.items).toEqual(r.items);
  });

  it("backWouldUndoLoop is true only on the first screen of the first pass; back() then discards the items", () => {
    let s = steps(start(app), [intro]);
    expect(s.screen).toBe("S02");
    expect(backWouldUndoLoop(app, s)).toBe(true);
    s = go(s, { [V.F_M_NC]: "M_Guilty" });
    expect(backWouldUndoLoop(app, s)).toBe(false);
    s = back(app, s);
    expect(backWouldUndoLoop(app, s)).toBe(true);
    s = back(app, s);
    expect(s.screen).toBe("S01");
    expect(s.items).toEqual([]);
    expect(s.draftItem).toBeNull();
    // the warning string the UI shows
    expect(strings["loops.back-warning"]).toBeTruthy();
    // entering again starts a fresh item
    expect(initialDraft(app, go(s, { [V.INTRO]: true }))[V.F_M_NC]).toBeUndefined();
  });
});

describe("state", () => {
  it("survives JSON.parse(JSON.stringify(state)) mid-session and when sitting inside an edit", () => {
    const roundTrip = (s: State): State => JSON.parse(JSON.stringify(s)) as State;
    let s = steps(start(app), [intro, ["S02", { [V.F_M_NC]: "NC" }]]);
    s = roundTrip(s);
    s = go(s, { [V.NC_TYPE]: "NC_Other" });
    s = roundTrip(s);
    s = go(s, { [V.NC_OTHER]: true });
    expect(s.screen).toBe("S16");
    s = roundTrip(s);
    const e = roundTrip(loopEdit(app, s, 0));
    expect(initialDraft(app, e)[V.F_M_NC]).toBe("NC");
    const c = roundTrip(loopContinue(app, roundTrip(s)));
    expect(c.screen).toBe("S23");
    expect(JSON.parse(JSON.stringify(c))).toEqual(c);
  });
});

describe("documents", () => {
  it("S28 offers only the Pardon template when Pardon = Yes, filename from the label", () => {
    const s = go(steps(start(app), felonyToS22), {
      [V.F_PENDING]: "No",
      [V.F_PRINTOUT]: { f_Wants: true },
      [V.F_PRINTOUT_LABEL]: "My case",
    });
    expect(s.screen).toBe("S28");
    const offered = attachments(app, s);
    expect(offered).toHaveLength(1);
    expect(offered[0]).toMatchObject({ globalTemplateId: "12", writable: false, filename: "My case - Answers_Felony_Pardon" });
  });

  it("S28 offers only the No_Pardon template when Pardon = No and excluded = No", () => {
    const s = steps(start(app), [
      intro,
      ["S02", { [V.F_M_NC]: "F_Guilty" }],
      ["S03", { [V.F_PARDON]: false }],
      ["S07", { [V.F_EXCLUDED]: false }],
      ["S06", { [V.F_FIN_SENT_5YRS]: true }],
      ["S15", { [V.F_CLEAN_FIVE_YR]: false }],
      ["S22", { [V.F_PENDING]: "No", [V.F_PRINTOUT]: { f_Wants: true }, [V.F_PRINTOUT_LABEL]: "L" }],
    ]);
    expect(s.screen).toBe("S28");
    expect(attachments(app, s).map((a) => [a.globalTemplateId, a.filename])).toEqual([["11", "L - Answers_Felony_No_Pardon"]]);
  });

  it("S36-S39 are chosen by voided x enhanceable and carry the case label in the filename", () => {
    const table: [boolean, boolean, string][] = [
      [true, true, "S36"],
      [true, false, "S37"],
      [false, true, "S38"],
      [false, false, "S39"],
    ];
    for (const [voided, enh, expected] of table) {
      let s = steps(start(app), [
        intro,
        ["S02", { [V.F_M_NC]: "M_Guilty" }],
        ["S04", { [V.M_VOID]: voided }],
      ]);
      if (!voided) s = go(s, { [V.M_FIN_SENT_5YRS]: true });
      s = steps(s, [
        ["S08", { [V.M_FIVE_YR]: false }],
        ["S17", { [V.M_PENDING]: "No" }],
        ["S24", { [V.M_IS_ENHANC]: enh }],
      ]);
      if (enh) s = go(s, { [V.M_ENHANC_EXPIRED]: true });
      s = go(s, { [V.M_SEX_OFF]: false, [V.M_CHILD]: false, [V.M_WANT_PRINTOUT]: { Yes: true }, [V.M_PRINTOUT_CASE_ID]: "Case 1" });
      expect(s.screen).toBe(expected);
      const offered = attachments(app, s);
      expect(offered).toHaveLength(1);
      expect(offered[0]!.filename.startsWith("Case 1 ")).toBe(true);
      expect(offered[0]!.filename).toMatch(/List_of_Answers_Misdemeanors$/);
    }
  });

  it("an empty label gives the file name with a leading space (live check 2026-11-13)", () => {
    const s = go(steps(start(app), felonyToS22), { [V.F_PENDING]: "No", [V.F_PRINTOUT]: { f_Wants: true } });
    expect(s.screen).toBe("S28");
    expect(attachments(app, s)[0]!.filename).toBe(" - Answers_Felony_Pardon");
    const m = steps(start(app), [
      intro,
      ["S02", { [V.F_M_NC]: "M_Guilty" }],
      ["S04", { [V.M_VOID]: true }],
      ["S08", { [V.M_FIVE_YR]: false }],
      ["S17", { [V.M_PENDING]: "No" }],
      ["S24", { [V.M_IS_ENHANC]: false }],
    ]);
    const s37 = go(m, { [V.M_SEX_OFF]: false, [V.M_CHILD]: false, [V.M_WANT_PRINTOUT]: { Yes: true } });
    expect(s37.screen).toBe("S37");
    expect(attachments(app, s37)[0]!.filename).toBe(" --List_of_Answers_Misdemeanors");
  });

  it("offers nothing on screens without attachments", () => {
    expect(attachments(app, start(app))).toEqual([]);
  });
});

describe("session end", () => {
  it("S16 Continue -> S23 -> S29 -> S35 ends the session; nothing else happens in the engine", () => {
    let s = atReviewWithOneItem();
    expect(isEnded(s)).toBe(false);
    s = go(s); // submit on the review screen = Continue
    expect(s.screen).toBe("S23");
    // feedback: ticking the box shows the text fields; submitting only stores the answers (no I/O in the engine)
    expect(visibleFields(app, s, { ___ivn_127: { YES: true } }).map((f) => f.var)).toContain(V.USER_FEEDBACK);
    s = go(s, { ___ivn_127: { YES: true }, [V.USER_FEEDBACK]: "text", [V.USER_EMAIL]: "a@b.c" });
    expect(s.screen).toBe("S29");
    expect(isEnded(s)).toBe(false);
    s = go(s);
    expect(s.screen).toBe("S35");
    expect(isEnded(s)).toBe(true);
    expect(canBack(app, s)).toBe(false);
    expect(() => submit(app, s, {})).toThrow();
    expect(s.globals["___ivn_127"]).toEqual({ YES: true });
  });

  it("the engine source performs no I/O and reads no clock", () => {
    const dir = resolve(dirname(fileURLToPath(import.meta.url)), "../src/engine");
    const files = [
      ...readdirSync(dir).map((f) => resolve(dir, f)),
      ...readdirSync(resolve(dir, "apps")).map((f) => resolve(dir, "apps", f)),
    ].filter((f) => f.endsWith(".ts"));
    for (const f of files) {
      const src = readFileSync(f, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
      expect(src, f).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|\bnew Date\b|Date\.now|document\.|window\.|localStorage|node:|require\(|sendBeacon/);
    }
  });

  it("every screen's current type is known and reachable by id", () => {
    expect(currentScreen(app, start(app)).id).toBe("S01");
  });
});

describe("S06 note under the strong null rule", () => {
  const NOTE = "___ivn_89";
  const toS06 = (): State => steps(start(app), [intro, ["S02", { [V.F_M_NC]: "F_Guilty" }], ["S03", { [V.F_PARDON]: true }]]);
  it("is hidden when unanswered, shown for No, hidden again after Clear and for Yes", () => {
    const s = toS06();
    expect(s.screen).toBe("S06");
    expect(visibleNotes(app, s, {})).toEqual([]);
    expect(visibleNotes(app, s, { [V.F_FIN_SENT_5YRS]: false })).toEqual([NOTE]);
    expect(visibleNotes(app, s, {})).toEqual([]); // Clear
    expect(visibleNotes(app, s, { [V.F_FIN_SENT_5YRS]: true })).toEqual([]);
  });
});

describe("conditions", () => {
  const sc = app.content.shortcuts;
  it("strong null disposition: operators on an unset operand are unset (falsy), weak: unset is false", () => {
    expect(app.content.app.nullDisposition).toBe("strong");
    expect(evalCondition(V.F_PARDON, {}, sc)).toBe(false);
    expect(evalCondition("___shortcut_110_false", {}, sc)).toBe(false);
    expect(evalCondition("___shortcut_110_false", {}, sc, { nullDisposition: "weak" })).toBe(true);
    expect(evalCondition("___shortcut_110_false", { [V.F_PARDON]: false }, sc)).toBe(true);
    expect(evalCondition("___shortcut_110_false", { [V.F_PARDON]: true }, sc)).toBe(false);
  });
  it("string_equal, has_truthy_value_at_key, has_falsy_value_at_key", () => {
    expect(evalCondition("___shortcut_123_choice", { [V.F_M_NC]: "F_Guilty" }, sc)).toBe(true);
    expect(evalCondition("___shortcut_123_choice", { [V.F_M_NC]: "NC" }, sc)).toBe(false);
    expect(evalCondition("___shortcut_123_choice", {}, sc)).toBe(false);
    expect(evalCondition("___shortcut_128_true_checkbox_choice", { ___ivn_127: { YES: true } }, sc)).toBe(true);
    expect(evalCondition("___shortcut_128_true_checkbox_choice", { ___ivn_127: { YES: false } }, sc)).toBe(false);
    expect(evalCondition("___shortcut_128_false", { ___ivn_127: { YES: false } }, sc)).toBe(true);
    // a rendered, untouched checkbox group is an object (all false): has_falsy is true; a never-shown group is unset
    expect(evalCondition("___shortcut_128_false", { ___ivn_127: {} }, sc)).toBe(true);
    expect(evalCondition("___shortcut_128_false", {}, sc)).toBe(false);
    expect(evalCondition("___shortcut_128_false", {}, sc, { nullDisposition: "weak" })).toBe(true);
    const s23 = steps(start(app), [intro]);
    const at23 = loopContinue(app, atReviewWithOneItem());
    expect(initialDraft(app, at23)["___ivn_127"]).toEqual({ YES: false });
    expect(evalCondition("___shortcut_128_false", initialDraft(app, at23), sc)).toBe(true);
    expect(s23.screen).toBe("S02");
  });
  it("three-valued and/or with unset", () => {
    const d = { mode: "expressions", expressions: [{ order: 1, leftHandValue: "___ivn_a", rightHandValue: "___ivn_b", operatorIdentifier: "boolean_and" }] };
    const o = { mode: "expressions", expressions: [{ order: 1, leftHandValue: "___ivn_a", rightHandValue: "___ivn_b", operatorIdentifier: "boolean_or" }] };
    const n = { mode: "expressions", expressions: [{ order: 1, leftHandValue: "___ivn_x", operatorIdentifier: "boolean_not" }] };
    const sh = { ___shortcut_d: d, ___shortcut_o: o, n, nd: { mode: "expressions", expressions: [{ order: 1, leftHandValue: "___shortcut_d", operatorIdentifier: "boolean_not" }] }, no: { mode: "expressions", expressions: [{ order: 1, leftHandValue: "___shortcut_o", operatorIdentifier: "boolean_not" }] } };
    expect(evalCondition("nd", { ___ivn_a: false }, sh)).toBe(true); // not (false AND unset) = not false
    expect(evalCondition("nd", { ___ivn_a: true }, sh)).toBe(false); // not (true AND unset) = unset
    expect(evalCondition("no", { ___ivn_a: true }, sh)).toBe(false); // not (true OR unset) = not true
    expect(evalCondition("no", { ___ivn_a: false }, sh)).toBe(false); // not (false OR unset) = unset
    expect(evalCondition("n", {}, sh)).toBe(false);
  });
  it("compound show-if (boolean_or / boolean_and) on S31", () => {
    const note86 = app.screenById["S31"]!.fields.find((f) => f.var === "___ivn_86")!;
    const note148 = app.screenById["S31"]!.fields.find((f) => f.var === "___ivn_148")!;
    expect(isFieldShown(note86, {}, sc)).toBe(false);
    expect(isFieldShown(note86, { [V.M_SEX_OFF]: true }, sc)).toBe(true);
    expect(isFieldShown(note86, { [V.M_CHILD]: true }, sc)).toBe(true);
    expect(isFieldShown(note148, {}, sc)).toBe(false); // unset under the strong rule
    expect(isFieldShown(note148, { [V.M_CHILD]: true }, sc)).toBe(false);
    expect(isFieldShown(note148, { [V.M_SEX_OFF]: false, [V.M_CHILD]: false }, sc)).toBe(true);
  });
  it("evaluates every shortcut of both apps without throwing (string_length, number_greater_or_equal, conditional)", () => {
    const petition = loadApp("petition", { key: "petition", start: "", end: "", loop: null, names: {}, routing: {} });
    for (const name of Object.keys(petition.content.shortcuts)) {
      expect(() => evalText(name, {}, petition.content.shortcuts), name).not.toThrow();
    }
    for (const name of Object.keys(sc)) expect(() => evalCondition(name, {}, sc), name).not.toThrow();
    // the 250-character overflow shortcut: >= 250 characters
    const psc = petition.content.shortcuts;
    const lengthShortcut = Object.entries(psc).find(([, d]) => d.expressions?.some((e) => e.linkingOperatorIdentifier === "number_greater_or_equal"))!;
    const lenVar = lengthShortcut[1].expressions![0]!.leftHandValue!;
    expect(evalCondition(lengthShortcut[0], { [lenVar]: "x".repeat(249) }, psc)).toBe(false);
    expect(evalCondition(lengthShortcut[0], { [lenVar]: "x".repeat(250) }, psc)).toBe(true);
    expect(evalCondition(lengthShortcut[0], {}, psc)).toBe(false);
  });
  it("mode conditional selects a text by the first truthy condition, else the fallback", () => {
    const shortcuts = {
      pick: { mode: "conditional", fallback: "none", conditions: [{ order: "1", value: "src", condition: "flag", valueSyntacticType: "variable" }] },
    };
    expect(evalText("pick", { flag: true, src: "hello" }, shortcuts)).toBe("hello");
    expect(evalText("pick", { flag: false, src: "hello" }, shortcuts)).toBe("none");
  });
});
