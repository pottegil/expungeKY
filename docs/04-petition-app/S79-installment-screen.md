# S79: installment payment plan (added by the rebuild)

The old app never asked about "REQUEST FOR INSTALLMENT PAYMENT PLAN" on page 3 of the felony application (AOC-496.3). The
owner decided to add one screen for it (official-forms question F-1). The old app has no screen S79; `screens.md`, `flow.md`
and `variables.md` describe only the captured screens.

## Words

All text comes from the approved rows N25-N35 of `docs/owner-approvals.md`. The generator reads them; it stops if a row is
missing, not approved, duplicated or unused. The Yes/No labels are the platform's usual strings.

## Where it sits

Felony path, inside the petition loop, just before the final felony petition:

- S41 (eligible answers) -> S79 (before this screen was added: -> S53)
- S52 (eligible answers) -> S79 (before: -> S53)
- S79 -> S53, whatever is answered or left blank

Ineligible answers go where they went before and never see S79. Back from S53 returns to S79; Back from S79 returns to S41
or S52. Its answers are part of the petition (loop item): Edit pre-fills them, and they are dropped if the path no longer
includes S79. Screen id `S79`, block id `x-installment`.

## Fields

None is required.

| Variable | Type | Shown when | Stored values | Longest | Text row |
|---|---|---|---|---|---|
| `x_installment_plan` | yes/no | always | true, false | | N27 |
| `x_installment_amount` | text | plan is Yes | as typed | 12 | N28 |
| `x_installment_frequency` | radio | plan is Yes | `weekly`, `every_other_week`, `twice_per_month`, `monthly`, `other` | | N29, N30-N34 |
| `x_installment_other` | text | plan is Yes and frequency is `other` | as typed | 80 | N35 |

The last condition uses the shortcut `x_installment_frequency_other`. Body: N25 (bold title line) and N26 (paragraph).

## Code

- `scripts/lib/added-screens.ts`: structure (ids, order, types, show-if, limits).
- `src/engine/apps/petition.ts`: routing.
- Recorded paths have no step for S79; `tests/helpers/replay.ts` and `scripts/lib/petition-samples.ts` pass it with an empty
  answer. In `tests/flow-petition.test.ts`, 15 recorded edges from S41/S52 to S53 go through this one insertion.
