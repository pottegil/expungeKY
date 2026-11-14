# Live checks of the Afterpattern apps (loops, overflow notes, Exit)

Date: 2026-11-13. Scope: second-and-later loop iterations (never captured before), the "agencies >= 250 characters"
notes in the petition app, and the Exit button. Placeholder answers only. Only one session in flight at a time, at least 2.5 s
between requests, no feedback screen submitted or even reached.

Budget used: 5 sessions (eligibility 2, petition 3) and roughly 125 requests (about 105 counted exactly, the rest are the
browser pane's page and asset loads, estimated). One HTTP 500, caused by my own mistake (see "Errors"). No 429s.

## API as rediscovered (about 8 discovery requests: page HTML, two JS bundles)

- The page HTML has `<div id="data-node" data-compiled_app_id=...>` (eligibility 586980, petition 587023).
- Start: `POST /{compiled_app_id}/new`, JSON body = the URL params (`access_key`, `app_path`, ...) plus `compiled_app_id`.
  Response `object` = session state (`id`, `metadata.session_key`, `block`, `variables`, `loop_variable_in_progress`, ...).
- Read state: `GET /sessions/{id}`. It needs the session cookie set by `/new`; without it the answer is `Unauthorized`.
- Everything else: `PATCH /sessions` with `{session_key, app_session_id, update_type, variables, visited_block_id, loop_index}`.
  `update_type` values seen in the client: `submission` (variables = the answer dict, visited_block_id = block id),
  `repeat_loop` (the Add button), `terminate_loop` (the loop Continue button), `edit_element` and `delete_element` (loop_index = 0-based
  item index). `PATCH /sessions/back` with `{session_key, app_session_id}` is Back. Every call returns the new state.
- The loop review block has `type: "loop_review"`, id `loop-review`, no fields, `back_button: false`.
  UI strings: `loops.add` Add, `loops.edit` Edit, `loops.delete` Delete, `loops.continue` Continue,
  `loops.back-warning` "Going back will undo the entire loop. Are you sure you want to proceed?".
- Do not send `repeat_loop` (or other loop actions) when the session is not on the loop review screen: the server answers HTTP 500.

## A. Eligibility loop (S16, `___ivn_1`)

Evidence: `raw/elig1_*.json`, `raw/elig2_*.json` (each file has the request and the response).

- Review screen as served (`raw/elig1_s06.json`, block `loop-review`): only `subquestion` text, `fields: []`, `back_button: false`.
  The items are not in the block. The client draws them from `variables.values.___ivn_1`, which is an array with one entry per
  item (`[null]`, then `[null, null]`). The client label is `"{n}"` or `"{n} - {value}"` when the entry is a non-empty string.
  Here the entries are `null`, so the rows are labelled just `1`, `2`. Each row has Edit and Delete; below are Add and Continue.
- (1) Add: serves S02 ("What kind of record...") with Back enabled and no pre-filled answer (`raw/elig1_add.json`). The loop
  restarts at the first screen after S01. S01 is not repeated.
- (2) Second charge via S02 NC, S05 NC_Other, S14, then S16 again: two items, `[null, null]`, labelled 1 and 2.
  The served `variables` never contain per-iteration answers (values show only the loop array). The server stores them per item:
  see (3).
- (3) Edit item 1 (`edit_element`, loop_index 0): serves S02 with the field `default` set to the stored first-iteration value
  (`F_Guilty`, although the second item was NC), and S03 and S06 also come pre-filled (`___ivn_110` true, `___ivn_88` false).
  Continuing through the same screens returns to S16 with the item count unchanged (`raw/elig1_edit0_s06.json`).
- (4) Delete (`delete_element`): no confirmation call; the item is removed at once and the array shrinks. Deleting item 1 of 2 renumbers:
  in `raw/elig2_edit_idx0.json` the survivor (originally item 2, NC) is now index 0 and Edit pre-fills `NC`. Deleting the last
  remaining item leaves an empty review screen (`___ivn_1: []`, still `loop-review`, no error, Add and Continue still offered).
- (5) Back: on the first in-loop screen of an added iteration (S02) Back returns to S16 with the item count unchanged: no
  third item (`raw/elig1_add2_back.json`). The "Going back will undo the entire loop" text is a client-side modal that appears when
  the current block is `loop_review` (the review block says `back_button: false`, so a real user may never see Back there; the
  API still accepts it). I called `PATCH /sessions/back` once from the (empty) review screen: it went to S01 with
  `loop_variable_in_progress: null` (loop state dropped); `raw/elig1_back_from_review.json`. I did not test it with items present.
  The server shows no confirmation parameter: the confirmation is purely client side.

## B. Petition loop (S47, `___ivn_14`)

Evidence: `raw/pet1*.json` (loop), `raw/pet1_14_1571112.json` (S47 as served). Shortest route used: the recorded
S01..S27 (DWP) -> S35 "Yes" -> S47, 14 submissions.

- Review screen S47: `loop-review`, no fields. Variables `{"___ivn_14": [null]}`: label "1" (no value), same Edit/Delete rows.
  Its text already tells users: "edit" takes you "to the beginning of that portion of the app" and earlier answers need not be re-entered.
- Add (`repeat_loop`): does NOT re-enter at S01, S02, S03 or S07. It serves **S04** (block 1571043, the "skip" tick-box screen
  that follows S03), `back_button: true` (`raw/pet1_add.json`). So the personal information (S02) and the lawyer/preview question (S03) are not
  asked again; they are outside the loop. The loop body starts at S04 and includes S07 (type of case) and everything after it.
- Second iteration reached S47 again with `[null, null]` (labels 1, 2).
- Edit item 1 (`edit_element`, index 0): also lands on S04, with the S04 field default shown as `{"Yes": false}` (stored value; identical to
  the static default, so pre-fill is not proven here, though the eligibility app proved it). Back from there returned to S47.
- Delete: immediate, no confirmation; items shrink `[null,null]` -> `[null]` -> `[]` (`pet1_del0`, `pet1_del_last`); empty review stays on `loop-review`.
- Back from the empty review went to S03 (block 1571029) with `loop_variable_in_progress: null`, i.e. to the last screen before the loop.
  So the loop body starts right after S03.

## C. Overflow notes (S46 on the non-conviction path)

Evidence: `raw/pet2_14_1571108.json` (S46 as served, block 1571122); the 14-request route is S01..S27 "Acquittal" -> S34 "No" -> S46.

- The note `___ivn_bb57802729de4ec3b6a4571edceb1475` is served with `showIf: true` and one `showIfExpressions` entry whose
  `leftHandValue` is the variable `___ivn_aa66626cbe8940e4bb24be3dc15133be`. The state's `variables.definitions` defines that variable
  as two expressions: `string_length(___ivn_170)` and, linked with the operator `number_greater_or_equal`, the constant `250`
  (reads as: character length of the agencies text >= 250). The text field `___ivn_170` has `max: 600`.
  (`showIf: false` on a field means always visible; `true` means evaluate the expressions.)
- The decision is made **in the browser from that definition**. The client JS (`index-*.js`) holds the operator library
  and the `showIf` evaluation; the server returns no computed visibility. Confirmed live in the browser pane: typing in the
  field produced zero network requests.
- Observed live (real client, session on S46): empty field -> notice hidden; 6 characters (`[V170]`) -> hidden; 364 characters -> shown.
  The exact boundary (249 vs 250) was not tested. The real-user view of a short answer is therefore **no NOTICE**.
  The earlier capture's recording of these three notes as visible with a 6-character answer does not match real behaviour.
- Oddity to keep as-is: the NOTICE text says "300 characters" while the trigger is 250 (and the field maximum is 600). Not changing it.
- The same pattern is expected on S32 (`___ivn_5570...`) and S64 (`___ivn_319a...`); only S46 was checked.

## D. Exit button

The client renders `<a class="btn-exit" href={exitButtonUrl}>Exit</a>` in the navbar: a plain link, no API call. The navbar is
hidden in both apps (theme setting `hideNavbar`, documented in doc 06), and the DOM of the live petition screen contained no
`a.btn-exit`. So real users do not see an Exit button; nothing to rebuild. The target URL was not observable.

## Errors and unknowns

- One HTTP 500: `repeat_loop` sent while on S01 (my own mistake; no state change). Documented above.
- The browser pane's first page load created a third petition session; I advanced that one to S46 for the visual check.
  Sessions were left abandoned mid-flow; none passed S47's Continue or any feedback screen.
- Not determined: per-iteration storage format on the server (only the loop array is exposed); the Exit URL; exact 249/250 boundary;
  whether the second petition iteration can choose a different case type (it re-enters at S04 and S07 is inside the loop, so yes by the flow;
  not run); `terminate_loop` behaviour (never pressed, because the next screen is the feedback screen).
- Raw files include placeholder data only. Session keys inside are single-use test sessions.
