// Rendered output of the eligibility app (build instructions §6.1, apps). Two parts:
//  1. every screen is rendered with every field forced visible and compared with the raw capture
//     (docs/03-eligibility-app/raw/blocks.json, approved owner-approvals rows applied); the shared assertions live in
//     tests/helpers/rendered-app.ts;
//  2. the built page /eligibility/ (server-rendered first screen, title, <noscript>).
import { describe, expect, it } from "vitest";
import { eligibilityDef } from "../src/engine/index.ts";
import { APP_NEEDS_JS } from "../src/ui-strings.ts";
import { describeScreens, loadRenderedApp, textOf } from "./helpers/rendered-app.ts";
import { expectSameTokens, loadRoute, norm, tokens } from "./helpers/text.ts";

const r = loadRenderedApp("eligibility", "03-eligibility-app", eligibilityDef);
const { content, expected } = r;

await describeScreens(r, 39, "eligibility");

describe("headings (eligibility S01)", () => {
  it("S01: the first heading line is the h1, other heading lines are emphasised paragraphs", () => {
    const { $ } = r.renderScreen("S01");
    expect($("h1").length).toBe(1);
    expect($("p.app-emph").length).toBeGreaterThan(3);
  });
});

describe("built page /eligibility/", () => {
  const $ = loadRoute("/eligibility/");
  it("title is the app title, verbatim", () => {
    expect($("title").text()).toBe(content.app && (content as any).app.title);
  });
  it("is the real app, not a placeholder", () => {
    expect($("meta[name='x-placeholder']").length).toBe(0);
    expect($("main#main").length).toBe(1);
  });
  it("server-renders the first screen: body text and the Continue button", () => {
    const sid = "S01";
    const want = expected.get(sid)![0]!;
    const main = $("main#main");
    const body = main.find("[data-screen=S01] [data-part=body]");
    expect(body.length).toBe(1);
    expectSameTokens("S01 body in built page", tokens(want.text), tokens(textOf($, body[0])));
    expect(main.find("button[type=submit]").text()).toBe(content.strings["continue"]);
  });
  it("has a <noscript> message from ui-strings", () => {
    expect(norm($("main#main noscript").text())).toBe(norm(APP_NEEDS_JS));
  });
});
