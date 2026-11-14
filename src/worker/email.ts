// Sends the contact-form and feedback emails.
//
// Cloudflare docs relied on (read 2026-11-13):
// - Send API (structured object, no raw MIME, no extra dependency):
//   https://developers.cloudflare.com/email-service/api/send-emails/workers-api/
//   `env.EMAIL.send({ from, to, subject, text, replyTo })` resolves to { messageId } and throws an
//   Error with a `code` (E_SENDER_NOT_VERIFIED, E_RECIPIENT_NOT_ALLOWED, E_DAILY_LIMIT_EXCEEDED, ...).
// - Binding config (`send_email`, optional allowed_destination_addresses):
//   https://developers.cloudflare.com/email-service/configuration/send-bindings/
// - Legacy raw-MIME `EmailMessage` API (not used here):
//   https://developers.cloudflare.com/email-routing/email-workers/send-email-workers/
//
// Privacy: nothing here logs. Errors are reduced to a boolean so no message text can leak.

export interface MailEnv {
  EMAIL?: SendEmail;
  CONTACT_TO?: string;
  MAIL_FROM?: string;
  SITE_ENV?: string;
}

export interface OutgoingMail {
  subject: string;
  /** Plain-text body lines, already assembled by the caller. */
  text: string;
  replyTo?: string;
}

/** The real ExpungeKY inbox. Only the production environment may send to it. */
const REAL_INBOX = "expungeky@gmail.com";

// Strict: no whitespace, control characters, angle brackets, quotes or commas anywhere.
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

export function looksLikeEmail(value: string): boolean {
  return value.length <= 320 && EMAIL_RE.test(value);
}

/** Parses `Name <addr@host>` or a bare address. Returns undefined if it is neither. */
export function parseMailFrom(value: string | undefined): { email: string; name?: string } | undefined {
  if (!value) return undefined;
  const m = /^\s*(?:([^<>\r\n]*?)\s*<([^<>\s]+)>|([^<>\s]+))\s*$/.exec(value);
  if (!m) return undefined;
  const email = (m[2] ?? m[3]) as string;
  if (!looksLikeEmail(email)) return undefined;
  const name = m[1]?.trim();
  return name ? { email, name } : { email };
}

export function subjectPrefix(siteEnv: string | undefined): string {
  return siteEnv === "production" ? "" : "[TEST] ";
}

/** Returns true when the message was handed to the email service, false for any problem. */
export async function sendMail(env: MailEnv, mail: OutgoingMail): Promise<boolean> {
  const to = (env.CONTACT_TO ?? "").trim();
  const from = parseMailFrom(env.MAIL_FROM);
  if (!env.EMAIL || !to || !from || !looksLikeEmail(to)) return false;
  // Hard guard (build rule): a non-production site must never email the real inbox.
  if (env.SITE_ENV !== "production" && to.toLowerCase() === REAL_INBOX) return false;
  // Header-injection guard: no CR/LF in anything that becomes a header.
  if (/[\r\n]/.test(mail.subject) || (mail.replyTo !== undefined && !looksLikeEmail(mail.replyTo))) return false;
  try {
    await env.EMAIL.send({
      from: from.name ? { email: from.email, name: from.name } : from.email,
      to,
      subject: subjectPrefix(env.SITE_ENV) + mail.subject,
      text: mail.text,
      ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
    });
    return true;
  } catch {
    return false;
  }
}
