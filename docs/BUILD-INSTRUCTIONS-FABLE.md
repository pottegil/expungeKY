# Build instructions: rebuild ExpungeKY.com on Cloudflare Workers

You (Fable) are rebuilding ExpungeKY.com, a free Kentucky criminal-record expungement self-help site, as a single project deployed
to **Cloudflare Workers**, using **D1**, **Workers KV** and **R2** where you need storage (see §2.9). The current site is WordPress plus three apps on the no-code platform Afterpattern. Everything about the
current site has been documented in this `docs/` folder. You own the technical design: framework, routing, URL structure,
storage, PDF approach, styling and code organization are your decisions. What you may **not** change is the content, the flow, or
the legal text.

Read these first, in order:

1. [README.md](README.md): the verbatim rule and the map of the docs.
2. [01-site-overview.md](01-site-overview.md): what the site does and the user journeys.
3. [07-known-issues-and-owner-questions.md](../decisions/07-known-issues-and-owner-questions.md): broken links and open decisions.
4. [06-app-platform-behavior.md](06-app-platform-behavior.md): app behaviors you must reproduce.
5. The app folders `03-`, `04-`, `05-` (start with each `README.md`, then `screens.md`).

---

## 1. Non-negotiable rules

1. **Verbatim text.** Every user-facing string comes from the captured sources: `02-wordpress-site/raw-html/`,
   `0x-*/raw/blocks.json`, the `generated-samples/` PDFs and `assets/linked-documents/`. Reproduce it exactly: same words,
   spelling, capitalization, punctuation, line breaks and emphasis. Never paraphrase, "improve", summarize, translate or
   auto-correct. The one exception is **typo correction, which is in scope** but only through the approved list in rule 8.
   Anything else that looks wrong goes on the owner-review list and stays as it is.
2. **Load text from the captured data; don't retype it.** Generate your content files (JSON, YAML, MDX, or whatever you choose)
   *programmatically* from `raw/blocks.json` and the raw HTML, then add an automated test that proves every string survived (see §6).
   Retyping legal text by hand or by model is the most likely source of an embarrassing error.
3. **Same flow.** Each app must offer the same screens, questions, choices, conditional messages, branching and loop behavior
   as recorded in `screens.md` / `raw/edges.json`. Every recorded transition is a required test case.
4. **Same documents.** Generated PDFs (petitions, orders, In Forma Pauperis motion, Jefferson County re-docket form, answer
   printouts) must contain the same text, in the same places, filled from the same answers as the samples in `generated-samples/`.
   Court forms are official AOC forms, so layout fidelity matters.
5. **Same links.** Every link target listed in `02-wordpress-site/site-navigation.md`, `02-wordpress-site/link-inventory.md`
   and `assets/app-embedded-links.md` keeps pointing at the same resource. The only allowed changes:
   - links to the old Afterpattern apps (`john-potter.app.law/...`) point to your new in-site app routes;
   - links to files in `expungeky.com/wp-content/uploads/...` may point to your own copies of the **identical bytes**
     (`assets/linked-documents/`, SHA-256 in `manifest.tsv`);
   - links to a document that exists in several versions point to the newest version, using the mapping in 07 §A (owner decision);
   - links flagged ⚠️ (broken) get the replacement you propose in `docs/owner-approvals.md` once the owner approves it, and stay
     as they are until then (07 §A).
6. **Keep old URLs working.** Redirect every old WordPress URL (`/`, `/start_here_4-29-26/`, `/faq/`, `/about/`, `/contact/`,
   `/contact-from-memo/`, `/ufaqs/how-much-does-an-expungement-cost/`, `/stage/contact`, `/stage/contact/`) and every
   `/wp-content/uploads/...` file path that is in the manifest to its new location. Old links live on in printed checklists,
   PDFs, emails and search results.
7. **Free, no tracking, no for-profit steering.** The About page promises this. No ads, no third-party analytics that profile
   users, no upsells.
8. **Typo corrections (in scope, owner-approved).**
   - *May be corrected:* obvious spelling and typing mistakes in website page text, menu labels, app screen text (questions,
     choices, notes, messages) and the file names of generated documents. Examples: "Convictiions", "Certificatioin",
     "hittng", "Misdemeaor".
   - *Never corrected:* the text of the official AOC court forms and anything else printed inside generated PDFs; statute and KRS
     citations, form numbers, legal terms, names, dates, amounts and URLs; the linked documents (they stay byte-identical).
     Spelling only: no changes to wording, grammar, punctuation style or meaning.
   - *Process:* list each proposed fix in `docs/owner-approvals.md` (location, exact current text, proposed text, status). The
     same file holds the other items the owner has to sign off (new wording, replacement links; see 07).
     Apply only the rows the owner has marked **approved**, through the content-generation script as exact replacements at the
     listed locations, never by hand-editing generated content. The tests in §6 compare against the captured text with the
     approved corrections applied, so any other difference still fails.

## 2. Scope (what to build)

### 2.1 Content pages (from WordPress)
Home, Start Here, FAQ (24 questions shown as an accordion, Q0–Q24), About, Contact. `contact-from-memo` redirects to Contact
and the stray `ufaqs/...` post redirects to the FAQ; Start Here gets a clean URL with the old one redirecting (07 §B).
- Header: logo, title "ExpungeKY", tagline, CONTACT button, and the full dropdown menu exactly as in `site-navigation.md`
  (labels verbatim apart from approved typo corrections, rule 1.8).
- Home content: the red "IMPORTANT CHANGE IN THE LAW…" banner, the headline, a START HERE button, two panels (eligibility app and
  petition app) and the "Already Familiar…" ZIP download panel. The visual arrangement is yours (§5); `assets/screenshots/` shows
  the current one for reference only. The Start Here text refers to the panels by their current positions ("lower left", etc.;
  see 07 §B4), so if the layout moves them, propose the wording change to the owner rather than leaving the text wrong.
- The FAQ page uses a Helpie FAQ accordion; the question/answer text is in `02-wordpress-site/pages/faq.md` and the raw HTML.

### 2.2 Eligibility app (`03-eligibility-app/`)
39 screens with a charge-by-charge loop, live conditional verdict messages, and 5 optional "list of answers" printout PDFs
(the felony printout screen has two template variants chosen by the pardon answer; see that folder).

### 2.3 Petition app (`04-petition-app/`)
The core product: 78 screens. It collects personal information once, then loops over court cases (one petition per case),
branching on Felony / Misdemeanor / Non Conviction. It then runs shared closing steps (Jefferson County re-docket form,
In Forma Pauperis motion, filing instructions, feedback). It generates **official AOC court forms filled with the user's
answers** as fillable PDFs: AOC-496.3 + 496.4 (felony), AOC-496.2 (misdemeanor), AOC-497.2 + 497 (non-conviction), two "Addendum
listing related court proceedings" forms, AOC-026 (In Forma Pauperis), the Jefferson re-docket form, and a sample petition.
`04-petition-app/generated-samples/README.md` maps every template to its official form, explains the `[Vxx]` token convention
(which answer fills which blank), and lists the captured variants (each eligibility basis / case ending ticks different
statutory boxes). `04-petition-app/generated-samples/FIELD-MAP.md` gives the exact form-field name → question mapping (and which answers tick
which boxes), taken from the fillable PDFs the live app produces. Recommended approach (your call): use those fillable PDFs
as templates (clear the values) or the matching official AOC forms, and fill them with a PDF library so that every field matches
the samples. The original Afterpattern templates can't be exported; [assets/official-forms/](assets/official-forms/README.md)
maps every template to its official blank form (already mirrored, at the same revision) and lists what differs. The eligibility printouts are flattened PDFs; rebuild them from their sample text. Note the coverage
statement in `04-petition-app/README.md`: a few routing rows are context-dependent and must be checked against the recorded paths.

### 2.4 Charge lookup helper (`05-charge-lookup-app/`)
A single information page linked from FAQ Q10. It can be a plain content page.

### 2.5 Downloadable files
Serve the expungeky.com-hosted PDFs/ZIPs from `assets/linked-documents/expungeky.com/` unchanged (byte-identical). External
government and DPA documents stay as external links. Large static files can go in R2 or Workers static assets; that's your call.

### 2.6 Contact form and app feedback
Name (required), Email (optional, with the verbatim warning label), Comment or Message (required), Submit. Keep spam protection
(e.g. a honeypot and/or Turnstile). Send submissions by email to ExpungeKY@gmail.com (owner-confirmed) through a Workers-compatible
email service. Draft the success message and put it in `docs/owner-approvals.md` for approval. The apps' feedback screens deliver
to the same address.

### 2.7 "Continue later" (save and resume)
Both main apps let users get a resume link (UI text in `06-app-platform-behavior.md`; FAQ Q22 promises the feature).
Provide an equivalent resume link (owner decision, 07 §C3). The answers include highly sensitive data (SSN, date of birth, criminal
history), so encrypt them in the browser, carry the key only in the link (for example the URL fragment) so the server stores only
data it cannot read, and make links expire. Keep FAQ Q22 and the platform's warning text as they are. See also §4.

### 2.9 Hosting and environments
- **Platform (fixed):** a serverless Cloudflare Workers project, configured with Wrangler. Available storage: Workers static
  assets, **D1** (SQL), **Workers KV** (key-value, with built-in expiry) and **R2** (large files). Which data goes where is your
  call. Likely fits: encrypted resume-link data in KV, using its expiration TTL so expired links delete themselves; D1 for anything
  relational you end up needing; the mirrored documents and PDF templates in R2 or static assets. Store no personal data anywhere
  else, and none unencrypted (§4).
- **Stay within the free tier** unless the owner agrees otherwise. Check Cloudflare's current free-tier limits for each product
  (KV writes per day are the tightest), design so normal traffic fits, and say in the README what happens if a limit is reached.
- **Test deployment:** `expungeky.gill-potter.com`. Set up a separate Wrangler environment for it, with its own D1 database, KV
  namespace and R2 bucket, so test data never mixes with production.
  - Keep it out of search engines: send `X-Robots-Tag: noindex` on every response and serve a `robots.txt` that disallows
    everything. It is a full copy of a legal self-help site and must not compete with the real one in search results.
  - The contact form and app feedback must **not** email ExpungeKY@gmail.com from the test site. Make the destination a
    per-environment setting; the test value is supplied by the project owner.
  - Turnstile, email and any other keys are per-environment secrets (Wrangler secrets / `.dev.vars`), never committed.
- **Production:** `expungeky.com`, later. Moving the domain from WordPress to Workers is the owner's step (DNS cutover). Have
  the production environment, all redirects (rule 6) and a short cutover checklist ready, but do not deploy to production or
  touch DNS without the owner's go-ahead.

## 3. App engine requirements (derived from the captured behavior)

- Screens show Markdown body text and fields of these types: acknowledgement (Continue only), radio, yes/no radio, checkboxes,
  single-line text, multi-line text, and read-only notes.
- **Show-if conditions** are evaluated live on the client: notes and fields appear or disappear the moment an answer changes.
  Conditions are boolean expressions over answers, including named shortcuts (`raw/shortcut_definitions.json`, printed readably
  in `variables.md`).
- **Routing**: the next screen depends on the current and earlier answers. `raw/edges.json` holds every observed transition
  together with the full answer path that produced it. Rebuild the routing rules so they reproduce all of them. Where one answer
  leads to different screens depending on earlier answers, `screens.md` shows which earlier answers decide it.
- **Loops**: the review screen lists the items entered so far, each with Edit and Delete, plus Add and Continue. Back out of a loop
  warns with the verbatim string.
- **Back** keeps the answers already given. **Clear** un-selects a radio answer. **Required** fields block Continue with the verbatim
  validation messages.
- **Documents**: which template(s) attach on a screen can depend on answers (conditional attachment). File names follow the
  patterns in each app README.
- Dates: the printouts print the current date (for example "November 9, 2026"). Match the format.
- Variable names: the author's internal names (`display_map`, in `variables.md`) are useful for naming your own fields.

## 4. Privacy and security

- Users enter SSN, date of birth, address, phone and criminal case details. The current app warns users they may leave SSN/DOB
  blank (verbatim text in the petition app). Minimize what you store: prefer generating PDFs in the browser or in memory without
  persisting answers. Never log answers. If you implement resume links, store as little as possible, encrypt it, expire it,
  and keep the platform's warning text (anyone with the link can see the answers).
- HTTPS only, sensible security headers, no third-party scripts beyond what's necessary.

## 5. Look and feel

You may modernize the visual design, it needs to be bright and inviting, probably something like cartoon or flat illustration:
- Ignore the current design, it is not very good
- Update the interface to the flows.  
- It has to be usable on mobile and desktop screens
- Ensure that the design includes best practices from Web Accessibility

## 6. Verification you must build (acceptance tests)

1. **Text fidelity test:** extract every string from all `raw/blocks.json` files (subquestion, field labels, choice labels, notes,
   collapse bodies) and from the WordPress raw HTML text nodes. Assert each appears exactly in your content source and in the
   rendered output (normalizing only `\r\n` → `\n`, after applying the approved rows of `docs/owner-approvals.md`).
2. **Flow test:** for every entry in each app's `raw/edges.json`, replay its `path` through your engine and assert you land on the
   recorded next screen (`to`) and show the recorded visible notes (`visible_notes`, where present). Entries with a `variant`
   field were added by targeted runs or manual verification and are just as authoritative. Entries with `to: null` are submissions
   the app rejected (e.g. a required field was missing).
3. **Document test:** for each sample in `generated-samples/`, replay its recorded path (`manifest.json`), generate your PDF, extract
   its text (e.g. pdftotext -layout) and diff it against the sample's `.txt`. Ignore only the date line, the order of
   identical whitespace and approved file-name corrections. Get a human to compare layout side by side.
4. **Link test:** crawl your built site and confirm every link target matches the inventories (§1.5), apart from the changes rule 5 allows, and every redirect works.
5. Report every remaining difference to the owner. Do not resolve differences in text by editing text; the only permitted text
   changes are the approved rows in `docs/owner-approvals.md` (rule 1.8).

## 7. Delivery

- Work in small commits on a branch, with a README explaining how to run locally (`wrangler dev`), create the D1 databases, KV
  namespaces and R2 buckets, apply migrations, and deploy to each environment (§2.9).
- Keep the content-generation script (raw capture → your content format) in the repo so content can be regenerated.
- Keep the owner-question list current. Owner decisions live in `../decisions/07-known-issues-and-owner-questions.md` (summary table at
  the top, plus a **Decision** line under each item). Treat them as part of the spec. When the owner answers something during the
  build, write it there immediately, so the decision survives across sessions. Items needing sign-off (typo fixes, new wording,
  replacement links) go in `docs/owner-approvals.md`; batch them so the owner reviews one list rather than many interruptions,
  and never block on them: build with the current text or link and swap it in once approved. Make reasonable defaults for
  technical questions yourself. Any change to text, legal
  logic, links or what data is collected needs the owner's explicit approval.
- Work token-economically; see §8.

## 8. Working economically: you lead, cheaper models do the work

You (Fable) are the lead and final arbiter, and the most expensive model in the project. Spend your own tokens on judgment:
planning, reviewing, deciding, resolving disagreements between subagents and talking to the owner. Delegate the rest to
lower-cost models (for example with the `model` option when you start a subagent):

| Model | Give it | Examples |
|---|---|---|
| **Opus** | Architecture and design decisions you want worked through before you decide | Framework and project layout; data model for screens, show-if conditions and routing; how to derive routing rules that reproduce `edges.json`; PDF-filling approach; resume-link storage and encryption design |
| **Sonnet** | Coding tasks | Content-generation script; flow engine; UI components; PDF filling; the test suites in §6; redirects |
| **Haiku** | Grunt work | Copying/downloading files; running tests and summarizing only the failures; text and link checks; inventories; extracting PDF text; formatting; updating lists |

How to keep costs down:
- **Write self-contained briefs.** Point the subagent at the exact doc files and sections it needs instead of pasting them, say
  what "done" looks like, and ask for a short answer (result, files changed, failures only). Don't have it echo large files back.
- **Don't read bulk data into your own context.** `raw/blocks.json`, `raw/edges.json` (666 petition transitions), the
  `generated-samples/` text files and the PDFs are for scripts and subagents to query. Read summaries and `screens.md` sections
  as needed.
- **Let tests be the judge.** Check delegated work by running the §6 tests (a Haiku task), not by re-reading it yourself. Review
  diffs where judgment matters: engine logic, PDF field mapping, privacy.
- **Escalate only when needed.** If a Haiku task fails twice, hand it to Sonnet; if Sonnet is stuck on a design question, take it to
  Opus or decide yourself.
- **Run independent tasks in parallel, and don't duplicate work.** Give each subagent its own files so they don't collide.
- **Rule 1.2 applies to every model.** No model at any tier retypes legal text; content always comes from the generation script.
