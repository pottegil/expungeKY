// Resume-link encryption (src/lib/client/resume-crypto.ts): round trip, wrong key, tampering, IVs, encoding, link format.
import { describe, expect, it } from "vitest";
import { b64urlDecode, b64urlEncode, open, parseResumeHash, resumeLink, seal } from "../src/lib/client/resume-crypto.ts";

const state = { screen: "S05", globals: { a: "secret SSN 123-45-6789" }, items: [], draftItem: null, history: ["S01"], ended: false };

describe("resume-crypto", () => {
  it("round-trips { v, app, state }", async () => {
    const s = await seal("eligibility", state);
    expect(await open(s.data, s.key)).toEqual({ v: 1, app: "eligibility", state });
  });
  it("fails with the wrong key", async () => {
    const a = await seal("petition", state);
    const b = await seal("petition", state);
    await expect(open(a.data, b.key)).rejects.toThrow();
  });
  it("fails when the ciphertext, the IV or the tag is altered", async () => {
    const s = await seal("petition", state);
    const bytes = b64urlDecode(s.data);
    for (const at of [0, 12, 20, bytes.length - 1]) {
      const bad = new Uint8Array(bytes);
      bad[at] = bad[at]! ^ 1;
      await expect(open(b64urlEncode(bad), s.key)).rejects.toThrow();
    }
    await expect(open(b64urlEncode(bytes.subarray(0, bytes.length - 3)), s.key)).rejects.toThrow();
    await expect(open("", s.key)).rejects.toThrow();
  });
  it("uses a fresh key and IV every time", async () => {
    const a = await seal("petition", state);
    const b = await seal("petition", state);
    expect(a.key).not.toBe(b.key);
    expect(b64urlDecode(a.data).subarray(0, 12)).not.toEqual(b64urlDecode(b.data).subarray(0, 12));
  });
  it("outputs base64url only, a 256-bit key and a 96-bit IV", async () => {
    const s = await seal("petition", state);
    expect(s.data).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(s.key).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(b64urlDecode(s.key).length).toBe(32);
    expect(b64urlDecode(s.data).length).toBe(12 + new TextEncoder().encode(JSON.stringify({ v: 1, app: "petition", state })).length + 16);
  });
  it("does not contain the plaintext", async () => {
    const s = await seal("petition", state);
    expect(s.data).not.toContain("SSN");
    expect(Buffer.from(b64urlDecode(s.data)).toString("latin1")).not.toContain("123-45");
  });
  it("encodes and decodes arbitrary bytes, rejects bad input", () => {
    const bytes = new Uint8Array(1000).map((_v, i) => (i * 7) % 256);
    expect(b64urlDecode(b64urlEncode(bytes))).toEqual(bytes);
    expect(() => b64urlDecode("a+b/")).toThrow();
    expect(() => b64urlDecode("abcde")).toThrow();
  });
  it("builds and reads the link fragment", async () => {
    const s = await seal("eligibility", state);
    const link = resumeLink("https://example.org", "/eligibility/", "abc_123-x", s.key);
    expect(link).toBe(`https://example.org/eligibility/#r=abc_123-x.${s.key}`);
    expect(parseResumeHash(new URL(link).hash)).toEqual({ id: "abc_123-x", key: s.key });
    expect(parseResumeHash(`#r=abc.${s.key}.`)).toEqual({ id: "abc", key: s.key }); // full stop after the link in the mail text
    expect(parseResumeHash("#r=abc.short")).toBeNull();
    expect(parseResumeHash(`#x=abc.${s.key}`)).toBeNull();
    expect(parseResumeHash("")).toBeNull();
  });
});
