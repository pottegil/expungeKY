// The "Continue later" dialog. Every word comes from the platform strings (app.content.strings), except the one error (ui-strings).
// Nothing is saved on the server until the visitor asks for a link (Send link, or copy the link now); both buttons share one link.
// "Send link" opens a draft in the visitor's own mail program (owner decision E1): the server never sends or sees the link.
import { useEffect, useRef, useState } from "preact/hooks";
import { mail, mailtoHref } from "../lib/client/mail.ts";
import type { MakeLink } from "../lib/client/resume.ts";
import { LINK_ERROR, RESUME_SEND_HINT } from "../ui-strings.ts";
import { newSlot, slotReset, slotToken, TurnstileBox } from "./TurnstileBox.tsx";

export interface ContinueLaterProps {
  strings: Record<string, string>;
  /** The app's title, used as the mail subject and in the mail text. */
  title: string;
  /** Makes (or returns the already made) link for the current session. `getToken` supplies a Turnstile token. */
  ensureLink: (getToken: () => Promise<string>) => Promise<MakeLink>;
  onClose: () => void;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ContinueLater({ strings, title, ensureLink, onClose }: ContinueLaterProps) {
  const dlg = useRef<HTMLDialogElement>(null);
  const slot = useRef(newSlot()).current;
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<string | null>(null);
  const S = (k: string): string => strings[`save-and-continue.${k}`] ?? "";

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (typeof d.showModal === "function") {
      if (!d.open) d.showModal();
    } else d.setAttribute("open", "");
    // Move focus into the dialog (the email field is first), also where showModal() does not.
    if (!d.contains(document.activeElement)) d.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    return () => {
      if (d.open && typeof d.close === "function") d.close();
    };
  }, []);

  function onKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "Tab") {
      const items = [...(dlg.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((x) => !x.hasAttribute("disabled"));
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !dlg.current?.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !dlg.current?.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  async function getLink(): Promise<string | null> {
    setFailed(false);
    setBusy(true);
    const r = await ensureLink(() => slotToken(slot));
    setBusy(false);
    if (!r.ok) {
      setFailed(true);
      slotReset(slot); // the token was used up
      return null;
    }
    return r.link;
  }

  async function onSend(e: Event): Promise<void> {
    e.preventDefault();
    if (busy) return;
    const address = email.trim();
    const problem = address === "" ? strings["validations.required"] : !EMAIL.test(address) ? strings["validations.invalid-email"] : null;
    setEmailError(problem ?? null);
    if (problem) {
      dlg.current?.querySelector<HTMLElement>("#cl-email")?.focus();
      return;
    }
    const link = await getLink();
    if (!link) return;
    const text = S("email.click-link")
      .replace("%{interview_name}", () => title)
      .replace("%{interview_url}", () => link);
    mail.open(mailtoHref(address, title, text));
  }

  async function onCopy(): Promise<void> {
    if (busy) return;
    const link = await getLink();
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setManual(null);
      setCopied(true);
    } catch {
      setCopied(false);
      setManual(link); // the browser refused: show the link so it can be copied by hand
    }
  }

  return (
    <dialog
      ref={dlg}
      class="later"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cl-title"
      aria-describedby="cl-desc"
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="cl-title">{S("continue-later")}</h2>
      <p id="cl-desc">{S("description")}</p>
      <p class="later-warning">{S("warning")}</p>
      <form class="later-form" noValidate onSubmit={(e) => void onSend(e)}>
        <div class="q-field">
          <label for="cl-email" class="field-label">
            {S("email-address")}
          </label>
          <input
            id="cl-email"
            type="email"
            autoComplete="email"
            value={email}
            aria-required="true"
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? "cl-email-err" : undefined}
            onInput={(e) => {
              setEmail((e.currentTarget as HTMLInputElement).value);
              setEmailError(null);
            }}
          />
          {emailError && (
            <p class="field-error" id="cl-email-err">
              {emailError}
            </p>
          )}
        </div>
        <button type="submit" class="btn btn-primary" aria-disabled={busy || undefined}>
          {S("send-link")}
        </button>
        <p class="later-hint">{RESUME_SEND_HINT}</p>
      </form>
      <p class="later-copy">
        {S("copy-link-beginning")}{" "}
        <button type="button" class="link-btn" aria-disabled={busy || undefined} onClick={() => void onCopy()}>
          {S("copy-link-link-portion")}
        </button>
      </p>
      <p class="later-status" role="status" aria-live="polite">
        {copied ? S("link-copied") : ""}
      </p>
      {manual !== null && (
        <input class="later-manual" type="text" readOnly value={manual} aria-label={S("copy-link-link-portion")} onFocus={(e) => (e.currentTarget as HTMLInputElement).select()} />
      )}
      {failed && (
        <p class="error-summary" role="alert">
          {LINK_ERROR}
        </p>
      )}
      <TurnstileBox slot={slot} />
      <div class="screen-actions">
        <button type="button" class="btn btn-secondary" onClick={onClose}>
          {strings["cancel"]}
        </button>
      </div>
    </dialog>
  );
}
