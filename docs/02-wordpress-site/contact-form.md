# Contact form (WordPress / WPForms form id 2044)

The same WPForms form (id `2044`) is embedded on two pages:

| Page | URL | Linked from |
|---|---|---|
| Contact-Let us hear from you | https://expungeky.com/contact/ | Header **CONTACT** button (every page, via `http://expungeky.com/stage/contact` → redirects here), About page ("contact page"), Start Here page ("contact form"), FAQ Q23 |
| Contact From Memo | https://expungeky.com/contact-from-memo/ | Not linked from any WordPress page or menu (no link found in the captured PDFs either, though their links may be compressed). The name suggests it was meant to be linked from the downloadable forms memo. Identical to /contact/ except for the hidden honeypot label (see below). **Ask the owner whether it is still needed.** |

## Fields (verbatim labels, in display order)

| # | WPForms field | Type | Required | Label (verbatim) |
|---|---|---|---|---|
| 1 | `fields[0]` | text | **yes** (`*`) | `Name *` |
| 2 | `fields[1]` | email | no | `Email (Optional) BUT REMEMBER you cannot receive a response unless you submit an email.` |
| 3 | `fields[2]` | textarea | **yes** (`*`) | `Comment or Message *` |
| – | — | submit button | — | `Submit` (while sending shows `Sending...`) |

Notes:

- The HTML also contains a text field `fields[3]` whose label is a scrambled mix of other labels (`or Comment submit` on /contact/,
  `Message submit Email` on /contact-from-memo/). This is WPForms' **anti-spam honeypot** (hidden from humans by CSS). It is not a
  real field and must not be shown in the rebuild — but the rebuild should keep equivalent spam protection (honeypot and/or Cloudflare
  Turnstile).
- Hidden fields sent with each submission: `page_title`, `page_url`, `page_id` (872 for /contact/, 1620 for /contact-from-memo/).
- If JavaScript is disabled WPForms shows: `Please enable JavaScript in your browser to complete this form.`
- Where submissions are delivered (email address / WP database) is configured inside WordPress and is not visible from the public
  site. The About page publishes the address **ExpungeKY@gmail.com** (mailto link with subject `FROM ABOUT PAGE`), which is the
  likely destination — **confirm with the owner**.
- The success message shown after submit is configured in WPForms admin and was not captured (submitting would send a real message
  to the owner). **Confirm with the owner.**

Verbatim page text for both pages: [pages/contact.md](pages/contact.md), [pages/contact-from-memo.md](pages/contact-from-memo.md).
