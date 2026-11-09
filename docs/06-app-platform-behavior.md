# Shared behavior of the Afterpattern apps (platform features the rebuild must reproduce)

The three interactive tools on ExpungeKY.com are hosted on Afterpattern (`john-potter.app.law`), not on WordPress. This file documents the
platform-level behavior that is common to all three apps, so the rebuild can replicate the user experience. App-specific screens and logic
are in the per-app folders.

| App | Entry URL | Docs |
|---|---|---|
| Kentucky Expungement Eligibility App ("Does Your Case Qualify…") | https://john-potter.app.law/kentucky-expungement-eligibility-app?access_key=YR47Pd2cd0U7lVjAc78yhhoh0 | [03-eligibility-app](03-eligibility-app/README.md) |
| Kentucky-Create-a-Petition-1 ("Create a completed Expungement Petition…") | https://john-potter.app.law/kentucky-create-a-petition-1-1 | [04-petition-app](04-petition-app/README.md) |
| Find out what your charge is (linked only from FAQ Q10) | https://john-potter.app.law/find-out-what-your-charge-is | [05-charge-lookup-app](05-charge-lookup-app/README.md) |

## Interaction model

- **One screen at a time.** Each screen ("block") shows Markdown body text plus zero or more fields, and a **Continue** button.
  Screens of type `info` show only text and Continue; `question` screens have inputs; `final` screens end the session.
- **Live conditional text.** Many screens contain read-only `note` fields with a *Show if* condition. They appear/disappear instantly
  on the same screen as the user changes an answer (before pressing Continue). The eligibility verdicts ("You are **not** eligible…",
  "YOU ARE ENTITLED TO AN EXPUNGMENT…") are delivered this way. Fields (not just notes) can also be conditional.
- **Routing.** After Continue, the server decides the next screen from the answers so far. All observed routes are in each app's `screens.md`
  ("Next screen" tables) and `flow.md`.
- **Back** button (top left) returns to the previous screen with answers preserved. Some screens disable Back (noted per screen).
- **Clear** link under radio / yes-no questions un-selects the answer.
- **Required fields** show the validation message *Required* / *Please complete all required fields.* if Continue is pressed without them.
- **Loops.** Both main apps wrap the core question sequence in a repeating loop:
  - Eligibility app: after each charge is evaluated, a review screen asks *"Do you want to check another charge or conviction?"*; **Add** runs
    the questions again for another charge; **Continue** finishes.
  - Petition app: after each petition, a review screen lets the user **+add** another petition (another case) or **Continue** to the
    shared closing steps (Jefferson County re-docket form, In Forma Pauperis motion, filing instructions, feedback).
  - The loop review screen lists the items so far, numbered, each with **Edit** and **Delete**. Going Back out of a loop shows the warning
    *"Going back will undo the entire loop. Are you sure you want to proceed?"*
- **Generated documents.** Some screens attach generated PDFs (filled from the user's answers). They appear on the screen as a file icon
  with the download filename; a spinner shows while the PDF is assembled (a few seconds), then the user clicks to download.
- **"Continue later"** link (top right, every screen): opens a dialog that creates a resume link to the session. The user can email the link
  to themselves or copy it. FAQ Q22 explains this feature to users. (UI text below.)
- **Session end**: after the app's own final screen, Afterpattern shows *"Thank you for using this app. Your session is complete."*
- **Feedback**: both main apps end by asking for optional feedback (free text + optional email). The answers are stored in the
  Afterpattern session; whether Afterpattern also emails them to the owner is not visible from outside (see owner questions).
- **Branding footer**: every app screen shows "Made with Afterpattern" (platform branding — not to be reproduced).

## Visual styling of the apps

### Eligibility app
- App name shown: `Kentucky Expungement Eligibility App*`
- Theme: `jcc`, top navbar hidden: True
- Logo: ExpungeKY logo (same image as assets/images/Logo_2.jpg)
- body_color: `#fff`
- text_color: `#212529`
- navbar_color: `#464646`
- text_link_color: `#c36a1e`
- progress_bar_color: `#cc6f58`
- primary_btn_text_color: `#212529`
- secondary_btn_text_color: `#212529`
- primary_btn_background_color: `#cc6f58`
- secondary_btn_background_color: `#c8c6c0`
- primary_btn_background_color_hover: `#b95238`
- secondary_btn_background_color_hover: `#b0ada5`

### Petition app
- App name shown: `Kentucky-Create-a-Petition-1`
- Theme: `jcc`, top navbar hidden: True
- Logo: ExpungeKY logo (same image as assets/images/Logo_2.jpg)
- body_color: `#fff`
- text_color: `#212529`
- navbar_color: `#161617`
- text_link_color: `#cc6f58`
- progress_bar_color: `#f4ac3b`
- primary_btn_text_color: `#212529`
- secondary_btn_text_color: `#212529`
- primary_btn_background_color: `#cc6f58`
- secondary_btn_background_color: `#cc6f58`
- primary_btn_background_color_hover: `#b95238`
- secondary_btn_background_color_hover: `#b95238`

### Charge lookup app
- App name shown: `Find out what your charge is`
- Theme: `brooklyn`, top navbar hidden: False
- Logo: (none)
- body_color: `#F9F9F9`
- text_color: `#212529`
- navbar_color: `#f8f9fa`
- text_link_color: `#007bff`
- progress_bar_color: `#007bff`
- primary_btn_text_color: `#fff`
- secondary_btn_text_color: `#212529`
- primary_btn_background_color: `#007bff`
- secondary_btn_background_color: `#FFFFFF`
- primary_btn_background_color_hover: `#0062cc`
- secondary_btn_background_color_hover: `#e6e6e6`

Fonts used by the Afterpattern theme: Roboto (UI) and Domine (headings) — observed from the font files the app loads.

## Platform UI strings (verbatim, English)

These are the exact button / message strings the apps display (from the app's `translations` payload; identical for all three apps).
`%{...}` are placeholders filled by the platform.

| key | text |
|---|---|
| `exit` | Exit |
| `continue` | Continue |
| `clear` | Clear |
| `back` | Back |
| `yes` | Yes |
| `no` | No |
| `session-end-block` | Thank you for using this app. Your session is complete. |
| `upload-image` | Upload image |
| `upload-file` | Upload file |
| `redirecting` | Redirecting you... |
| `confirm` | Confirm |
| `cancel` | Cancel |
| `select-one` | Select one... |
| `select-one-or-create` | Select or type a value... |
| `hidden-content` | Hidden content |
| `async-placeholder` | Begin typing to see options |
| `unauthorized` | Unauthorized |
| `not-found` | Not found |
| `session-not-found` | Session not found |
| `welcome` | Welcome |
| `remove` | Remove |
| `choices` | Choices |
| `test-mode` | Test mode |
| `app-not-activated` | This app is not active |
| `sandbox-mode` | Sandbox mode |
| `app-is-sandbox` | Emails and 'send data' functions suppressed |
| `generic-error` | This app has encountered an error. The owner has been notified. |
| `save-and-continue.continue-later` | Continue later |
| `save-and-continue.description` | Create a link that allows you to resume this session with your progress saved. |
| `save-and-continue.email-address` | Email address |
| `save-and-continue.send-link` | Send link |
| `save-and-continue.copy-link-beginning` | You can also |
| `save-and-continue.copy-link-link-portion` | copy the link now |
| `save-and-continue.link-copied` | Copied to clipboard |
| `save-and-continue.warning` | Anyone with this link can view the information you've entered so far. Be careful who you share this link with. |
| `save-and-continue.email-sent` | Email has successfully been sent to |
| `save-and-continue.email.click-link` | Click on the following link to continue the '%{interview_name}' app where you left off: %{interview_url}. |
| `save-and-continue.email.automatically-generated` | This email was generated automatically; replies to it are not monitored. |
| `validations.required` | Required |
| `validations.required-warning` | Please complete all required fields. |
| `validations.number-too-small` | Value must be at least %{min}. |
| `validations.number-too-large` | Value must be at most %{max}. |
| `validations.number-range` | Value must be between %{min} and %{max}. |
| `validations.number-exact` | Value must be exactly %{min}. |
| `validations.string-too-small` | Value must be at least %{min} characters long. |
| `validations.string-too-large` | Value must be at most %{max} characters long. |
| `validations.string-range` | Value must be between %{min} and %{max} characters long. |
| `validations.string-exact` | Value must be exactly %{min} characters long. |
| `validations.email` | Value must be a valid email address. |
| `validations.upload-failed` | Your upload of '%{filename}' failed. Please try again – if it keeps failing, you may need to go back a page and then click Continue again. |
| `validations.upload-failed-network-error` | There was a problem uploading your file – this often means there was an issue with your network connection. Please check your connection and try again. |
| `validations.upload-too-large` | The file '%{filename}' is too large – the file size limit for uploaded files is 100 MB. Please select a smaller file and try again. |
| `validations.there-was-an-error` | There was an error |
| `validations.there-was-an-error-refresh` | There was an error – please refresh the page and try again. If this persists, please contact the app author. |
| `validations.there-was-an-error-go-back` | An error was encountered – you may need to go back a page and try again. |
| `validations.table-not-found` | Table not found |
| `validations.lawpay-out-of-date` | This app's Lawpay configuration is out of date. Please notify the app author. |
| `validations.problem-assembling` | There was a problem assembling |
| `validations.invalid-email` | Invalid email address |
| `validations.invalid-date` | Invalid date |
| `validations.year-too-big` | Year can't be more than 4 digits long |
| `payments.cardholder-name` | Cardholder name |
| `payments.cardholder-name-placeholder` | Name |
| `payments.card-number` | Card number |
| `payments.address-1` | Address 1 |
| `payments.address-2` | Address 2 |
| `payments.city` | City |
| `payments.state` | State |
| `payments.zip` | Zip code |
| `payments.expiration-date` | Expiration date |
| `payments.security-code` | Security code (CVV) |
| `payments.security-code-placeholder` | Security code |
| `payments.pay` | Pay |
| `payments.billing-address` | Billing Address |
| `payments.billing-information` | Billing Information |
| `payments.processing-payment` | Processing your payment... please do not refresh or quit the page. |
| `payments.completed` | You have already completed this payment. |
| `loops.add` | Add |
| `loops.delete` | Delete |
| `loops.edit` | Edit |
| `loops.continue` | Continue |
| `loops.back-warning` | Going back will undo the entire loop. Are you sure you want to proceed? |
| `hellosign.retrieving` | Retrieving your signed document... |
| `hellosign.preparing` | Preparing your document for signature... |
| `hellosign.already-signed` | You have already signed this document. |
| `hellosign.error` | Got this error while preparing your document |
| `hellosign.continue` | Continue |
