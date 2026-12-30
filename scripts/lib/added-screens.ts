// Screens the rebuild adds to a captured app (owner decisions). Only the STRUCTURE lives here: ids, field order, datatypes,
// show-if and length limits. Every word comes from the approved `new:<app>:<screen>:...` rows of docs/owner-approvals.md;
// a missing, unapproved, duplicated or unused row stops the generator.
//
// S79 (petition): installment payment plan for the felony expungement fee, asked just before the final felony petition.
// See docs/04-petition-app/S79-installment-screen.md.

import { isApproved, type ApprovalRow } from "./approvals.ts";

export const INSTALLMENT_SCREEN = "S79";
/** Deliberately non-numeric, so it can never collide with a captured block id. */
export const INSTALLMENT_BLOCK = "x-installment";

interface AddedField {
  var: string;
  datatype: "yesnoradio" | "radio" | "text";
  showIf?: string;
  showIfOperator?: "boolean_and";
  showIfRight?: string;
  max?: number;
  /** Stored values, in display order. */
  choices?: string[];
}

interface AddedScreen {
  app: string;
  id: string;
  blockId: string;
  fields: AddedField[];
  shortcuts: Record<string, unknown>;
}

const PLAN = "x_installment_plan";
const FREQUENCY = "x_installment_frequency";
const FREQUENCY_IS_OTHER = "x_installment_frequency_other";

export const ADDED_SCREENS: AddedScreen[] = [
  {
    app: "petition",
    id: INSTALLMENT_SCREEN,
    blockId: INSTALLMENT_BLOCK,
    fields: [
      { var: PLAN, datatype: "yesnoradio" },
      { var: "x_installment_amount", datatype: "text", showIf: PLAN, max: 12 },
      { var: FREQUENCY, datatype: "radio", showIf: PLAN, choices: ["weekly", "every_other_week", "twice_per_month", "monthly", "other"] },
      { var: "x_installment_other", datatype: "text", showIf: PLAN, showIfOperator: "boolean_and", showIfRight: FREQUENCY_IS_OTHER, max: 80 },
    ],
    shortcuts: {
      [FREQUENCY_IS_OTHER]: {
        mode: "expressions",
        expressions: [
          {
            order: 1,
            leftHandValue: FREQUENCY,
            rightHandValue: '"other"',
            operatorIdentifier: "string_equal",
            linkingOperatorIdentifier: null,
            leftHandSyntacticType: "variable",
          },
        ],
      },
    },
  },
];

/** Append the added screens (and their shortcuts) of `appKey` to the generated content, in place. */
export function addScreens(appKey: string, content: { screens: any[]; shortcuts: Record<string, unknown> }, rows: ApprovalRow[]): void {
  for (const def of ADDED_SCREENS.filter((s) => s.app === appKey)) {
    const prefix = `new:${appKey}:${def.id}:`;
    const mine = rows.filter((r) => r.location.startsWith(prefix));
    const used = new Set<ApprovalRow>();
    const words = (suffix: string): string => {
      const location = prefix + suffix;
      const hits = mine.filter((r) => r.location === location);
      if (hits.length !== 1) throw new Error(`Added screen ${def.id}: expected 1 approval row for ${location}, found ${hits.length}`);
      const row = hits[0]!;
      if (!isApproved(row)) throw new Error(`Added screen ${def.id}: approval row ${row.id} (${location}) is not approved`);
      if (row.proposed === "") throw new Error(`Added screen ${def.id}: approval row ${row.id} has no text`);
      used.add(row);
      return row.proposed;
    };

    if (content.screens.some((s) => s.id === def.id || s.blockId === def.blockId)) throw new Error(`Added screen ${def.id} already exists`);
    content.screens.push({
      id: def.id,
      blockId: def.blockId,
      type: "question",
      // Same Markdown shape as the captured screens: a bold title line, then the paragraph.
      body: `**${words("body:title")}**\n\n\n${words("body:text")}`,
      backButton: true,
      fields: def.fields.map((f, i) => ({
        id: `${def.blockId}-${i + 1}`,
        var: f.var,
        name: null,
        datatype: f.datatype,
        label: words(`field:${f.var}:label`),
        collapseBody: null,
        required: false,
        order: i + 1,
        showIf: f.showIf ?? null,
        showIfOperator: f.showIfOperator ?? null,
        showIfRight: f.showIfRight ?? null,
        min: null,
        max: f.max ?? null,
        default: null,
        choices: (f.choices ?? []).map((value, j) => ({ value, label: words(`choice:${f.var}:${value}:label`), order: j + 1 })),
      })),
      attachments: [],
    });
    for (const [name, shortcut] of Object.entries(def.shortcuts)) {
      if (name in content.shortcuts) throw new Error(`Added screen ${def.id}: shortcut ${name} already exists`);
      content.shortcuts[name] = shortcut;
    }
    const unused = mine.filter((r) => !used.has(r));
    if (unused.length) throw new Error(`Added screen ${def.id}: unused approval rows ${unused.map((r) => r.id).join(", ")}`);
  }
}
