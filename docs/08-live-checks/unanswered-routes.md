# Unanswered optional questions, empty printout labels, required acknowledgement

Date: 2026-11-13. Eligibility app 586980. One session (id 34177766), 70 requests to john-potter.app.law (plus one download from
the S3 pre-signed URL). No 429/5xx. Placeholder answers only. Never went past S16 with Continue, feedback screen never reached.
Evidence: `raw/elig3_*.json` (request + response, file name = step label), `raw/elig3_s28_empty_label.pdf`.

How an empty submission was sent: `PATCH /sessions` with `variables: {}` (field omitted). One extra check sent
`{"___ivn_122": null}` on S02 (`raw/elig3_s1_i14_s02_nullvalue.json`): same result as omitted. What the real client sends for an
untouched field was not verified in the client bundle (not looked at).

## 1. Unanswered optional question

Walk: one session, using Add (`repeat_loop`) from S16 to start each branch again at S02 (Add after an unanswered S02 works).
Every field below is `required: false` in `content/apps/eligibility.json`.

| Screen | Variable | Required? | Our guess | Observed next screen | Evidence file |
|---|---|---|---|---|---|
| S02 | ___ivn_122 (radio) | no | S16 | **S16** (confirmed) | elig3_s1_s02_empty |
| S03 | ___ivn_110 (yes/no) | no | S07 | **S16** (REFUTED) | elig3_s1_i2_s03_empty |
| S04 | ___ivn_147 | no | S09 | **S16** (REFUTED) | elig3_s1_i7_s04_empty |
| S06 | ___ivn_88 | no | S16 | **S16** (confirmed) | elig3_s1_i4_s06_empty |
| S07 | ___ivn_118 | no | S06 | **S16** (REFUTED) | elig3_s1_i3_s07_empty |
| S08 | ___ivn_136 | no | S17 | **S16** (REFUTED) | elig3_s1_i9_s08_empty |
| S09 | ___ivn_145 | no | S16 | **S16** (confirmed) | elig3_s1_i8_s09_empty |
| S15 | ___ivn_72 | no | S22 | **S16** (REFUTED) | elig3_s1_i5_s15_empty |
| S24 | ___ivn_101 | no | S31 | **S16** (REFUTED) | elig3_s1_i10_s24_empty |
| S25 | ___ivn_22 | no | S16 | **S16** (confirmed) | elig3_s1_i13_s25_empty |
| S30 | ___ivn_97 | no | S16 | **S16** (confirmed) | elig3_s1_i11_s30_empty |

Pattern: an unanswered optional yes/no or radio question always ends the charge and goes to S16, no error, no message, and the
server accepts it. No verdict note is shown (none can be, the answer is unset). The S02 empty submission produced
`___ivn_1: []`; later empty branches grew the loop array like any other item (`[null, ...]`), so each counts as an item on S16.
For S03, S04, S07, S08, S15, S24 the routing therefore treats "not answered" as "end of this path", not as "No".
Each screen was reached by answering the preceding screens along the recorded path (`F_Guilty`, S03 Yes / No, S06 Yes, `M_Guilty`,
S04 Yes / No, S08 No, S17 No, S24 Yes, `NC`, `NC_A`, S10 `___ivn_181: false`, S18 `___ivn_20: false`).

## 2. Printout with an empty label

- S28 (felony, pardon = Yes, eligible, box ticked `f_Wants: true`, label omitted): served block has
  `pdfAttachments[0].attachmentFilename` = `" - Answers_Felony_Pardon"` (with a **leading space**: empty label + `" - "` +
  suffix). Template `List_of_Answers_Felony_Pardon(6-23)`, globalTemplateId 12. Sending the label as `""` instead of omitting it
  gives the identical file name (`raw/elig3_s1_i6_s22_emptystr.json`). Evidence: `elig3_s1_i6_s22_nolabel.json`.
- `assembledDocuments["12"]` was `status: processing, url: null` on the submit response and `completed` with an S3 URL on the next
  `GET /sessions/{id}` (`elig3_s1_i6_s28_get.json`, signature redacted). `content-disposition` of the S3 response is just
  `attachment` (the name comes from the client, not the server).
- One download: `raw/elig3_s28_empty_label.pdf` (203485 bytes). `pdftotext -layout` first lines:
  `November 13, 2026` / `Downloaded from ExpungeKy.com on` / `CASE NAME OR ANOTHER IDENTIFIER:` (nothing after the colon) /
  `What kind of record do you want to Expunge?` / `I want to expunge a Felony conviction.` So the empty label prints as a blank.
- Misdemeanor, S31 (S04 Yes = voided, S24 No = not enhanceable) -> **S37**, label omitted:
  `attachmentFilename` = `" --List_of_Answers_Misdemeanors"` (leading space, then `--`). Not downloaded.
  Evidence: `elig3_s1_i12_s31_nolabel.json`. Continue on S37 and S28 (`___ivn_241` / `___ivn_233` true) go to S16.

## 3. Required field enforced by the server?

Yes. S01 submitted with `variables: {}`: HTTP 200, `{"success": false, "errors": {"1154985": "Required"}}` (key = field id), no
state change (`elig3_s1_s01_noack.json`). But `{"___ivn_68": false}` is **accepted** and advances to S02
(`elig3_s1_s01_false.json`): the server only checks that the value is present, not that the box is ticked. Only the
omitted-variable case was tested for other required fields (not tested: S17, S22, S31 radios).

## Not determined

- What the browser client sends for an untouched field (assumed omitted; null behaves the same).
- Required radios S17/S22/S31 rejection (assumed same "Required" error as S01).
- Reached S16 via empty answers only; Continue on S16 was not pressed.
