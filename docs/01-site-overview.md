# ExpungeKY.com — site overview

Captured from the live site on **2026-11-09**.

## Purpose

ExpungeKY.com is a free, non-commercial self-help site for people who want to expunge (clear) a Kentucky criminal charge or
conviction themselves. Its tagline is *"Your Home for Free Expungement Help in Kentucky"*. It was built by a retired lawyer who volunteers at Legal Aid in Louisville
(About page). It:

1. explains expungement in Kentucky (Start Here page, FAQ),
2. tells a user whether a particular charge/conviction is eligible (**Eligibility app**),
3. walks the user through questions and produces **filled court-ready PDF petitions** and related forms (**Petition app**),
4. offers blank but "coordinated" fillable forms in one ZIP for experienced users and lawyers ("Just Forms"),
5. links to statutes, official AOC court forms, checklists, sample documents and outside help.

## Current technology (being replaced)

| Part | Technology | Where documented |
|---|---|---|
| Content pages, menu, contact form | WordPress (Astra theme + Elementor page builder, WPForms, Helpie FAQ plugin), hosted at Bluehost | [02-wordpress-site/](02-wordpress-site/) |
| Eligibility app | Afterpattern no-code app (`john-potter.app.law`) | [03-eligibility-app/](03-eligibility-app/README.md) |
| Petition app (produces the court PDFs) | Afterpattern no-code app | [04-petition-app/](04-petition-app/README.md) |
| "Find out what your charge is" helper | Afterpattern no-code app (single info page) | [05-charge-lookup-app/](05-charge-lookup-app/README.md) |
| Downloadable forms, checklists, samples | PDF/ZIP files in the WordPress uploads folder | [assets/linked-documents/](assets/linked-documents/manifest.tsv) |

## Site map

```
expungeky.com
├── /                                  Home                        → 02-wordpress-site/pages/home.md
│   ├── "START HERE" button            → /start_here_4-29-26/
│   ├── "Does Your Case Qualify…" panel → Eligibility app (Afterpattern)
│   ├── "Create a completed Expungement Petition…" panel → Petition app (Afterpattern)
│   └── "Already Familiar…" panel      → downloads Short-Form-Set-071223-4.zip
├── /start_here_4-29-26/               Start Here (orientation)    → pages/start_here_4-29-26.md
├── /faq/                              FAQ (Q0–Q24, accordion)     → pages/faq.md
├── /about/                            About                       → pages/about.md
├── /contact/                          Contact form                → pages/contact.md, contact-form.md
├── /contact-from-memo/                Contact form copy (unlinked) → pages/contact-from-memo.md
└── /ufaqs/how-much-does-an-expungement-cost/  stray single-FAQ post (spam comments) → pages/ufaqs_…md
External apps (Afterpattern, john-potter.app.law):
├── /kentucky-expungement-eligibility-app?access_key=YR47Pd2cd0U7lVjAc78yhhoh0
├── /kentucky-create-a-petition-1-1
└── /find-out-what-your-charge-is      (linked from FAQ Q10 only)
```

Every WordPress page shares the same header: logo, title, tagline, a **CONTACT** button, and the dropdown menu
(Expungement Forms · Expungement Statutes · FAQ · Checklists · Sample Documents · Miscellaneous · About) —
see [02-wordpress-site/site-navigation.md](02-wordpress-site/site-navigation.md). The pages have no footer (no `<footer>` element or copyright line in the HTML).

Screenshots of the current home page: [assets/screenshots/](assets/screenshots/).

## Main user journeys

1. **"Can my record be expunged?"** Home → *Does Your Case Qualify* panel (or Start Here → link) → Eligibility app → for each
   charge: type of record → a few yes/no questions → on-screen verdict (eligible / not eligible / must wait) with next steps →
   optional printout PDF of answers (conviction paths) → check another charge or finish → optional feedback.
2. **"Make my petition."** Home → *Create a completed Expungement Petition* panel → Petition app → personal details (once) →
   optional background explanations → for each case: choose Felony / Misdemeanor / Non Conviction → case details, charges,
   agencies, affirmations → generated petition PDF(s) → add another case or continue → Jefferson County re-docket form (if
   applicable) → In Forma Pauperis motion (optional) → filing instructions → optional feedback.
   Details: [04-petition-app/README.md](04-petition-app/README.md).
3. **"Just give me the forms."** Home → *Already Familiar…* panel → ZIP of six coordinated fillable PDFs (memo + 5 form sets).
   Also individually from the **Expungement Forms** menu.
4. **Learn / research.** Start Here page, FAQ (24 questions), Statutes menu (KRS 431.073, .076, .078, .079 on the
   legislature site), Checklists menu, Sample Documents menu, Miscellaneous menu (pardon application, DPA guidebook, schematics,
   UOR codes).
5. **Contact.** Header CONTACT button / About / FAQ Q23 → contact form (name, optional email, message).

## Key facts stated on the site (for orientation only — exact wording is in the page files)

- Costs (Start Here, FAQ Q4, ufaq post): KSP certification $40; misdemeanor filing fee $100; felony $50 at filing + $250 if granted
  (payable over 18 months); no fees for cases that ended without a conviction; fee waiver via In Forma Pauperis motion.
- A KSP (Kentucky State Police) certification is needed to expunge a conviction, not a non-conviction.
- Since June 29, 2023 multiple qualifying felonies can be expunged (home page banner, FAQ Q3).

## Where to find what

| Need | Go to |
|---|---|
| Exact text of a WordPress page | [02-wordpress-site/pages/](02-wordpress-site/pages/) (Markdown) and [02-wordpress-site/raw-html/](02-wordpress-site/raw-html/) (source of truth) |
| Every link on the site and whether it works | [02-wordpress-site/link-inventory.md](02-wordpress-site/link-inventory.md), [02-wordpress-site/site-navigation.md](02-wordpress-site/site-navigation.md) |
| Exact text and logic of each app screen | `03-…/screens.md`, `04-…/screens.md`, `05-…/screens.md` |
| What the generated PDFs look like | `03-…/generated-samples/`, `04-…/generated-samples/` |
| Copies of every linked PDF/ZIP | [assets/linked-documents/](assets/linked-documents/) (+ extracted text in [assets/linked-documents-text/](assets/linked-documents-text/)) |
| Behaviors common to the apps (Back, Continue later, loops, UI strings, colors) | [06-app-platform-behavior.md](06-app-platform-behavior.md) |
| Problems found and questions for the owner | [07-known-issues-and-owner-questions.md](../decisions/07-known-issues-and-owner-questions.md) |
