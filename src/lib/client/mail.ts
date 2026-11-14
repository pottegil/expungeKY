// Opens a draft in the visitor's own mail program (owner decision E1). The server never sends or sees the link.
// Kept as an object so tests can replace `open`.
export const mail = {
  open(href: string): void {
    window.location.href = href;
  },
};

/** mailto: URL for a draft to `to` (the address the visitor typed). */
export function mailtoHref(to: string, subject: string, body: string): string {
  const addr = encodeURIComponent(to).replace(/%40/g, "@");
  return `mailto:${addr}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
