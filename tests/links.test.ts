import { describe, it, expect } from "vitest";
import { resolveLink, ROUTES } from "../src/shared/links.ts";
import { buildLinkMap } from "../scripts/generate-links.ts";
import { mirroredFiles } from "../scripts/copy-files.ts";
import committed from "../content/link-map.json" with { type: "json" };
import { existsSync } from "node:fs";

const U = "https://expungeky.com/wp-content/uploads/";

describe("resolveLink", () => {
  it("leaves external, mailto and anchor links exactly as captured", () => {
    for (const href of [
      "https://www.kycourts.gov/Legal-Forms/Legal%20Forms/496.2.pdf",
      "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=53904",
      "http://Kyjustice.org",
      "mailto:expungeky@gmail.com?subject=Feedback_X",
      "#",
      "ExpungeKY.com",
    ]) expect(resolveLink(href, {})).toBe(href);
  });

  it("maps old page addresses to the new routes", () => {
    expect(resolveLink("https://expungeky.com/")).toBe(ROUTES.home);
    expect(resolveLink("https://expungeky.com")).toBe(ROUTES.home);
    expect(resolveLink("https://expungeky.com/start_here_4-29-26/")).toBe(ROUTES.startHere);
    expect(resolveLink("https://expungeky.com/faq/")).toBe(ROUTES.faq);
    expect(resolveLink("https://expungeky.com/about/")).toBe(ROUTES.about);
    for (const c of ["http://expungeky.com/contact", "http://expungeky.com/stage/contact", "https://expungeky.com/stage/contact/", "https://expungeky.com/contact/"])
      expect(resolveLink(c)).toBe(ROUTES.contact);
  });

  it("maps the Afterpattern apps to in-site routes and drops the access key", () => {
    expect(resolveLink("https://john-potter.app.law/kentucky-expungement-eligibility-app?access_key=abc")).toBe(ROUTES.eligibility);
    expect(resolveLink("https://john-potter.app.law/kentucky-expungement-eligibility-app")).toBe(ROUTES.eligibility);
    expect(resolveLink("https://john-potter.app.law/kentucky-create-a-petition-1-1")).toBe(ROUTES.petition);
    expect(resolveLink("https://john-potter.app.law/find-out-what-your-charge-is")).toBe(ROUTES.chargeLookup);
  });

  it("serves uploaded files from the same path on this site", () => {
    expect(resolveLink(U + "2023/08/FELONY-CHECKLIST.pdf")).toBe("/wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf");
    expect(resolveLink("https://expungeky.com/stage/wp-content/uploads/2021/04/FORM-MOTION-VOID-AND-SEAL.doc")).toBe("/stage/wp-content/uploads/2021/04/FORM-MOTION-VOID-AND-SEAL.doc");
  });

  it("applies the owner's newest-version decisions, and nothing unapproved", () => {
    expect(resolveLink(U + "2021/01/FELONY-CHECKLIST.pdf")).toBe("/wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf");
    expect(resolveLink("https://expungeky.com/stage/wp-content/uploads/2020/08/MISDEMEANOR-CHECKLIST.pdf")).toBe("/wp-content/uploads/2020/08/MISDEMEANOR-CHECKLIST.pdf");
    // links without an approved replacement stay as they are (shown here with an empty approval list)
    expect(resolveLink("https://www.kybar.org/page/LegalaidProg", {})).toBe("https://www.kybar.org/page/LegalaidProg");
    expect(resolveLink(U + "2020/06/APP-MISDEMEANOR-CHECK-LIST.pdf", {})).toBe("/wp-content/uploads/2020/06/APP-MISDEMEANOR-CHECK-LIST.pdf");
    // approved 2026-11-13: broken links point at their replacements, including the bare relative link on eligibility S25
    expect(resolveLink("https://www.kybar.org/page/LegalaidProg")).toBe("https://kybar.org/For-Public/Legal-Aid");
    expect(resolveLink("ExpungeKY.com")).toBe("/");
  });
});

describe("link map and mirror", () => {
  it("content/link-map.json matches docs/owner-approvals.md", () => {
    expect(buildLinkMap(new URL("../docs/owner-approvals.md", import.meta.url).pathname)).toEqual(committed);
  });

  it("every approved replacement that points at this site has a mirrored file", () => {
    const served = new Set(mirroredFiles().map((f) => f.urlPath));
    for (const target of Object.values(committed.replacements)) {
      const resolved = resolveLink(target);
      if (resolved.startsWith("/wp-content/") || resolved.startsWith("/stage/")) expect(served.has(resolved), resolved).toBe(true);
    }
  });

  it("mirrors the 30 expungeky.com documents", () => {
    const files = mirroredFiles();
    expect(files.length).toBe(30);
    for (const f of files) expect(existsSync(f.source), f.source).toBe(true);
  });
});
