# ExpungeKY

The rebuild of ExpungeKY.com, a free Kentucky criminal-record expungement self-help site, as one Cloudflare Workers
project. The specification is in [docs/](docs/README.md); the rules for working on it are in [CLAUDE.md](CLAUDE.md) and
[docs/BUILD-INSTRUCTIONS-FABLE.md](docs/BUILD-INSTRUCTIONS-FABLE.md).

## Layout

| Path | What it is |
|---|---|
| `docs/` | The captured live site: the specification. `docs/*/raw/`, `generated-samples/` and `assets/linked-documents/` are evidence and are never edited. |
| `scripts/generate-content.ts` | Builds `content/` from the captured data. Site text is never typed by hand. |
| `content/` | Generated content. Do not edit; change the script or `docs/owner-approvals.md` and regenerate. |
| `src/pages`, `src/layouts` | Astro pages, built to static files in `dist/`. |
| `src/engine/` | The flow engine shared by both apps (conditions, routing, loops, documents). Each app's routing table is in `src/engine/apps/`. |
| `src/apps/` | The interview UI (Preact), driven only by the engine and `content/`. |
| `src/pdf/`, `templates/` | Document generation in the browser. The petitions, orders and fee waiver are filled on the official kycourts.gov forms (`templates/petition/official/`, built by `node scripts/build-official-templates.ts` from `docs/assets/official-forms/`; what fills each blank is in `src/pdf/petition/mappings/`). The addenda, re-docket form and eligibility printouts use templates built from captured documents. |
| `src/worker/` | The Worker: API routes and response headers. |
| `src/shared/headers.ts` | Security and noindex headers, used by both the Worker and the generated `_headers` file. |
| `tests/` | Acceptance tests (build instructions §6) and unit tests. |

## Requirements

Node 22.12 or later (scripts use Node's built-in TypeScript support) and, for the document tests from milestone 2 on,
`pdftotext` from poppler 25.01.

```bash
npm install
```

## Everyday commands

| Command | What it does |
|---|---|
| `npm run generate` | Regenerate `content/` from `docs/` and the approved rows of `docs/owner-approvals.md`. |
| `npm test` | Run all tests. |
| `npm run typecheck` | Type-check. |
| `npm run dev` | Astro dev server for page work (no Worker). |
| `npm run preview` | Build as the test site and run it in the real Workers runtime with `wrangler dev`. |
| `npm run deploy:test` | Build and deploy to the test site. |
| `node scripts/build-official-templates.ts` | Rebuild the four official-form templates from the kycourts.gov blanks. |
| `node scripts/build-templates.ts` / `node scripts/build-petition-templates.ts` | Rebuild the other PDF templates in `templates/` from the captured documents (values cleared). |
| `node scripts/render-all-documents.ts <folder>` | Write every document for 58 sets of made-up answers as PDF and page pictures, with an `index.html` to look through. |
| `node scripts/make-review.ts` | Build `review/index.html`: the addenda, re-docket form and printouts beside the old site's originals, page by page. Not committed. |

## How the documents are tested

Three layers, because these are court filings:

1. **Placement tests** (`tests/placement/`, part of `npm test`). For 58 sets of made-up answers and all 11 kinds of
   document, each answer is found on the finished page and must sit beside the form's own printed label for the question
   it answers (date of birth beside "Defendant's Birthdate", the first charge on the first CHARGE line of the left column,
   the tick beside the printed statement it belongs to). The expectations in `tests/placement/oracle/` are written from the
   questions and the printed forms, not from the field names the code uses, so a wrong pairing of field and label fails.
   They also check that nothing is cut off, nothing overlaps printed words, type is never below 6 point, the fillable and
   flattened versions agree, and blanks stay blank.
2. **End-to-end check** (`npm run e2e`, below). A real browser types and clicks through both apps, downloads every
   document and compares each with the same document built directly from the same answers.
3. **By eye.** `node scripts/render-all-documents.ts <folder>` for a person to look through.

## Environments

| Environment | Worker name | Address | Search engines |
|---|---|---|---|
| local | `expungeky-dev` | `localhost` | hidden |
| `test` | `expungeky-test` | https://expungeky.gill-potter.com | hidden: `X-Robots-Tag: noindex` on every response and a `robots.txt` that disallows everything |
| `production` | `expungeky-production` | https://expungeky.com (not deployed) | visible |

`SITE_ENV` selects the behavior, both at build time (`_headers`, `robots.txt`) and in the Worker. Only the exact value
`production` allows indexing; anything else, including a missing value, is hidden.

Each environment declares its own bindings in `wrangler.jsonc`, so test data never mixes with production. Secrets
(Turnstile, email) are per-environment Wrangler secrets, or `.dev.vars` locally. Never commit them.

### Deploying to test

```bash
npx wrangler login
```

```bash
npm run deploy:test
```

```bash
node scripts/check-deploy.ts https://expungeky.gill-potter.com
```

The last command checks that pages, 404s, API responses and `robots.txt` all carry the noindex header. It also checks the
redirects, a mirrored PDF, the security headers and content security policy, and that no analytics script is injected.
With `--production` it expects the site to be indexable instead.

Two browser checks are run by hand, not by `npm test` (both need `npm run build:test` first and, once,
`npx playwright install chromium`):

```bash
npm run a11y
```

```bash
npm run csp
```

`a11y` runs axe-core over every page and 84 app states (WCAG 2.2 AA). `csp` drives the site under `wrangler dev` and fails
on any content security policy violation. The policy lives in `src/shared/headers.ts`; the build writes the hashes of
Astro's inline scripts to `src/shared/csp-hashes.ts`, which must be committed whenever it changes.

### End-to-end document check

```bash
npm run build:test && npm run e2e
```

`e2e` types and clicks complete sessions into both apps under `wrangler dev` (port 8799), downloads every PDF offered, and
checks each one twice: it must match the same document built in Node from the same answers (pages, form fields, word
positions, rendered image), and every typed answer that has a blank on that document must be readable in it. Needs
`pdftotext`, `pdftoppm` and Chromium for Playwright. Options: a base URL to test a deployed site (its templates must also be
byte-identical to `templates/`), `--out <dir>` to keep the PDFs and their `index.json`, `--only <scenario>` (for example
`--only c`), and `--skip-turnstile` (required on a site with a real Turnstile key; it leaves out the Continue later run).
Scenarios are in `tests/fixtures/e2e/`; the blanks and allowed transformations are in `scripts/lib/e2e/typed.ts`. Nothing
is sent through the contact or feedback forms, and answer values are never printed.

### Production

**Do not deploy to production or change DNS for `expungeky.com` without the owner's explicit go-ahead.** The production
environment has no route on purpose, and its KV id and Turnstile site key are `REPLACE_AT_CUTOVER` placeholders, so it
cannot be deployed by accident. Every step, in order and with who does it, is in
[docs/09-cutover-checklist.md](docs/09-cutover-checklist.md).

## Storage

One Workers KV namespace per environment, bound as `RESUME`, holds "Continue later" data. The browser encrypts the
answers and keeps the key in the link's fragment, so the server stores only `{ app, data, v: 1 }` (ciphertext it cannot
read) under a random 128-bit id, with a 30-day `expirationTtl` (owner decision E4) so entries delete themselves. D1 and
R2 are not needed.

| Environment | Namespace |
|---|---|
| local | simulated by Miniflare (no setup) |
| `test` | `eb0097362de54292981c60f0cb8004d1`, already created |
| `production` | not created yet: run `npx wrangler kv namespace create RESUME --env production` at cutover and paste the id into `wrangler.jsonc` (it holds a `REPLACE_AT_CUTOVER` placeholder) |

If the free plan's daily KV write limit (1,000 writes a day) is reached, `POST /api/resume` answers
`503 {"ok":false,"error":"storage"}` and the browser must tell the user to try again tomorrow; contact and feedback
still work. Reads (100,000 a day) are far less likely to run out.

## Secrets and email

API routes (all same-origin JSON, `Cache-Control: no-store`, nothing logged): `GET /api/config`, `POST /api/contact`,
`POST /api/feedback`, `POST /api/resume`, `GET /api/resume/<id>`.

| Name | Kind | Where |
|---|---|---|
| `TURNSTILE_SITE_KEY` | public var | `wrangler.jsonc`, per environment; served to pages by `/api/config` |
| `MAIL_FROM` | var | `wrangler.jsonc`, per environment (`Name <addr@domain>`) |
| `TURNSTILE_SECRET` | secret | `npx wrangler secret put TURNSTILE_SECRET --env test`; locally in `.dev.vars` |
| `CONTACT_TO` | secret | where contact/feedback email goes; same ways |

Local development: `cp .dev.vars.example .dev.vars` (git-ignored). It holds Cloudflare's always-pass Turnstile test
secret and a dummy destination. Never commit `.dev.vars` or real values.

Email is sent with the Email Service Workers binding (`send_email`, name `EMAIL`) and its structured
`env.EMAIL.send({ from, to, subject, text, replyTo })`, so no MIME library is needed. Plain text only. Subjects are
`ExpungeKY contact form` and `ExpungeKY feedback (<app>)`, prefixed `[TEST] ` outside production. Guard: when `SITE_ENV`
is not exactly `production`, the Worker refuses to send to the real ExpungeKY inbox (the request fails with 502). A
missing `CONTACT_TO` or binding also gives 502. The binding is not restricted with `allowed_destination_addresses`,
because that would put the address in the repository.

### Owner steps for the test site (email)

State found with read-only `wrangler email` queries on 2026-11-13: Email Routing is enabled for the zone
`gill-potter.com` (status "misconfigured/locked": the routing MX and SPF records should be re-checked with
`npx wrangler email routing dns get gill-potter.com`). Two destination addresses are already verified, so the test
address (Worker secret `CONTACT_TO`) must be one of them. Email Sending for the zone could not be queried (the login
token lacks the permission), so assume it is not onboarded.

1. Dashboard, **Compute > Email Service > Email Sending > Onboard Domain**, choose `gill-potter.com`, review the records,
   **Done**. Cloudflare adds, on the `cf-bounce` subdomain, MX records (bounces), a TXT SPF record and a TXT DKIM record,
   plus a TXT DMARC record on `_dmarc.gill-potter.com`. Cloudflare DNS is required; allow 5 to 15 minutes. The sender
   `noreply@gill-potter.com` then belongs to an onboarded domain (otherwise sends fail with `E_SENDER_NOT_VERIFIED`).
2. If the test address is a new one: **Compute > Email Service > Email Routing > Destination Addresses**, add it.
   Cloudflare emails that address a verification message; open it and choose **Verify email address**. On the free
   plan, sending is only possible to verified destination addresses; sending to arbitrary recipients needs Workers Paid.
3. Set the secrets (these change the account, so the owner runs them): `npx wrangler secret put CONTACT_TO --env test`
   and `npx wrangler secret put TURNSTILE_SECRET --env test`.
4. Test: submit the contact form on the test site; the message should arrive with the `[TEST] ` prefix. Daily send
   limits are on the Email Service limits page; over the limit the API returns `E_DAILY_LIMIT_EXCEEDED` and the form
   shows the 502 error.

Docs: https://developers.cloudflare.com/email-service/ and
https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ .

## Free-tier limits

Checked against Cloudflare's limits pages on 2026-11-13. The site is designed to stay on the free plan.

| Product | Free limit | What uses it | If the limit is reached |
|---|---|---|---|
| Static assets | 20,000 files, 25 MiB each; requests are not counted | Every page, script, style, mirrored document and PDF template (under 100 files, none over 5 MiB) | Not reachable with this site's size |
| Worker requests | 100,000 a day, reset at midnight UTC; 10 ms CPU each | Production: only `/api/*` (forms, Continue later). Test: every request, so that every response carries noindex | Cloudflare answers `/api/*` with error 1027 until midnight UTC. Pages, both apps and all PDFs keep working, because they never touch the Worker. The contact form shows its "could not be sent" message, feedback shows its retry message, and Continue later shows "The link could not be made" |
| KV writes | 1,000 a day | One write per Continue later link | `POST /api/resume` answers 503; the user sees "The link could not be made. Please try again." Existing links still open |
| KV reads | 100,000 a day | One read each time a resume link is opened | The link shows the "no longer valid" message until the next day |
| KV storage | 1 GB | Encrypted answers, a few KB each, deleted automatically after 30 days | Not reachable at this size |
| Email sending | Mail to a verified destination address is not counted; other sending has a daily quota that starts low | Contact form and feedback, always to the one verified inbox | The form shows its "could not be sent" message |
| Turnstile | Free, unlimited | Contact, feedback, Continue later | If Turnstile is down the three forms cannot be submitted; the rest of the site works |

PDFs are made in the visitor's browser, so documents cost nothing on the server and answers never leave the device.
Nothing here needs D1 or R2. If traffic ever outgrows a limit, Workers Paid raises them all; that is the owner's decision.

## Privacy

Users enter Social Security numbers, dates of birth and criminal history. Never log answers. Store nothing personal
unencrypted. No third-party tracking.
