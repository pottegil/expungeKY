// Opens a draft in the visitor's own mail program (owner decision E1). The server never sends or sees the link.
// Kept as an object so tests can replace `open`.
//
// A mailto: link must not navigate the app's own tab. Doing so fires the tab's leave-page warning (decision E6) even
// when the mail program is a separate application, and where the mail program is a web page (for example Gmail
// registered in the browser) it would replace the app and lose the answers. So the link opens in a new tab. If that tab
// is still blank shortly afterwards, a separate mail program took the link and the tab is closed again.

const CLOSE_BLANK_AFTER_MS = 2500;

let leaveAllowedUntil = 0;

/** True for a moment after a mailto: link had to be opened in the app's own tab; the leave-page warning stays quiet. */
export function leaveAllowed(): boolean {
  return Date.now() < leaveAllowedUntil;
}

export const mail = {
  open(href: string): void {
    let tab: Window | null = null;
    try {
      tab = window.open(href, "_blank");
    } catch {
      tab = null;
    }
    if (!tab) {
      // New tabs are blocked: use this tab, without the warning.
      leaveAllowedUntil = Date.now() + 1500;
      window.location.href = href;
      return;
    }
    try {
      tab.opener = null;
    } catch {
      // not ours to change: ignore
    }
    setTimeout(() => {
      try {
        if (tab.location.href === "about:blank") tab.close();
      } catch {
        // The tab now shows a web mail page (another origin): leave it open.
      }
    }, CLOSE_BLANK_AFTER_MS);
  },
};

/** For a click handler on app content: opens a clicked mailto: link through `mail.open`. Returns true if it did. */
export function handleMailtoClick(e: MouseEvent): boolean {
  const a = (e.target as Element | null)?.closest?.("a[href]");
  const href = a?.getAttribute("href") ?? "";
  if (!/^mailto:/i.test(href)) return false;
  e.preventDefault();
  mail.open(href);
  return true;
}

/** mailto: URL for a draft to `to` (the address the visitor typed). */
export function mailtoHref(to: string, subject: string, body: string): string {
  const addr = encodeURIComponent(to).replace(/%40/g, "@");
  return `mailto:${addr}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
