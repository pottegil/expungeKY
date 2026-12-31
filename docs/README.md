# ExpungeKY.com — documentation of the existing site (for the rebuild)

This folder is a complete, verbatim record of the live ExpungeKY.com site and its three Afterpattern apps, captured on
**2026-11-09**. It is the specification for rebuilding the site on Cloudflare Workers. The owner states that the current **flow
and links are correct**; the rebuild must reproduce them.

## ⚠️ Text is legal content — do not change it

The site produces court filings. Its wording (screen text, questions, choice labels, eligibility messages, PDF template text,
form labels) has specific legal meaning. **Every piece of user-facing text must be reproduced exactly as captured**, including
spelling mistakes, odd capitalization, spacing and punctuation. Do not "clean up", rephrase, summarize, or fix typos unless the
owner approves a specific change in writing (the rebuild tracks approved typo corrections in `owner-approvals.md`; see
[BUILD-INSTRUCTIONS-FABLE.md](BUILD-INSTRUCTIONS-FABLE.md) rule 1.8). Where a summary appears in these docs it is labeled as a navigation aid; the
verbatim sources are:

| Source of truth | For |
|---|---|
| `02-wordpress-site/raw-html/*.full.html` | WordPress pages (the `pages/*.md` files are faithful Markdown conversions) |
| `03-eligibility-app/raw/blocks.json`, `04-petition-app/raw/blocks.json`, `05-charge-lookup-app/raw/blocks.json` | App screens (the `screens.md` files print the same strings inside fenced blocks) |
| `*/generated-samples/*.pdf` | Text and layout of PDFs the apps generate |
| `assets/linked-documents/` | Every PDF/ZIP the site links to (byte copies + SHA-256 in `manifest.tsv`) |

## Contents

| File / folder | What it covers |
|---|---|
| [01-site-overview.md](01-site-overview.md) | What the site does, site map, user journeys, where everything is documented. **Start here.** |
| [02-wordpress-site/](02-wordpress-site/) | WordPress pages verbatim (`pages/`), raw HTML (`raw-html/`), header menu ([site-navigation.md](02-wordpress-site/site-navigation.md)), every link with live status ([link-inventory.md](02-wordpress-site/link-inventory.md)), contact form ([contact-form.md](02-wordpress-site/contact-form.md)). |
| [03-eligibility-app/](03-eligibility-app/README.md) | "Does Your Case Qualify?" app: every screen verbatim, routing, variables, flow diagram, printout PDFs. |
| [04-petition-app/](04-petition-app/README.md) | "Create a Petition" app: every screen verbatim, routing, variables, flow diagram, generated petition / order / IFP / re-docket PDFs. |
| [05-charge-lookup-app/](05-charge-lookup-app/README.md) | "Find out what your charge is" one-page helper app. |
| [06-app-platform-behavior.md](06-app-platform-behavior.md) | Behavior shared by the apps (Back, Continue later, loops, live conditional messages, document download, UI strings, colors). |
| [07-known-issues-and-owner-questions.md](../decisions/07-known-issues-and-owner-questions.md) | Broken links, oddities and decisions the owner must make. **Read before building.** |
| [08-live-checks/](08-live-checks/README.md) | Checks made on the live apps during the build (loops, skipped questions, documents the samples never covered). |
| [09-cutover-checklist.md](09-cutover-checklist.md) | Every step for moving expungeky.com to the new site, and who does it. Nothing in it has been done. |
| [10-difference-report.md](10-difference-report.md) | Every known difference between the new site and the live one. |
| [11-official-forms-questions.md](../decisions/11-official-forms-questions.md) | The questions raised by filling the official kycourts.gov forms, each with its answer. |
| [12-decisions-2026-12-30.md](../decisions/12-decisions-2026-12-30.md) | The decisions that closed every open question, with reasons and the Kentucky statutes checked. **Section 1 lists what the owner should still look at.** |
| [owner-approvals.md](owner-approvals.md) | Every typo fix, new or changed wording, replacement link and removal, by row. Nothing on the site changes without an approved row. |
| [00-change-requests/](../decisions/00-change-requests/) | Change requests from the owner as received (`word_docs/`) and as text with what was built (`md_docs/`). |
| [assets/](assets/) | Linked documents + extracted text, the official blank court forms behind each generated PDF ([official-forms/](assets/official-forms/README.md)), logo and hero image, screenshots, list of links embedded inside app screens. |
| [BUILD-INSTRUCTIONS-FABLE.md](BUILD-INSTRUCTIONS-FABLE.md) | Instructions for the model that will build the new site. |

Docs 07, 11, 12 and the change requests are in `decisions/`, beside this folder. That folder is kept on the project owner's
machine and is not in this repository, so links into it do not open here.

## How this was captured

- WordPress pages: public HTML and the WordPress REST API (`/wp-json/wp/v2/pages`, `/wp-json/wp/v2/ufaq`), converted with pandoc.
  Sitemap `/wp-sitemap.xml` lists exactly these pages.
- Afterpattern apps: the apps' own JSON API (the same calls the browser makes). A script started sessions and submitted **every
  possible answer on every screen** (radio choices, yes/no, checkboxes; text fields filled with placeholder tokens like `[V22]`
  so their position in the generated PDFs is visible), recording each screen definition and each transition. Conditional field
  visibility was evaluated exactly as the app defines it, so recorded paths are ones a real user can take.
  For the petition app, identical sub-trees reached by the same earlier radio answers were explored once. Document variants that
  depend on other answers were then captured with targeted runs, and every ambiguous transition was re-verified by replaying it
  against the live app (see the petition README's coverage statement).
- Generated PDFs: produced by the live apps for test answers and downloaded. Form-field maps were extracted from the fillable ones.
- Linked documents: downloaded from their live URLs; HTTP status recorded for every link.

Capture tooling is not part of the product; it lived in a scratch directory and is not needed for the rebuild.
