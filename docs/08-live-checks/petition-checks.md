# Petition app live checks: unanswered optional questions, S70 note visibility, Edit pre-fill, field limits

Date: 2026-11-13. Target: petition app 587023 (`kentucky-create-a-petition-1-1`). Placeholder answers only (`[Vnn]` tokens, `X`
repeated). One session in flight at a time, at least 2.6 s between requests, no 429/5xx. Never went past S74; S74 was not
submitted; the feedback screens were not reached. No PDF downloaded.
Evidence: `raw/pet3_*.json` (request + response; the walk steps are stored in compact form: screen, fields with defaults, loop
variable, values; the decisive steps are stored in full). Session keys are redacted.

An omitted variable was sent as `variables: {}` (or the other fields only), as in the eligibility checks.

## 1. Unanswered optional question (the 9 entries of `tests/fixtures/petition-provisional.json`)

All requests returned HTTP 200 with `success: true` and no errors; no message is shown.

| Screen | Variable | Our guess | Observed | Evidence file |
|---|---|---|---|---|
| S07 | ___ivn_16 (type of case) | S47 | **S47** (confirmed) | pet3_A_t0_S07_unanswered |
| S41 | ___ivn_243 (F_CONV_LAST_5), other two "eligible" (244 No, 245 Yes), 359 Yes, 638 {Yes:false} | S47 | **S47** (confirmed) | pet3_A_t1_S41_243_unanswered |
| S41 | ___ivn_244 (F_PEND_CHG), other two eligible | S47 | **S47** (confirmed) | pet3_A_t2_S41_244_unanswered |
| S41 | ___ivn_245 (F_FINISH_5_AGO), other two eligible | S47 | **S47** (confirmed) | pet3_A_t3_S41_245_unanswered |
| S70 | ___ivn_376 (M_Enhanc_Pass), with M_Enhanc = Yes, 368/369/372 = No | S47 | **S47** (confirmed) | pet3_B_t4_S70_376_unanswered |
| S56 | ___ivn_274 (NC_A_60_D) | S47 | **S46** (REFUTED: the same screen as an answered Yes or No) | pet3_C_t5_S56_unanswered |
| S63 | ___ivn_290 (NC_DWOP_M_1) | S47 | **S47** (confirmed; same as answered No) | pet3_C_t6_S63_unanswered |
| S68 | ___ivn_406 (IFP) | S74 | **S74** (confirmed; same as answered No) | pet3_C_t7_S68_unanswered |

Notes
- For reference, the recorded eligible S41 answers (243 No, 244 No, 245 Yes) go to S53 (edge 38); with any one of the three
  omitted the app went to S47, i.e. an unanswered question behaves like the "not eligible" answer.
- S70 with M_Enhanc = Yes and 376 omitted gives S47 (the recorded route with 376 = Yes and the other answers "eligible" goes to S75).
- S56 unanswered: the next screen is S46 (agencies), so the case is not ended. This was the only refuted guess.
- S68 was reached by the recorded route (S47 Continue via `terminate_loop` -> S59 {201 true} -> S67 {206 true} -> S68). The result
  screen S74 was seen and left unsubmitted.
- S07 unanswered adds a loop item (`___ivn_14: [null]`), as in the eligibility app.

## 2. S70 note visibility (real client, browser pane)

Session built by API-style calls made from the page (same cookie), then the page was reloaded: the client resumes the session
with `GET /sessions/{id}` using `sessionStorage.app_session_id`, so no new session is created. Clicking radios sent no requests.
Evidence: `raw/pet3_B_s70_note_visibility.json`.

Notes on S70: ___ivn_374 (sex offense), ___ivn_375 (five years), ___ivn_377 (enhancement period, "NOT 376" via the shortcut
`___shortcut_376_false`), ___ivn_378 (pending), ___ivn_434 (feedback link, always shown).

| State | ___ivn_376 question shown | Notes visible |
|---|---|---|
| (a) before answering | no | only ___ivn_434 |
| (b) M_Enhanc = No, others "eligible" (368 No, 369 No, 372 No) | no | only ___ivn_434. **___ivn_377 is NOT visible** |
| (c) M_Enhanc = Yes, 376 unanswered | yes | only ___ivn_434 |
| (d) M_Enhanc = Yes, 376 = Yes | yes | only ___ivn_434 |
| (e) M_Enhanc = Yes, 376 = No | yes | ___ivn_377 and ___ivn_434 |

Conclusion: the capture tool's assumption (note visible when M_Enhanc = No) is REFUTED. ___ivn_377 is visible only when
376 is answered No (state e). The shortcut `___shortcut_376_false` reads as "376 is false", not "NOT 376" over a missing value;
unanswered counts as not false. Checked in the rendered DOM (text content), not only the visible text.

## 3. Edit pre-fill in the petition loop

Yes, Edit pre-fills the stored answers. Session C, one item at S47 whose S07 was "Non Conviction" (the S07 default is `null`).
`edit_element` (loop_index 0) serves S04, then on continuing: S08 `___ivn_588` true, S12 `___ivn_590` true, S18 `___ivn_594`
true, **S07 `___ivn_16` = "Non Conviction"**, S10 with every text field filled (`[V121]` .. `[V131]`, court `DISTRICT`, checkbox
{Yes:false}), S14 likewise, S21 {yes:false}, S27 `___ivn_261` = "DWOP" (the last stored value, because I had changed the path in
the same iteration). S34 and S45 came with default `null`: the answers given on the earlier Acquittal path had been replaced when
the path switched to DWOP, so answers off the current path appear to be cleared (observation, not tested further).
Also: Back from S56 to S27 within an iteration serves S27 with `default: "Acquittal"` (the stored value).
Back from S47 (one item, nothing in progress) goes to S03 and drops the loop (`loop_variable_in_progress: null`, items gone);
after that the loop restarts from S03 -> S04 (`pet3_A_back_from_S47`). Evidence: `pet3_C_e0_edit` (full), `pet3_C_e1_*`.

## 4. Character limits on S09/S10/S11-type screens

Checked on S11 (the same field pattern as S09/S10): the text inputs have no `maxlength` attribute and there is no
character counter; 20 characters were accepted in a field with max 15. The limit is enforced by the server on Continue:
HTTP 200, `{"success": false, "errors": {"1732192": "Value must be at most 15 characters long."}}` (key = field id). The client shows
that sentence at the field and a banner "Please complete all required fields." above Continue; the screen stays on S11 and the
state does not change. Evidence: `raw/pet3_B_s11_maxlen.json`. Not checked: the textarea (S46, max 600) and whether
the message wording differs for other maxima.

## Budget and errors

- Sessions: 3 (A felony path, 4 petitions via Add; C non-conviction path; B browser, misdemeanor path to S70). Limit 8.
- Requests: 93 counted by my script (including one `robots.txt` probe after a local SSL error in my first script, which never
  reached the server), plus about 24 API calls from the browser page and about 25 page and asset loads in the pane (estimated)
  = about 145 in total. Limit 450.
- Errors: no 429 or 5xx. One local SSL certificate error in the first script (Python 3.12 without CA bundle), fixed by using
  `/usr/bin/python3`. One `Unauthorized` reply (HTTP 200, `success: false`) to a PATCH sent from the page after a reload lost the
  in-page session key; the session state was unchanged (GET first, then re-sent). One expected validation error (section 4).
- Sessions were left abandoned at S47 (A), S74 (C, before submitting) and S47 (B).

## Not determined

- Pre-fill of S09/S11 (felony and misdemeanor) text fields on Edit was not walked (S10 was).
- Behaviour of an unanswered S07 on a second iteration; textarea max enforcement; whether stored answers off the current path are
  really cleared.
