// Accessibility markup rules that do not need a browser (the browser audit is `npm run a11y`, scripts/a11y-audit.ts).
// Covers: the heading outline helper, the ARIA of choice groups, busy buttons, autofill hints.
import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import * as cheerio from "cheerio";
import { describe, it, expect } from "vitest";
import { autocompleteFor, inputModeFor } from "../src/apps/autocomplete.ts";
import { FieldView } from "../src/apps/FieldView.tsx";
import { createHeadingNormalizer, isEmptyHeading, markEmptyHeadings } from "../src/lib/headings.ts";
import type { Field } from "../src/engine/index.ts";

const radioField = (required: boolean): Field =>
  ({ var: "v1", datatype: "radio", label: "", required, showIf: null, showIfOperator: null, showIfRight: null, choices: [{ value: "a", label: "A" }, { value: "b", label: "B" }], min: null, max: null, default: null }) as Field;

const view = (field: Field, labelHtml: string, labelledBy?: string): cheerio.CheerioAPI =>
  cheerio.load(
    renderToString(
      h(FieldView, { field, prepared: { labelHtml, choices: { a: "A", b: "B" } } as never, value: undefined, error: undefined, strings: { yes: "Yes", no: "No", clear: "Clear" }, labelledBy, onChange: () => {} }),
    ),
  );

describe("choice groups", () => {
  it("expose 'required' on each radio, never aria-required on the fieldset (not allowed there)", () => {
    const $ = view(radioField(true), "<p>Pick one</p>");
    expect($("fieldset").attr("aria-required")).toBeUndefined();
    expect($("input[type=radio]").toArray().every((r) => $(r).attr("required") !== undefined)).toBe(true);
    const $o = view(radioField(false), "<p>Pick one</p>");
    expect($o("input[type=radio][required]").length).toBe(0);
  });

  it("a group whose content has no label is named by the screen text (aria-labelledby), a labelled one by its legend", () => {
    expect(view(radioField(false), "", "body-S01")("fieldset").attr("aria-labelledby")).toBe("body-S01");
    const labelled = view(radioField(false), "<p>Pick one</p>", "body-S01");
    expect(labelled("fieldset").attr("aria-labelledby")).toBeUndefined();
    expect(labelled("legend").text()).toBe("Pick one");
    const boxes = { ...radioField(false), datatype: "checkboxes" } as Field;
    const $c = view(boxes, "", "body-S01");
    expect($c("[role=group]").attr("aria-labelledby")).toBe("body-S01");
  });
});

describe("autofill hints (WCAG 1.3.5)", () => {
  it("name, street address, phone and the visitor's own email have a token; everything else is off", () => {
    expect(autocompleteFor("Full_Name")).toBe("name");
    expect(autocompleteFor("Street_Address")).toBe("street-address");
    expect(autocompleteFor("Phone_Number")).toBe("tel");
    expect(autocompleteFor("USER_EMAIL")).toBe("email");
    expect(autocompleteFor("User_Email")).toBe("email");
    for (const n of ["DOB", "SSN", "City__State__Zip_Code", "F_Case_Number", null]) expect(autocompleteFor(n), String(n)).toBe("off");
  });

  it("asks for a phone or email keyboard only where the name says so; never for date of birth or SSN", () => {
    expect(inputModeFor("Phone_Number")).toBe("tel");
    expect(inputModeFor("User_Email")).toBe("email");
    for (const n of ["Full_Name", "DOB", "SSN", "City__State__Zip_Code", null]) expect(inputModeFor(n), String(n)).toBeUndefined();
  });
});

describe("heading outline for content pages", () => {
  it("makes the first heading the h1, keeps siblings equal and never skips a level", () => {
    const n = createHeadingNormalizer();
    const levels = [2, 5, 5, 5, 2, 5].map((c) => n.next(c, "Text").level);
    expect(levels).toEqual([1, 2, 2, 2, 2, 3]);
  });

  it("keeps an h1, h2, h2 page as it is and leaves an existing outline alone", () => {
    const n = createHeadingNormalizer();
    const r = [1, 2, 2].map((c) => n.next(c, "x"));
    expect(r.map((x) => x.level)).toEqual([1, 2, 2]);
    expect(r.every((x) => x.sizeClass === "")).toBe(true);
  });

  it("a heading with no text leaves the outline (role=presentation) and does not become the h1", () => {
    const n = createHeadingNormalizer();
    expect(isEmptyHeading("&nbsp;")).toBe(true);
    expect(isEmptyHeading("   <br> ")).toBe(true);
    expect(isEmptyHeading("a")).toBe(false);
    const out = n.rewrite("<h5>&nbsp;</h5><h3>Real</h3><h5>Sub</h5>");
    expect(out).toBe('<h5 role="presentation">&nbsp;</h5><h1 class="hs-3">Real</h1><h2 class="hs-5">Sub</h2>');
  });

  it("changes tags, classes and attributes only: the text is untouched", () => {
    const src = '<h2 id="x" class="k">A &amp; B</h2><p>keep</p><h4>C <a href="/z">z</a></h4>';
    const out = createHeadingNormalizer().rewrite(src);
    const text = (s: string): string => cheerio.load(s).text();
    expect(text(out)).toBe(text(src));
    expect(out).toContain('<h1 id="x" class="hs-2 k">');
    expect(markEmptyHeadings('<h1>&nbsp;</h1><h3>t</h3>')).toBe('<h1 role="presentation">&nbsp;</h1><h3>t</h3>');
  });
});
