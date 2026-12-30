// Petition engine behaviour the capture did not record: loop iterations, Edit/Delete, documents, closing sequence, validation.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  attachments,
  back,
  backWouldUndoLoop,
  canBack,
  initialDraft,
  isEnded,
  loopAdd,
  loopContinue,
  loopDelete,
  loopEdit,
  start,
  submit,
  validate,
  visibleFields,
  visibleNotes,
} from "../src/engine/index.ts";
import type { Answers, Expr, State } from "../src/engine/index.ts";
import { PETITION_VARS as V } from "../src/engine/index.ts";
import { applyStep, loadPetitionApp } from "./helpers/replay.ts";
import { replayPath } from "../scripts/lib/petition-samples.ts";
import type { Path } from "../scripts/lib/petition-samples.ts";

const app = loadPetitionApp();
const strings = app.content.strings;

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
const roundTrip = (s: State): State => JSON.parse(JSON.stringify(s)) as State;

// ---- paths -----------------------------------------------------------------------------------------------------
const before: [string, Answers][] = [
  ["S01", {}],
  ["S02", { [V.FULL_NAME]: "Jane Doe" }],
  ["S03", { [V.ATTORNEY]: false, [V.SEE_SAMPLE]: { Yes: false } }],
  ["S04", { [V.SKIP_TO_CHARGES]: { Yes: true } }],
];
/** Felony, pardoned, eligible: ends on the final petition S53 and then the review screen. */
const felony = (caseNo: string): [string, Answers][] => [
  ["S07", { [V.TYPE_OF_EXPUNGEMENT]: "Felony" }],
  ["S09", { ___ivn_476: "CIRCUIT", ___ivn_22: caseNo }],
  ["S13", { [V.F_PETITION_PROGRESS_CHARGES]: { "Yes.": false } }],
  ["S19", { [V.F_LOWER_COURT]: "F Lower Court NO" }],
  ["S26", { [V.F_PARDON]: true }],
  ["S32", { [V.F_PROGRESS_AGENCIES]: { "Yes.": false } }],
  ["S41", { [V.F_CONV_LAST_5]: false, [V.F_PEND_CHG]: false, [V.F_FINISH_5_AGO]: true, [V.F_PROGESS_QUESTIONS]: { Yes: false } }],
  ["S79", {}],
  ["S53", { ___ivn_189: true }],
];
const misdemeanor = (caseNo: string, otherCourt: boolean): [string, Answers][] => [
  ["S07", { [V.TYPE_OF_EXPUNGEMENT]: "Misdemeanor" }],
  ["S11", { ___ivn_479: "CIRCUIT", ___ivn_87: caseNo }],
  ["S16", {}],
  ["S23", { [V.M_WAS_IN_OTHER_COURT]: otherCourt }],
  ...(otherCourt ? ([["S29", { ___ivn_006448: "OTHER-1" }]] as [string, Answers][]) : []),
  ["S30", { ___ivn_0da54d407f154b7b8f11e81688419267: false }],
  ["S40", { [V.M_VOID_SEAL]: false }],
  ["S51", { [V.M_FINIS_SENT_5YRS]: true }],
  ["S50", {}],
  ["S64", { [V.M_PETITION_PROGRESS_AGENCIES]: { Yes: false } }],
  ["S70", { [V.M_SEX_OFF]: false, [V.M_5YR]: false, [V.M_ENHANC]: false, [V.M_PEND_CHG]: false }],
  ["S75", { ___ivn_28: true }],
];
const nonConviction = (caseNo: string, otherCourt: boolean): [string, Answers][] => [
  ["S07", { [V.TYPE_OF_EXPUNGEMENT]: "Non Conviction" }],
  ["S10", { [V.NC_COURT]: "DISTRICT", ___ivn_121: caseNo, [V.NC_PETITION_PROGRESS_CASE]: { Yes: false } }],
  ["S14", { [V.NC_PROGRESS_CHARGES]: { Yes: false } }],
  ["S21", { [V.NC_IN_OTHER_COURT]: { yes: otherCourt } }],
  ...(otherCourt ? ([["S28", { [V.NC_OTHER_CHG_SEE_PET]: { yes: false } }]] as [string, Answers][]) : []),
  ["S27", { [V.NC_TYPE_OF_RESOLUTION]: "Acquittal" }],
  ["S34", { [V.NC_A_AFTER_7_14]: "No" }],
  ["S46", { ___ivn_170: "agencies", [V.NC_PROGRESS_AGENCIES]: { Yes: false } }],
  ["S57", { ___ivn_30: true }],
];
const closing: [string, Answers][] = [
  ["S59", { [V.REDOCKET]: true }],
  ["S67", { ___ivn_206: true }],
  ["S68", { [V.IFP]: true }],
  ["S73", { ___ivn_408: true }],
  ["S74", { ___ivn_216: true }],
  ["S76", { [V.WILL_LEAVE_FEEDBACK]: false }],
  ["S77", {}],
];
const atReview = (item: [string, Answers][] = felony("CASE-1")): State => steps(start(app), [...before, ...item]);

describe("loop", () => {
  it("Add starts at S04 with empty answers, S02/S03 answers still reach conditions and filenames", () => {
    const r = atReview();
    expect(r.screen).toBe("S47");
    expect(app.def.loop!.first).toBe("S04");
    let s = loopAdd(app, r);
    expect(s.screen).toBe("S04");
    expect(initialDraft(app, s)[V.SKIP_TO_CHARGES]).toEqual({ Yes: false }); // default, nothing stored for the new item
    expect(s.items).toHaveLength(1);
    s = steps(s, [["S04", { [V.SKIP_TO_CHARGES]: { Yes: true } }], ...felony("CASE-2")]);
    expect(s.screen).toBe("S47");
    expect(s.items).toHaveLength(2);
    expect(s.items[0]![V.F_PARDON]).toBe(true);
    expect(s.items[1]!["___ivn_22"]).toBe("CASE-2");
    expect(s.items[0]!["___ivn_22"]).toBe("CASE-1"); // item 1 preserved
    expect(s.globals[V.FULL_NAME]).toBe("Jane Doe"); // S02 stays outside the loop
    // filename of the second final petition comes from S02 (global) and the second item's case number
    let t = loopAdd(app, s);
    t = steps(t, [["S04", { [V.SKIP_TO_CHARGES]: { Yes: true } }], ...felony("CASE-3").slice(0, -1)]);
    expect(t.screen).toBe("S53");
    expect(attachments(app, t)[0]!.filename).toBe("Jane Doe -CASE-3  -Felony-Conviction-Petition (6-23)");
  });

  it("a second petition may be a different case type", () => {
    let s = atReview();
    s = steps(loopAdd(app, s), [["S04", { [V.SKIP_TO_CHARGES]: { Yes: true } }], ...nonConviction("NC-9", false)]);
    expect(s.items).toHaveLength(2);
    expect(s.items[1]![V.NC_TYPE_OF_RESOLUTION]).toBe("Acquittal");
    expect(s.items[1]![V.F_PARDON]).toBeUndefined(); // no felony answers leak into the second item
    s = steps(loopAdd(app, s), [["S04", { [V.SKIP_TO_CHARGES]: { Yes: true } }], ...misdemeanor("M-3", false)]);
    expect(s.items.map((i) => i[V.TYPE_OF_EXPUNGEMENT])).toEqual(["Felony", "Non Conviction", "Misdemeanor"]);
  });

  it("Edit pre-fills from S04 and returns to S47 with the item updated in place", () => {
    const r = atReview();
    let e = loopEdit(app, r, 0);
    expect(e.screen).toBe("S04");
    expect(initialDraft(app, e)[V.SKIP_TO_CHARGES]).toEqual({ Yes: true });
    e = go(e, initialDraft(app, e));
    expect(e.screen).toBe("S07");
    expect(initialDraft(app, e)[V.TYPE_OF_EXPUNGEMENT]).toBe("Felony");
    // change the answer to Pardon = No -> "is your felony on the list" and the other branch
    e = steps(e, [
      ["S07", initialDraft(app, e)],
      ["S09", initialDraft(app, go(e, initialDraft(app, e)))],
    ].slice(0, 1) as [string, Answers][]);
    expect(e.screen).toBe("S09");
    expect(initialDraft(app, e)["___ivn_22"]).toBe("CASE-1");
    e = steps(e, [
      ["S09", initialDraft(app, e)],
      ["S13", initialDraft(app, e)],
      ["S19", initialDraft(app, go(e, initialDraft(app, e)))],
    ].slice(0, 0) as [string, Answers][]);
    // walk with the stored answers all the way, then change the pardon answer
    e = go(e, initialDraft(app, e)); // S09
    e = go(e, initialDraft(app, e)); // S13
    e = go(e, initialDraft(app, e)); // S19
    e = go(e, initialDraft(app, e)); // S26 asks for pardon
    expect(e.screen).toBe("S32");
    e = back(app, e);
    e = go(e, { [V.F_PARDON]: false });
    expect(e.screen).toBe("S33");
    e = steps(e, [
      ["S33", { [V.F_ON_LIST]: false }],
      ["S44", { [V.F_CLASS_D]: false }], // not class D: no petition, straight to the review screen
    ]);
    expect(e.screen).toBe("S47");
    expect(e.items).toHaveLength(1);
    expect(e.items[0]![V.F_PARDON]).toBe(false);
    expect(e.items[0]![V.F_CLASS_D]).toBe(false);
    expect(e.items[0]![V.F_PROGESS_QUESTIONS]).toBeUndefined(); // S41 no longer on the path: stale answers dropped
    expect(e.items[0]!["___ivn_22"]).toBe("CASE-1");
  });

  it("Delete renumbers; an empty list still allows Add and Continue", () => {
    let s = atReview();
    s = steps(loopAdd(app, s), [["S04", { [V.SKIP_TO_CHARGES]: { Yes: true } }], ...nonConviction("NC-2", false)]);
    expect(s.items).toHaveLength(2);
    const d = loopDelete(app, s, 0);
    expect(d.items).toHaveLength(1);
    expect(d.items[0]![V.TYPE_OF_EXPUNGEMENT]).toBe("Non Conviction");
    const e = loopDelete(app, d, 0);
    expect(e.items).toEqual([]);
    expect(loopAdd(app, e).screen).toBe("S04");
    expect(loopContinue(app, e).screen).toBe("S59");
  });

  it("Back from the first screen of an added item returns to S47 without adding an item; backWouldUndoLoop on the first pass", () => {
    const r = atReview();
    const a = loopAdd(app, r);
    expect(backWouldUndoLoop(app, a)).toBe(false);
    const b = back(app, go(a, { [V.SKIP_TO_CHARGES]: { Yes: true } }));
    const c = back(app, b);
    expect(c.screen).toBe("S47");
    expect(c.items).toEqual(r.items);
    expect(c.draftItem).toBeNull();
    // first pass: Back from S04 would undo the loop
    const first = steps(start(app), before.slice(0, 3));
    expect(first.screen).toBe("S04");
    expect(backWouldUndoLoop(app, first)).toBe(true);
    expect(back(app, first).screen).toBe("S03");
    expect(back(app, first).items).toEqual([]);
    // also when the sample preview S05 sits in between
    const viaSample = steps(start(app), [
      before[0]!,
      before[1]!,
      ["S03", { [V.ATTORNEY]: false, [V.SEE_SAMPLE]: { Yes: true } }],
      ["S05", { ___ivn_604: true }],
    ]);
    expect(viaSample.screen).toBe("S04");
    expect(backWouldUndoLoop(app, viaSample)).toBe(true);
    expect(back(app, viaSample).screen).toBe("S05");
    expect(canBack(app, atReview())).toBe(false);
  });

  it("state survives a JSON round trip mid-loop and mid-edit", () => {
    let s = steps(start(app), [...before, ...felony("CASE-1").slice(0, 3)]);
    s = roundTrip(s);
    expect(s.screen).toBe("S19");
    s = go(s, { [V.F_LOWER_COURT]: "F Lower Court NO" });
    s = roundTrip(s);
    s = steps(s, felony("CASE-1").slice(4));
    expect(s.screen).toBe("S47");
    const e = roundTrip(loopEdit(app, roundTrip(s), 0));
    expect(initialDraft(app, e)[V.SKIP_TO_CHARGES]).toEqual({ Yes: true });
    expect(roundTrip(loopContinue(app, s)).screen).toBe("S59");
  });
});

describe("routing details", () => {
  const toS35 = (kind: "DWP" | "DWOP"): State =>
    steps(start(app), [
      ...before,
      ["S07", { [V.TYPE_OF_EXPUNGEMENT]: "Non Conviction" }],
      ["S10", { [V.NC_COURT]: "DISTRICT", [V.NC_PETITION_PROGRESS_CASE]: { Yes: false } }],
      ["S14", { [V.NC_PROGRESS_CHARGES]: { Yes: false } }],
      ["S21", { [V.NC_IN_OTHER_COURT]: { yes: false } }],
      ["S27", { [V.NC_TYPE_OF_RESOLUTION]: kind }],
    ]);

  it("S35 goes to S48 for DWP and S49 for DWOP; a plea deal ends the petition", () => {
    expect(go(toS35("DWP"), { [V.NC_DM_PLEA_DEAL]: "No." }).screen).toBe("S48");
    expect(go(toS35("DWOP"), { [V.NC_DM_PLEA_DEAL]: "No." }).screen).toBe("S49");
    expect(go(toS35("DWP"), { [V.NC_DM_PLEA_DEAL]: "Yes" }).screen).toBe("S47");
  });

  it("S61 -> S46, except -> S47 when S69 (60 days passed?) was answered No", () => {
    const viaS69 = (sixty: string): State =>
      steps(go(toS35("DWP"), { [V.NC_DM_PLEA_DEAL]: "No." }), [
        ["S48", { [V.NC_DWP_AFTER_7_14]: "Yes" }],
        ["S60", { [V.NC_DWP_AFTER_STOP]: "No" }],
        ["S69", { [V.NC_DWP_60D]: sixty }],
      ]);
    expect(go(viaS69("Yes"), { [V.NC_PEND_CHARGE]: false }).screen).toBe("S46");
    expect(go(viaS69("No"), { [V.NC_PEND_CHARGE]: false }).screen).toBe("S47");
    expect(go(viaS69("Yes"), { [V.NC_PEND_CHARGE]: true }).screen).toBe("S47");
    // a stale S69 "No" from an abandoned route does not affect the route that skips S60/S69
    let s = viaS69("No");
    s = back(app, back(app, back(app, back(app, s)))); // S61 -> S69 -> S60 -> S48 -> S35
    expect(s.screen).toBe("S35");
    s = steps(s, [
      ["S35", { [V.NC_DM_PLEA_DEAL]: "No." }],
      ["S48", { [V.NC_DWP_AFTER_7_14]: "No" }],
    ]);
    expect(s.screen).toBe("S61");
    expect(go(s, { [V.NC_PEND_CHARGE]: false }).screen).toBe("S46");
  });

  it("S41 box leads to the preview S52; S52 continues to S53 only for eligible answers", () => {
    const toS41 = (): State => steps(start(app), [...before, ...felony("C").slice(0, 6)]);
    const eligible = { [V.F_CONV_LAST_5]: false, [V.F_PEND_CHG]: false, [V.F_FINISH_5_AGO]: true, [V.F_PROGESS_QUESTIONS]: { Yes: true } };
    let s = go(toS41(), eligible);
    expect(s.screen).toBe("S52");
    expect(attachments(app, s)).toEqual([expect.objectContaining({ globalTemplateId: "18", writable: false })]);
    expect(go(s, { ___ivn_644: true }).screen).toBe("S79");
    s = go(toS41(), { ...eligible, [V.F_PEND_CHG]: true });
    expect(s.screen).toBe("S52");
    expect(go(s, { ___ivn_644: true }).screen).toBe("S47");
    // unanswered affirmations are not eligible (provisional)
    expect(go(toS41(), {}).screen).toBe("S47");
  });

  it("S70: eligible needs not-enhanceable or an explicit 'enhancement period has passed'", () => {
    const toS70 = (): State => steps(start(app), [...before, ...misdemeanor("M", false).slice(0, 9)]);
    const base = { [V.M_SEX_OFF]: false, [V.M_5YR]: false, [V.M_PEND_CHG]: false };
    expect(go(toS70(), { ...base, [V.M_ENHANC]: false }).screen).toBe("S75");
    expect(go(toS70(), { ...base, [V.M_ENHANC]: true, [V.M_ENHANC_PASS]: true }).screen).toBe("S75");
    expect(go(toS70(), { ...base, [V.M_ENHANC]: true, [V.M_ENHANC_PASS]: false }).screen).toBe("S47");
    expect(go(toS70(), { ...base, [V.M_ENHANC]: true }).screen).toBe("S47"); // pass unanswered: provisional
    expect(go(toS70(), { ...base, [V.M_SEX_OFF]: true, [V.M_ENHANC]: false }).screen).toBe("S47");
  });

  it("S70 notes, live check cases (a)-(e) (docs/08-live-checks/petition-checks.md question 2)", () => {
    const s = steps(start(app), [...before, ...misdemeanor("M", false).slice(0, 9)]);
    const base = { [V.M_SEX_OFF]: false, [V.M_5YR]: false, [V.M_PEND_CHG]: false };
    const notes = (d: Answers) => visibleNotes(app, s, d);
    expect(notes({})).toEqual(["___ivn_434"]); // (a) before answering
    expect(notes({ ...base, [V.M_ENHANC]: false })).toEqual(["___ivn_434"]); // (b) not enhanceable: no 377
    expect(notes({ ...base, [V.M_ENHANC]: true })).toEqual(["___ivn_434"]); // (c) pass unanswered
    expect(notes({ ...base, [V.M_ENHANC]: true, [V.M_ENHANC_PASS]: true })).toEqual(["___ivn_434"]); // (d)
    expect(notes({ ...base, [V.M_ENHANC]: true, [V.M_ENHANC_PASS]: false }).sort()).toEqual(["___ivn_377", "___ivn_434"]); // (e)
  });
});

describe("documents", () => {
  it("preview screens offer the non-writable template", () => {
    const s = steps(start(app), [...before.slice(0, 2), ["S03", { [V.ATTORNEY]: false, [V.SEE_SAMPLE]: { Yes: true } }]]);
    expect(s.screen).toBe("S05");
    expect(attachments(app, s)).toEqual([{ templateName: expect.any(String), globalTemplateId: "10", writable: false, filename: "Sample Petition" }]);
    let t = steps(start(app), [...before, ...felony("C").slice(0, 2)]);
    t = go(t, { [V.F_PETITION_PROGRESS_CHARGES]: { "Yes.": true } });
    expect(t.screen).toBe("S20");
    expect(attachments(app, t).map((a) => [a.globalTemplateId, a.writable])).toEqual([["18", false]]);
  });

  it("S53 (felony), S75 (misdemeanor with and without the addendum), S57 (non-conviction with and without)", () => {
    const s53 = steps(start(app), [...before, ...felony("F-1").slice(0, -1)]);
    expect(attachments(app, s53).map((a) => [a.globalTemplateId, a.writable, a.filename])).toEqual([
      ["18*writable", true, "Jane Doe -F-1  -Felony-Conviction-Petition (6-23)"],
    ]);

    const s75 = steps(start(app), [...before, ...misdemeanor("M-1", false).slice(0, -1)]);
    expect(s75.screen).toBe("S75");
    expect(attachments(app, s75).map((a) => [a.globalTemplateId, a.filename])).toEqual([["2*writable", "Jane Doe -M-1 -Misdemeanor-Conviction-Petition"]]);
    const s75b = steps(start(app), [...before, ...misdemeanor("M-2", true).slice(0, -1)]);
    expect(attachments(app, s75b).map((a) => [a.globalTemplateId, a.filename])).toEqual([
      ["2*writable", "Jane Doe -M-2 -Misdemeanor-Conviction-Petition"],
      ["11*writable", "Jane Doe - M-2 - Addendum-Lower-Court"],
    ]);

    const s57 = steps(start(app), [...before, ...nonConviction("N-1", false).slice(0, -1)]);
    expect(s57.screen).toBe("S57");
    expect(attachments(app, s57).map((a) => [a.globalTemplateId, a.filename])).toEqual([["8*writable", "Jane Doe - N-1 -Non_Conviction_Petition"]]);
    const s57b = steps(start(app), [...before, ...nonConviction("N-2", true).slice(0, -1)]);
    expect(attachments(app, s57b).map((a) => [a.globalTemplateId, a.writable, a.filename])).toEqual([
      ["12*writable", true, "Jane Doe - N-2 Addendum-Lower-Ct"],
      ["8*writable", true, "Jane Doe - N-2 -Non_Conviction_Petition"],
    ]);
  });

  it("an empty case number gives the file name without it, keeping the fixed text", () => {
    const s53 = steps(start(app), [...before, ...felony("").slice(0, -1)]);
    expect(attachments(app, s53)[0]!.filename).toBe("Jane Doe -  -Felony-Conviction-Petition (6-23)");
  });

  it("S67 (re-docket form) and S73 (in forma pauperis) are single writable documents", () => {
    let s = loopContinue(app, atReview());
    s = go(s, { [V.REDOCKET]: true });
    expect(s.screen).toBe("S67");
    expect(attachments(app, s)).toEqual([expect.objectContaining({ globalTemplateId: "4*writable", writable: true, filename: "2019 Re-Docket Form" })]);
    s = steps(s, [["S67", { ___ivn_206: true }]]);
    s = go(s, { [V.IFP]: true });
    expect(s.screen).toBe("S73");
    expect(attachments(app, s)).toEqual([expect.objectContaining({ globalTemplateId: "9*writable", writable: true, filename: "In Forma Pauperis" })]);
  });
});

describe("closing sequence and session end", () => {
  it("S47 Continue -> S59 -> S67 -> S68 -> S73 -> S74 -> S76 -> S77 -> S78 ends the session", () => {
    let s = loopContinue(app, atReview());
    s = steps(s, closing);
    expect(s.screen).toBe("S78");
    expect(isEnded(s)).toBe(true);
    expect(canBack(app, s)).toBe(false);
    expect(() => submit(app, s, {})).toThrow();
  });

  it("answering No skips the optional forms: S59 -> S68 -> S74", () => {
    let s = loopContinue(app, atReview());
    s = steps(s, [
      ["S59", { [V.REDOCKET]: false }],
      ["S68", { [V.IFP]: false }],
    ]);
    expect(s.screen).toBe("S74");
  });

  it("S47 Continue works with no items at all", () => {
    expect(loopContinue(app, loopDelete(app, atReview(), 0)).screen).toBe("S59");
  });
});

describe("validation", () => {
  it("blocks submit with the platform strings when a required field is missing", () => {
    const s = steps(start(app), before.slice(0, 2));
    const r = submit(app, s, {});
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors[V.ATTORNEY]).toBe(strings["validations.required"]);
      expect(r.summary).toBe(strings["validations.required-warning"]);
    }
  });

  it("applies the max length with the string-too-large message", () => {
    const s = steps(start(app), before.slice(0, 1));
    const long = "x".repeat(31);
    const v = validate(app, s, { [V.FULL_NAME]: long });
    expect(v.errors[V.FULL_NAME]).toBe(strings["validations.string-too-large"]!.replace("%{max}", "30"));
    expect(v.summary).toBe(strings["validations.required-warning"]);
    expect(validate(app, s, { [V.FULL_NAME]: "x".repeat(30) }).summary).toBeNull();
    expect(submit(app, s, { [V.FULL_NAME]: long }).ok).toBe(false);
  });

  it("a 20-character answer in a 15-character field gives the server's message and the required banner (live check)", () => {
    const s = steps(start(app), [...before, ["S07", { [V.TYPE_OF_EXPUNGEMENT]: "Misdemeanor" }]]);
    expect(s.screen).toBe("S11");
    const r = submit(app, s, { ___ivn_479: "CIRCUIT", ___ivn_87: "x".repeat(20) });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors["___ivn_87"]).toBe("Value must be at most 15 characters long.");
      expect(r.summary).toBe("Please complete all required fields.");
    }
  });

  it("agencies text allows 600 characters, not 601", () => {
    let s = steps(start(app), [...before, ...felony("C").slice(0, 5)]);
    expect(s.screen).toBe("S32");
    expect(validate(app, s, { ___ivn_187: "x".repeat(600) }).summary).toBeNull();
    expect(validate(app, s, { ___ivn_187: "x".repeat(601) }).errors["___ivn_187"]).toContain("600");
    s = back(app, s);
  });
});

describe("unanswered optional questions (live-checked)", () => {
  interface Row {
    screen: string;
    variable: string;
    observedTarget: string;
    inLoop: boolean;
    edgeIndex: number;
    pathPrefix: [string, Answers][];
  }
  const rows = JSON.parse(readFileSync(new URL("./fixtures/petition-unanswered.json", import.meta.url), "utf8")) as Row[];

  const edgesAnswer = (i: number): Answers =>
    (JSON.parse(readFileSync(new URL("../docs/04-petition-app/raw/edges.json", import.meta.url), "utf8")) as { answer: Answers }[])[i]!.answer;

  it("the fixture matches the table: every provisional route is listed, with a reachable path prefix", () => {
    const fromTable = Object.entries(app.def.routing).flatMap(([screen, r]) =>
      r.verified || r.provisional ? [...(r.verified ?? r.provisional)!.vars].map((v) => `${screen}|${v}|${r.otherwise}`) : [],
    );
    expect(rows.map((r) => `${r.screen}|${r.variable}|${r.observedTarget}`).sort()).toEqual(fromTable.sort());
    for (const row of rows) {
      let s = start(app);
      for (const [block, answer] of row.pathPrefix) {
        expect(app.screenById[s.screen]!.blockId).toBe(block);
        s = answer === null ? loopContinue(app, s) : go(s, answer);
      }
      expect(s.screen).toBe(row.screen);
      // submit the recorded answer without the provisional variable(s); S70 needs M_Enhanc = Yes for its variable to matter
      const route = app.def.routing[row.screen]!;
      const recorded = { ...(edgesAnswer(row.edgeIndex)) };
      for (const v of (route.verified ?? route.provisional)!.vars) delete recorded[v];
      if (row.screen === "S70") recorded[V.M_ENHANC] = true;
      expect(go(s, recorded).screen).toBe(row.observedTarget);
    }
  });

  function varsOf(e: Expr): string[] {
    return e.op === "all" || e.op === "any" ? e.of.flatMap(varsOf) : e.op === "not" ? varsOf(e.of) : e.op === "shortcut" ? [] : [e.var];
  }

  it("every optional yes/no or radio question that drives routing is marked verified or provisional", () => {
    for (const [screenId, route] of Object.entries(app.def.routing)) {
      const optional = new Set(
        app.screenById[screenId]!.fields.filter((f) => !f.required && (f.datatype === "yesnoradio" || f.datatype === "radio")).map((f) => f.var),
      );
      const routed = new Set(route.rules.flatMap((r) => varsOf(r.when)));
      for (const v of routed) {
        if (optional.has(v) && v !== V.F_COND_DISC) {
          expect((route.verified ?? route.provisional)?.vars ?? [], `${screenId} ${v}`).toContain(v);
        }
      }
    }
  });

  it("S07, S63 and S68 unanswered go where the table says", () => {
    const atS07 = steps(start(app), before);
    expect(go(atS07, {}).screen).toBe("S47");
  });
});

describe("S79: installment payment plan (added by the rebuild)", () => {
  const PLAN = "x_installment_plan";
  const AMOUNT = "x_installment_amount";
  const FREQ = "x_installment_frequency";
  const OTHER = "x_installment_other";
  const full: Answers = { [PLAN]: true, [AMOUNT]: "25", [FREQ]: "other", [OTHER]: "on the 1st and 15th" };
  /** Loop and closing answers up to and including S32 (the felony path without S41, S79, S53). */
  const toS41 = (): State => steps(start(app), [...before, ...felony("C").slice(0, 6)]);
  const toS79 = (): State => steps(start(app), [...before, ...felony("C").slice(0, -2)]);
  const shown = (s: State, draft: Answers): string[] => visibleFields(app, s, draft).map((f) => f.var);
  const stored = (item: Answers): Answers => Object.fromEntries(Object.entries(item).filter(([k]) => k.startsWith("x_")));

  it("follows S41 and always continues to S53, whatever is answered or left blank", () => {
    const s = toS79();
    expect(s.screen).toBe("S79");
    for (const a of [{}, { [PLAN]: false }, { [PLAN]: true }, { [PLAN]: true, [FREQ]: "other" }, full]) {
      expect(go(s, a).screen, JSON.stringify(Object.keys(a))).toBe("S53");
    }
  });

  it("reveals amount and frequency on Yes, and the description only for 'other'", () => {
    const s = toS79();
    expect(shown(s, {})).toEqual([PLAN]);
    expect(shown(s, { [PLAN]: false, [FREQ]: "other" })).toEqual([PLAN]);
    expect(shown(s, { [PLAN]: true })).toEqual([PLAN, AMOUNT, FREQ]);
    for (const v of ["weekly", "every_other_week", "twice_per_month", "monthly"]) {
      expect(shown(s, { [PLAN]: true, [FREQ]: v })).toEqual([PLAN, AMOUNT, FREQ]);
    }
    expect(shown(s, { [PLAN]: true, [FREQ]: "other" })).toEqual([PLAN, AMOUNT, FREQ, OTHER]);
  });

  it("limits the amount to 12 and the description to 80 characters", () => {
    const s = toS79();
    expect(Object.keys(validate(app, s, { ...full, [AMOUNT]: "1".repeat(13) }).errors)).toEqual([AMOUNT]);
    expect(Object.keys(validate(app, s, { ...full, [OTHER]: "x".repeat(81) }).errors)).toEqual([OTHER]);
    expect(validate(app, s, { ...full, [AMOUNT]: "1".repeat(12), [OTHER]: "x".repeat(80) }).summary).toBeNull();
  });

  it("stores the answers in the loop item and drops those of hidden fields", () => {
    const s = go(toS79(), full);
    expect(stored(s.draftItem!.answers)).toEqual(full);
    expect(stored(s.globals)).toEqual({});
    expect(stored(go(s, { ___ivn_189: true }).items[0]!)).toEqual(full);
    expect(stored(go(toS79(), { ...full, [PLAN]: false }).draftItem!.answers)).toEqual({ [PLAN]: false });
    expect(stored(go(toS79(), { ...full, [FREQ]: "weekly" }).draftItem!.answers)).toEqual({ [PLAN]: true, [AMOUNT]: "25", [FREQ]: "weekly" });
  });

  it("Back from S53 returns to S79 with the answers, and Back from S79 to where the user came from", () => {
    const s = back(app, go(toS79(), full));
    expect(s.screen).toBe("S79");
    expect(initialDraft(app, s)).toEqual(full);
    expect(back(app, s).screen).toBe("S41");
    const viaPreview = go(go(toS41(), { [V.F_CONV_LAST_5]: false, [V.F_PEND_CHG]: false, [V.F_FINISH_5_AGO]: true, [V.F_PROGESS_QUESTIONS]: { Yes: true } }), {
      ___ivn_644: true,
    });
    expect(viaPreview.screen).toBe("S79");
    expect(back(app, viaPreview).screen).toBe("S52");
  });

  it("Edit pre-fills S79", () => {
    const review = steps(go(toS79(), full), [["S53", { ___ivn_189: true }]]);
    let e = loopEdit(app, review, 0);
    e = steps(e, [["S04", { [V.SKIP_TO_CHARGES]: { Yes: true } }], ...felony("C").slice(0, -2)]);
    expect(e.screen).toBe("S79");
    expect(initialDraft(app, e)).toEqual(full);
  });

  it("drops its answers when the path no longer includes it", () => {
    const review = steps(go(toS79(), full), [["S53", { ___ivn_189: true }]]);
    const list = felony("C").slice(0, -2);
    list[list.length - 1] = ["S41", { ...list[list.length - 1]![1], [V.F_PEND_CHG]: true }];
    const s = steps(loopEdit(app, review, 0), [["S04", { [V.SKIP_TO_CHARGES]: { Yes: true } }], ...list]);
    expect(s.screen).toBe("S47");
    expect(stored(s.items[0]!)).toEqual({});
  });

  it("the replay helpers pass it with nothing answered, or submit a path's own x-installment step", () => {
    const toPath = (list: [string, Answers][]): Path => list.map(([sid, a]) => [app.screenById[sid]!.blockId, a]);
    const prefix = toPath([...before, ...felony("C").slice(0, -2)]);
    const s53 = app.screenById["S53"]!.blockId;
    expect(replayPath(app, prefix).screen).toBe("S53");
    expect(stored(replayPath(app, [...prefix, [s53, { ___ivn_189: true }]]).items[0]!)).toEqual({});
    expect(stored(replayPath(app, [...prefix, ["x-installment", full]]).draftItem!.answers)).toEqual(full);
    let s = start(app);
    for (const [block, answer] of [...prefix, ["x-installment", full] as Path[number]]) s = applyStep(app, s, block, answer);
    expect(s.screen).toBe("S53");
    expect(stored(s.draftItem!.answers)).toEqual(full);
  });
});
