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

No storage is used yet. Planned: one Workers KV namespace per environment for encrypted "Continue later" data (milestone
5). D1 and R2 are not needed. Setup commands will be added here when the namespace is created.

## Free-tier limits

Static pages and files are served as Workers static assets, which are free and unmetered. In production only `/api/*`
reaches the Worker, so the free plan's 100,000 Worker requests a day apply only to form submissions and resume links. On
the test site every request goes through the Worker, so that every response carries the noindex header; test traffic is
far below the limit. What happens at each limit will be documented here as each feature lands.

## Privacy

Users enter Social Security numbers, dates of birth and criminal history. Never log answers. Store nothing personal
unencrypted. No third-party tracking.
