# Owner approvals

Everything that needs the owner's sign-off before it goes live: typo fixes, new wording and replacement links
(build instructions rule 1.8 and §7; decisions in [07](07-known-issues-and-owner-questions.md)).

**How to approve:** change a row's Status from `proposed` to `approved` (or `rejected`), or tell the builder the row IDs.
Nothing changes on the site until a row says `approved`. Until then the site shows the current text or link exactly as
captured.

**How rows are applied:** the content-generation script reads this file and applies `approved` rows as exact replacements
at the listed location. If the current text is not found exactly once at that location, the build fails. The acceptance
tests compare the site against the captured text with only the approved rows applied, so any other difference still fails.

Status values: `proposed` (waiting for the owner), `approved`, `rejected`.

Location format (read by the script, so keep it exact):

| Prefix | Meaning | Example |
|---|---|---|
| `eligibility:` / `petition:` / `charge-lookup:` | App screen text: `<app>:<Sxx>:body`, `<app>:<Sxx>:field:<variable>:label`, `<app>:<Sxx>:choice:<variable>:<value>:label` | `petition:S03:body` |
| `page:` | Website page text: `page:<page>` | `page:faq` |
| `menu:` | Header menu label | `menu:Expungement Forms` |
| `filename:` | Download file name of a generated document | `filename:petition:S75` |
| `link:` | A link target: `link:<where>` | `link:page:faq` |
| `new:` | Text that does not exist today | `new:contact-success` |

Current and proposed text are written between backticks, exactly as they appear, spaces included.

## A. Typo corrections

Spelling only. Never applied to text printed inside the generated PDFs, statute citations, form numbers, legal terms,
names, dates, amounts or URLs.

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|

## B. New or changed wording

Text the rebuild needs that was not captured (for example the contact form's confirmation message), and wording that must
change because the layout changed (Start Here panel positions, 07 §B4).

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|

## C. Replacement links

Broken links (07 §A) and links moved to the newest version of a document (07 §A version mapping). For links, the current
and proposed text are the full URLs.

| ID | Location | Current text | Proposed text | Status |
|---|---|---|---|---|
