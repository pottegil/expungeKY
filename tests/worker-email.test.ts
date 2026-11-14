import { describe, it, expect } from "vitest";
import { looksLikeEmail, parseMailFrom, sendMail } from "../src/worker/email.ts";
import { guardConsole, makeEmail, SECRET_TO } from "./helpers/worker-fakes.ts";

guardConsole();

const mk = (over: Record<string, unknown> = {}) => {
  const email = makeEmail();
  return { email, env: { EMAIL: email, CONTACT_TO: SECRET_TO, MAIL_FROM: "Site <noreply@gill-potter.com>", SITE_ENV: "test", ...over } as never };
};
const mail = { subject: "S", text: "T" };

describe("hard guard: non-production never emails the real inbox", () => {
  for (const siteEnv of ["test", "dev", undefined, "Production", ""]) {
    for (const to of ["expungeky@gmail.com", "ExpungeKY@Gmail.com", " EXPUNGEKY@GMAIL.COM "]) {
      it(`SITE_ENV=${String(siteEnv)} refuses ${to.trim()}`, async () => {
        const { env, email } = mk({ SITE_ENV: siteEnv, CONTACT_TO: to });
        expect(await sendMail(env, mail)).toBe(false);
        expect(email.sent).toHaveLength(0);
      });
    }
  }
  it("production may send to it", async () => {
    const { env, email } = mk({ SITE_ENV: "production", CONTACT_TO: "ExpungeKY@gmail.com" });
    expect(await sendMail(env, mail)).toBe(true);
    expect(email.sent).toHaveLength(1);
  });
});

describe("sendMail", () => {
  it("passes structured from/to/subject/text and a Reply-To", async () => {
    const { env, email } = mk();
    expect(await sendMail(env, { ...mail, replyTo: "a@example.org" })).toBe(true);
    expect(email.sent[0]).toEqual({
      from: { email: "noreply@gill-potter.com", name: "Site" }, to: SECRET_TO, subject: "[TEST] S", text: "T", replyTo: "a@example.org",
    });
  });
  it("refuses header injection and bad config", async () => {
    for (const m of [{ ...mail, subject: "a\r\nBcc: x@y.test" }, { ...mail, replyTo: "a@b.test\nBcc: x@y.test" }, { ...mail, replyTo: "a b@c.test" }]) {
      const { env, email } = mk();
      expect(await sendMail(env, m)).toBe(false);
      expect(email.sent).toHaveLength(0);
    }
    for (const over of [{ CONTACT_TO: "" }, { CONTACT_TO: "x\r\nBcc: y@z.test" }, { EMAIL: undefined }, { MAIL_FROM: "garbage" }]) {
      expect(await sendMail(mk(over).env, mail)).toBe(false);
    }
  });
  it("a throwing binding yields false", async () => {
    const { env, email } = mk();
    email.fail = true;
    expect(await sendMail(env, mail)).toBe(false);
  });
});

describe("address helpers", () => {
  it("looksLikeEmail", () => {
    expect(looksLikeEmail("a.b+c@example.org")).toBe(true);
    for (const v of ["", "a@b", "a@@b.co", "a b@c.co", "a@b.co\n", "<a@b.co>", "a@b.co,c@d.co", "a\r\n@b.co"]) expect(looksLikeEmail(v)).toBe(false);
  });
  it("parseMailFrom", () => {
    expect(parseMailFrom("ExpungeKY test site <noreply@gill-potter.com>")).toEqual({ name: "ExpungeKY test site", email: "noreply@gill-potter.com" });
    expect(parseMailFrom("noreply@gill-potter.com")).toEqual({ email: "noreply@gill-potter.com" });
    expect(parseMailFrom("x <bad>")).toBeUndefined();
    expect(parseMailFrom(undefined)).toBeUndefined();
  });
});
