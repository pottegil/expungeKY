// @vitest-environment happy-dom
// mailto: links from the apps (src/lib/client/mail.ts): never navigate the app's own tab while a new tab is available.
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleMailtoClick, leaveAllowed, mail, mailtoHref } from "../src/lib/client/mail.ts";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const fakeTab = (href: string | (() => string)) => {
  const tab = { opener: {} as unknown, close: vi.fn(), location: {} as { href: string } };
  Object.defineProperty(tab.location, "href", { get: typeof href === "function" ? href : () => href });
  return tab;
};

describe("mail.open", () => {
  it("opens a new tab and closes it if it stays blank (a separate mail program took the link)", () => {
    vi.useFakeTimers();
    const tab = fakeTab("about:blank");
    const open = vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    mail.open("mailto:a@example.com");
    expect(open).toHaveBeenCalledWith("mailto:a@example.com", "_blank");
    expect(tab.opener).toBeNull();
    expect(leaveAllowed()).toBe(false);
    expect(tab.close).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(tab.close).toHaveBeenCalledTimes(1);
  });
  it("leaves the tab open when it now shows a web mail page", () => {
    vi.useFakeTimers();
    const tab = fakeTab(() => {
      throw new Error("cross-origin");
    });
    vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    mail.open("mailto:a@example.com");
    vi.runAllTimers();
    expect(tab.close).not.toHaveBeenCalled();
  });
  it("falls back to this tab, with the leave-page warning quiet, when new tabs are blocked", () => {
    vi.spyOn(window, "open").mockReturnValue(null);
    expect(leaveAllowed()).toBe(false);
    mail.open("mailto:a@example.com?subject=x");
    expect(leaveAllowed()).toBe(true);
  });
});

describe("handleMailtoClick", () => {
  const click = (html: string, selector: string) => {
    document.body.innerHTML = `<div id="root">${html}</div>`;
    const seen: boolean[] = [];
    let ev!: MouseEvent;
    document.getElementById("root")!.addEventListener("click", (e) => {
      ev = e as MouseEvent;
      seen.push(handleMailtoClick(ev));
    });
    document.querySelector<HTMLElement>(selector)!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    return { handled: seen[0], prevented: ev.defaultPrevented };
  };
  it("takes over a mailto: link, also when the click lands inside it", () => {
    const open = vi.spyOn(mail, "open").mockImplementation(() => {});
    const r = click('<a href="mailto:x@example.com?subject=Feedback_A"><strong>here</strong></a>', "strong");
    expect(r).toEqual({ handled: true, prevented: true });
    expect(open).toHaveBeenCalledWith("mailto:x@example.com?subject=Feedback_A");
  });
  it("leaves other links alone", () => {
    const open = vi.spyOn(mail, "open").mockImplementation(() => {});
    const r = click('<a href="https://example.com/">x</a><p>text</p>', "a");
    expect(r).toEqual({ handled: false, prevented: false });
    expect(open).not.toHaveBeenCalled();
  });
});

describe("mailtoHref", () => {
  it("encodes subject and body", () => {
    expect(mailtoHref("me@example.com", "A & B", "x y")).toBe("mailto:me@example.com?subject=A%20%26%20B&body=x%20y");
  });
});
