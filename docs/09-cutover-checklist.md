# Cutover checklist: moving expungeky.com to the new site

Written 2026-11-13, revised 2026-12-30. **Nothing in this list has been done.** No production deploy and no DNS change happens without the
owner's explicit go-ahead (CLAUDE.md rule 6). Steps marked **Owner** change an account, DNS or email, so the owner (or
the project owner acting for him) does them; steps marked **Builder** are repository work.

## Where things stand today (checked 2026-11-13, public DNS)

| Item | Today |
|---|---|
| `expungeky.com` name servers | `ns1.bluehost.com`, `ns2.bluehost.com` (not Cloudflare) |
| Website address record | `50.87.176.132` (Bluehost, WordPress), same for `www` |
| Mail record (MX) | `mail.expungeky.com` (Bluehost). Whether any `@expungeky.com` mailbox is in use is **not known** |
| Test site | https://expungeky.gill-potter.com, Worker `expungeky-test`, on the project owner's Cloudflare account |
| Production Worker | `expungeky-production` is configured in `wrangler.jsonc` with no route and placeholder values. Never deployed |

A Worker can only serve a domain whose DNS is managed by Cloudflare in the same account. So the cutover includes moving
the domain's DNS from Bluehost to Cloudflare. The domain registration itself can stay where it is.

## Decisions the owner must make first

1. **Which Cloudflare account owns the production site?** The project owner's existing account (simplest; the test site
   is already there), or a new account in the owner's name. Everything below happens in that account.
2. **Is any `@expungeky.com` email address in use?** If yes, its mail records must be copied to Cloudflare exactly, or mail
   to it will stop. If no, the Bluehost mail records can be dropped.
3. **Read section 1 of [12-decisions-2026-12-30.md](../decisions/12-decisions-2026-12-30.md).** Every open question was closed on
   2026-12-30 by accepting the builder's recommendations. Section 1 lists the six the owner should look at; say if any
   should change.
4. **The open rows in `src/pdf/petition/UNSAMPLED.md`** (addenda and re-docket form only). These can only be checked
   against the old apps while they still exist (see step 22).
5. **A cutover date and time.** Pick a quiet time; allow one hour, plus up to 48 hours for the name-server change to reach
   everyone.

## Before cutover day

| # | Who | Step |
|---|---|---|
| 1 | Owner | Read the final difference report ([10-difference-report.md](10-difference-report.md)) and approve it. |
| 2 | Owner | Look through the documents: run `node scripts/render-all-documents.ts review-pack`, open `review-pack/index.html`. It shows every document for 58 sets of made-up answers, page by page. (`node scripts/make-review.ts` still compares the addenda and re-docket form with the old site's originals.) |
| 3 | Owner | In the chosen Cloudflare account: **Add a domain** > `expungeky.com` > Free plan. Cloudflare scans the existing DNS records. Do **not** change name servers yet. |
| 4 | Owner | Check the scanned records against Bluehost's DNS zone editor. Every record must be there, in particular the mail records (MX, SPF, any DKIM) if decision 2 is "yes". |
| 5 | Owner | On the new `expungeky.com` zone: **Analytics & Logs > Web Analytics**, switch automatic setup **off** (doc 07 §G item 1). The site sends a header that blocks the injection anyway; this is the first line of defence. |
| 6 | Owner | **Turnstile > Add widget** for hostname `expungeky.com` (managed mode). Note the site key (public) and the secret key. |
| 7 | Owner | **Compute > Email Service > Email Sending > Onboard Domain** > `expungeky.com`. Then **Email Routing > Destination Addresses**: add `ExpungeKY@gmail.com` and click the verification link Cloudflare emails to it. Mail to a verified destination address does not count against sending limits. |
| 8 | Builder | `npx wrangler kv namespace create RESUME --env production`; paste the id over `REPLACE_AT_CUTOVER` in `wrangler.jsonc`. |
| 9 | Builder | In `wrangler.jsonc`, production: put the Turnstile site key over `REPLACE_AT_CUTOVER`; confirm `MAIL_FROM` (`ExpungeKY <noreply@expungeky.com>`); add `"routes": [{ "pattern": "expungeky.com", "custom_domain": true }]`. Commit. |
| 10 | Owner | Set the production secrets: `npx wrangler secret put TURNSTILE_SECRET --env production` and `npx wrangler secret put CONTACT_TO --env production` (value: `ExpungeKY@gmail.com`). |
| 11 | Builder | `npm test`, `npm run a11y`, `npm run csp` and `npm run e2e` pass on the commit to be deployed (each of the last three needs a fresh `npm run build:test`). |

## Cutover day

| # | Who | Step |
|---|---|---|
| 12 | Owner | Take a full Bluehost backup of the WordPress site and keep it. Do not cancel Bluehost yet. |
| 13 | Owner | At the domain registrar, replace the Bluehost name servers with the two Cloudflare gave in step 3. Wait until the Cloudflare dashboard shows the zone as **Active**. The old site keeps working, because the copied records still point at Bluehost. |
| 14 | Builder | With the owner's go-ahead: `npm run build:production`, then `npx wrangler deploy --env production`. The custom domain in step 9 replaces the website address record for `expungeky.com`; Cloudflare issues the certificate. |
| 15 | Owner | `www`: replace the `www` record with a proxied `AAAA` record `www` → `100::`, then **Rules > Redirect Rules**: hostname equals `www.expungeky.com` → dynamic redirect to `concat("https://expungeky.com", http.request.uri.path)`, 301, keep the query string. |
| 16 | Owner | **SSL/TLS**: mode **Full (strict)**; **Edge Certificates > Always Use HTTPS** on. |
| 17 | Builder | `node scripts/check-deploy.ts https://expungeky.com --production`. In production the check expects pages to be indexable (no `noindex`) and still checks redirects, the mirrored PDF, the security headers and that no analytics script is injected. |
| 17a | Builder | `node scripts/e2e-documents.ts https://expungeky.com --skip-turnstile`: fills in both apps in a real browser on the live address, downloads every document and checks each against the answers typed. It sends no contact message and no feedback. |
| 18 | Owner | Hands-on, as in the M5 review: send a contact message (it arrives at ExpungeKY@gmail.com with no `[TEST]` prefix); make a Continue later link, copy it, open it in a new tab; send app feedback; download one petition and one eligibility printout. |
| 19 | Owner | Open each old address and confirm it lands on the right page: `/start_here_4-29-26/`, `/contact-from-memo/`, `/stage/contact`, `/ufaqs/how-much-does-an-expungement-cost/`, and one old document link such as `/wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf`. |

## After cutover

| # | Who | Step |
|---|---|---|
| 20 | Owner | Search engines: if the site is registered in Google Search Console, resubmit the home page. No sitemap existed before and none is added. |
| 21 | Owner | Watch the inbox and the Cloudflare dashboard (Workers > `expungeky-production` > Metrics) for a week. The site stores no logs of answers; metrics show request counts and errors only. |
| 22 | Owner | **Keep the Afterpattern subscription and the old apps for at least 30 days.** They are the only way to settle the open rows in `UNSAMPLED.md`, and the fallback if something is wrong. The links `john-potter.app.law/...` printed or bookmarked by users keep working only while that account exists. |
| 23 | Owner | After that: cancel Afterpattern and Bluehost hosting (not the domain registration). Keep the backup from step 12. |
| 24 | Owner, Builder | **Before April 30, 2027:** KRS 286.13-150 joins the list of expungeable Class D felonies in KRS 431.073(1)(a) on that date. The eligibility app's list of listed felonies needs the addition (owner's wording, then an approved row). Check kycourts.gov for new revisions of the court forms at the same time. |

## Going back

Until step 23, going back takes minutes: in Cloudflare DNS, remove the Worker's custom domain and restore the `A` record
`expungeky.com` → `50.87.176.132` (DNS only, not proxied). WordPress and the Afterpattern apps are untouched by the
cutover. Resume links made on the new site stop working while the old site is back.

## What the test site keeps doing

`expungeky.gill-potter.com` stays as the place to try changes. It stays hidden from search engines, keeps its own storage
and keeps refusing to email the real inbox.
