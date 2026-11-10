# Build instructions: rebuild ExpungeKY.com on Cloudflare Workers

You (Fable) are rebuilding ExpungeKY.com, a free Kentucky criminal-record expungement self-help site, as a single project deployed
to **Cloudflare Workers**. The current site is WordPress plus three apps on the no-code platform Afterpattern. Everything about the
current site has been documented in this `docs/` folder. You own the technical design: framework, routing, URL structure,
storage, PDF approach, styling and code organization are your decisions. What you may **not** change is the content, the flow, or
the legal text.

Read these first, in order:

1. [README.md](README.md): the verbatim rule and the map of the docs.
2. [01-site-overview.md](01-site-overview.md): what the site does and the user journeys.
3. [07-known-issues-and-owner-questions.md](07-known-issues-and-owner-questions.md): broken links and open decisions.
4. [06-app-platform-behavior.md](06-app-platform-behavior.md): app behaviors you must reproduce.
5. The app folders `03-`, `04-`, `05-` (start with each `README.md`, then `screens.md`).

---

## 1. Non-negotiable rules

1. **Verbatim text.** Every user-facing string comes from the captured sources: `02-wordpress-site/raw-html/`,
   `0x-*/raw/blocks.json`, the `generated-samples/` PDFs and `assets/linked-documents/`. Reproduce it exactly: same words,
   spelling (typos included), capitalization, punctuation, line breaks and emphasis. Never paraphrase, "improve", summarize,
   translate or auto-correct. If something looks wrong, add it to an owner-review list and leave it as it is.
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
   - links flagged ⚠️ (broken) stay as they are unless the owner decides otherwise (see 07).
6. **Keep old URLs working.** Redirect every old WordPress URL (`/`, `/start_here_4-29-26/`, `/faq/`, `/about/`, `/contact/`,
   `/contact-from-memo/`, `/ufaqs/how-much-does-an-expungement-cost/`, `/stage/contact`, `/stage/contact/`) and every
   `/wp-content/uploads/...` file path that is in the manifest to its new location. Old links live on in printed checklists,
   PDFs, emails and search results.
7. **Free, no tracking, no for-profit steering.** The About page promises this. No ads, no third-party analytics that profile
   users, no upsells.

## 2. Scope (what to build)

### 2.1 Content pages (from WordPress)
Home, Start Here, FAQ (24 questions shown as an accordion, Q0–Q24), About, Contact. Decide with the owner whether
`contact-from-memo` and the stray `ufaqs/...` post are kept or redirected (07 lists them).
- Header: logo, title "ExpungeKY", tagline, CONTACT button, and the full dropdown menu exactly as in `site-navigation.md`
  (labels verbatim, including their typos).
- Home layout: hero with the red "IMPORTANT CHANGE IN THE LAW…" banner, the headline, a START HERE button, two panels (eligibility
  app and petition app) and the "Already Familiar…" ZIP download panel. See `assets/screenshots/` and colors in §5.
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
the samples. The eligibility printouts are flattened PDFs; rebuild them from their sample text. Note the coverage
statement in `04-petition-app/README.md`: a few routing rows are context-dependent and must be checked against the recorded paths.

### 2.4 Charge lookup helper (`05-charge-lookup-app/`)
A single information page linked from FAQ Q10. It can be a plain content page.

### 2.5 Downloadable files
Serve the expungeky.com-hosted PDFs/ZIPs from `assets/linked-documents/expungeky.com/` unchanged (byte-identical). External
government and DPA documents stay as external links. Large static files can go in R2 or Workers static assets; that's your call.

### 2.6 Contact form and app feedback
Name (required), Email (optional, with the verbatim warning label), Comment or Message (required), Submit. Keep spam protection
(e.g. a honeypot and/or Turnstile). The destination and the success message are open owner questions; default to sending email
to the address on the About page (ExpungeKY@gmail.com) through a Workers-compatible email service once the owner confirms.
The apps' feedback screens deliver to the same place.

### 2.7 "Continue later" (save and resume)
Both main apps let users get a resume link (UI text in `06-app-platform-behavior.md`; FAQ Q22 promises the feature).
Provide an equivalent. The answers include highly sensitive data (SSN, date of birth, criminal history), so see §4.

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

You may modernize the visual design, but keep it recognizably ExpungeKY and keep all content and structure. Reference values:
- Logo `assets/images/Logo_2.jpg`; hero background `assets/images/pexels-bruno-scramgnon-585759.jpg` (sunrise over mountains).
- Accent color `#CC6F58` (buttons, panel borders); banner red `#ED0707`; text `#212529`; app link color `#C36A1E`/`#CC6F58`;
  hover `#B95238`; fonts Roboto (body) and Roboto Slab / Domine (headings).
- Must work well on mobile: many users will be on phones.
- Accessibility: proper labels for every input, keyboard navigation, sufficient contrast, readable font sizes.

## 6. Verification you must build (acceptance tests)

1. **Text fidelity test:** extract every string from all `raw/blocks.json` files (subquestion, field labels, choice labels, notes,
   collapse bodies) and from the WordPress raw HTML text nodes. Assert each appears exactly in your content source and in the
   rendered output (normalizing only `\r\n` → `\n`).
2. **Flow test:** for every entry in each app's `raw/edges.json`, replay its `path` through your engine and assert you land on the
   recorded next screen (`to`) and show the recorded visible notes (`visible_notes`, where present). Entries with a `variant`
   field were added by targeted runs or manual verification and are just as authoritative. Entries with `to: null` are submissions
   the app rejected (e.g. a required field was missing).
3. **Document test:** for each sample in `generated-samples/`, replay its recorded path (`manifest.json`), generate your PDF, extract
   its text (e.g. pdftotext -layout) and diff it against the sample's `.txt`. Ignore only the date line and the order of
   identical whitespace. Get a human to compare layout side by side.
4. **Link test:** crawl your built site and confirm every link target matches the inventories (§1.5) and every redirect works.
5. Report every remaining difference to the owner. Do not resolve differences in text by editing text.

## 7. Delivery

- Work in small commits on a branch, with a README explaining how to run locally (`wrangler dev`) and deploy.
- Keep the content-generation script (raw capture → your content format) in the repo so content can be regenerated.
- Keep the owner-question list current. Make reasonable defaults for technical questions yourself. Any change to text, legal
  logic, links or what data is collected needs the owner's explicit approval.
- Use the lowest-cost model that is good enough for mechanical subtasks. Verify their output with the tests above rather than
  trusting it.
