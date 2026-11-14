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
| `src/pdf/`, `templates/` | Document generation in the browser. `templates/` is built from the captured sample PDFs by `node scripts/build-templates.ts`. |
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
| `node scripts/build-templates.ts` / `node scripts/build-petition-templates.ts` | Rebuild the PDF templates in `templates/` from the captured documents (values cleared). |
| `node scripts/make-review.ts` | Build `review/index.html`: every generated PDF beside its original, page by page, with differences highlighted. Not committed. |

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

The last command checks that pages, 404s, API responses and `robots.txt` all carry the noindex header.

### Production

**Do not deploy to production or change DNS for `expungeky.com` without the owner's explicit go-ahead.** The production
environment has no route on purpose. The cutover checklist arrives in milestone 6.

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

Static pages and files are served as Workers static assets, which are free and unmetered. In production only `/api/*`
reaches the Worker, so the free plan's 100,000 Worker requests a day apply only to form submissions and resume links. On
the test site every request goes through the Worker, so that every response carries the noindex header; test traffic is
far below the limit. What happens at each limit will be documented here as each feature lands.

## Privacy

Users enter Social Security numbers, dates of birth and criminal history. Never log answers. Store nothing personal
unencrypted. No third-party tracking.
