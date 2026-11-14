// Behaviour of the contact form (src/components/ContactForm.astro): checks the two required fields, asks Turnstile for a token,
// posts to /api/contact, and shows the result. Without JavaScript the form's <noscript> message explains.
// Privacy: what was typed is sent once to the site's own Worker; it is never logged or stored in the browser.
import { CONTACT_ERROR, CONTACT_INVALID, CONTACT_REQUIRED, CONTACT_SENT } from "../../ui-strings.ts";
import { postContact } from "./api.ts";
import { mountTurnstile, type TurnstileHandle } from "./turnstile.ts";

type Role = "name" | "email" | "message";
const ROLES: Role[] = ["name", "email", "message"];

export function initContactForm(form: HTMLFormElement): void {
  const control = (r: Role): HTMLInputElement | HTMLTextAreaElement => form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-field="${r}"]`)!;
  const errorOf = (r: Role): HTMLElement => form.querySelector<HTMLElement>(`[data-error-for="${r}"]`)!;
  const formError = form.querySelector<HTMLElement>("[data-form-error]")!;
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
  const honeypot = form.querySelector<HTMLInputElement>('input[name="website"]')!;
  const sendingLabel = form.dataset["sendingLabel"] ?? button.textContent ?? "";
  const submitLabel = form.dataset["submitLabel"] ?? button.textContent ?? "";

  let turnstile: Promise<TurnstileHandle> | undefined;
  const box = form.querySelector<HTMLElement>("[data-turnstile]");
  if (box) {
    turnstile = mountTurnstile(box);
    turnstile.catch(() => {}); // a missing widget shows as a send error when the visitor submits
  }

  function setFieldError(r: Role, text: string | null): void {
    const c = control(r);
    const e = errorOf(r);
    if (text) {
      e.textContent = text;
      e.hidden = false;
      c.setAttribute("aria-invalid", "true");
      c.setAttribute("aria-describedby", e.id);
    } else {
      e.textContent = "";
      e.hidden = true;
      c.removeAttribute("aria-invalid");
      c.removeAttribute("aria-describedby");
    }
  }
  const clearErrors = (): void => {
    for (const r of ROLES) setFieldError(r, null);
    formError.textContent = "";
  };
  for (const r of ROLES) control(r).addEventListener("input", () => setFieldError(r, null));

  let busy = false;
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (busy) return;
    void send();
  });

  async function send(): Promise<void> {
    clearErrors();
    const missing = ROLES.filter((r) => control(r).dataset["required"] === "true" && control(r).value.trim() === "");
    if (missing.length > 0) {
      for (const r of missing) setFieldError(r, CONTACT_REQUIRED);
      control(missing[0]!).focus();
      return;
    }
    busy = true;
    button.setAttribute("aria-disabled", "true"); // not `disabled`: that would drop keyboard focus
    button.textContent = sendingLabel;
    form.setAttribute("aria-busy", "true");
    let handle: TurnstileHandle | undefined;
    let sent = false;
    let invalid: Role[] = [];
    try {
      handle = await turnstile;
      const turnstileToken = await handle!.getToken();
      const r = await postContact({
        name: control("name").value.trim(),
        email: control("email").value.trim(),
        message: control("message").value,
        website: honeypot.value,
        turnstileToken,
      });
      sent = r.ok;
      if (!r.ok && r.error === "invalid") invalid = r.fields.filter((f): f is Role => (ROLES as string[]).includes(f));
    } catch {
      sent = false;
    }
    busy = false;
    form.removeAttribute("aria-busy");
    if (sent) {
      handle?.destroy();
      const done = document.createElement("div");
      done.className = "contact-done";
      done.setAttribute("role", "status");
      done.tabIndex = -1;
      done.textContent = CONTACT_SENT;
      form.replaceWith(done);
      done.focus();
      return;
    }
    handle?.reset(); // the token was used up
    button.removeAttribute("aria-disabled");
    button.textContent = submitLabel;
    if (invalid.length > 0) {
      for (const r of invalid) setFieldError(r, CONTACT_INVALID);
      control(invalid[0]!).focus();
    } else {
      formError.textContent = CONTACT_ERROR;
    }
  }
}
