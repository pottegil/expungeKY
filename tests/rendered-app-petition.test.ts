// Rendered output of the petition app (build instructions §6.1, apps): the same assertions as the eligibility test for all 78
// captured screens and the added S79 (tests/helpers/rendered-app.ts), plus petition-specific markup checks and the built page /petition/.
import { describe, expect, it } from "vitest";
import { petitionDef } from "../src/engine/index.ts";
import { APP_NEEDS_JS } from "../src/ui-strings.ts";
import { describeScreens, loadRenderedApp, textOf } from "./helpers/rendered-app.ts";
import { expectSameTokens, loadRoute, norm, tokens } from "./helpers/text.ts";

const r = loadRenderedApp("petition", "04-petition-app", petitionDef);
const { content, expected, app } = r;

await describeScreens(r, 79, "petition");

describe("petition field markup", () => {
  const fields = app.content.screens.flatMap((s) => s.fields.map((f) => ({ sid: s.id, f })));

  it("text and area fields carry no maxlength (as on the original app), and nothing is required unless the content says so", () => {
    for (const s of app.content.screens) {
      const { $ } = r.renderScreen(s.id);
      for (const f of s.fields.filter((x) => x.datatype === "text" || x.datatype === "area")) {
        const el = $(`#f-${f.var}`);
        expect(el.length, `${s.id} ${f.var}`).toBe(1);
        expect(el.attr("maxlength"), `${s.id} ${f.var} maxlength`).toBeUndefined();
        expect(el.attr("aria-required"), `${s.id} ${f.var} aria-required`).toBe(f.required ? "true" : undefined);
        expect(el.attr("required"), `${s.id} ${f.var} required`).toBeUndefined();
      }
    }
  });

  it("S02: autocomplete only where the author's variable name is unambiguous; off for date of birth and SSN", () => {
    const { $ } = r.renderScreen("S02");
    const ac = (name: string): string | undefined => {
      const f = fields.find((x) => x.sid === "S02" && (x.f as { name?: string }).name === name)!;
      return $(`#f-${f.f.var}`).attr("autocomplete");
    };
    expect(ac("Full_Name")).toBe("name");
    expect(ac("Street_Address")).toBe("street-address");
    expect(ac("Phone_Number")).toBe("tel");
    for (const n of ["City__State__Zip_Code", "DOB", "SSN", "Personal_Information"]) expect(ac(n), n).toBe("off");
    // the visitor's own email on the feedback screen is the one other field with a hint (WCAG 1.3.5); no other field gets one
    const email = fields.find((x) => x.sid === "S76" && (x.f as { name?: string }).name === "User_Email")!;
    expect(r.renderScreen("S76").$(`#f-${email.f.var}`).attr("autocomplete")).toBe("email");
    for (const s of app.content.screens)
      for (const f of s.fields.filter((x) => x.datatype === "text" || x.datatype === "area")) {
        if (s.id === "S02" || f.var === email.f.var) continue;
        expect(r.renderScreen(s.id).$(`#f-${f.var}`).attr("autocomplete"), `${s.id} ${f.var}`).toBe("off");
      }
  });

  it("the 16 mailto links are rendered exactly as captured and do not open a new tab", () => {
    let n = 0;
    for (const s of app.content.screens) {
      const { $ } = r.renderScreen(s.id);
      const want = expected.get(s.id)!.flatMap((p) => p.links).filter((l) => l.href.startsWith("mailto:"));
      const got = $("a[href^='mailto:']").toArray();
      expect(got.length, s.id).toBe(want.length);
      got.forEach((a, i) => {
        expect($(a).attr("href"), s.id).toBe(want[i]!.href);
        expect($(a).attr("target"), s.id).toBeUndefined();
        n++;
      });
    }
    expect(n).toBe(16);
  });

  it("every non-mailto link opens in a new tab with rel noopener", () => {
    for (const s of app.content.screens) {
      const { $ } = r.renderScreen(s.id);
      $("a[href]").each((_i, a) => {
        if (($(a).attr("href") ?? "").startsWith("mailto:")) return;
        expect($(a).attr("target"), s.id).toBe("_blank");
        expect($(a).attr("rel"), s.id).toContain("noopener");
      });
    }
  });

  it("each run of notes sits in an always-present polite live region", () => {
    for (const s of app.content.screens) {
      const { $ } = r.renderScreen(s.id);
      $(".note").each((_i, el) => expect($(el).closest("[aria-live=polite]").length, `${s.id} note`).toBe(1));
    }
  });
});

describe("built page /petition/", () => {
  const $ = loadRoute("/petition/");
  it("title is the app title, verbatim", () => {
    expect($("title").text()).toBe((content as any).app.title);
  });
  it("is the real app, not a placeholder", () => {
    expect($("meta[name='x-placeholder']").length).toBe(0);
    expect($("main#main").length).toBe(1);
  });
  it("server-renders the first screen: body text and the Continue button", () => {
    const want = expected.get("S01")![0]!;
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
