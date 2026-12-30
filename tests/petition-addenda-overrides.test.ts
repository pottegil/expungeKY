// The override table and the template index agree: every override's rectangle and name are what the built template contains.
import { describe, expect, it } from "vitest";
import { ADDED, OVERRIDES } from "../scripts/petition-template-overrides.ts";
import type { PetitionTemplateEntry } from "../src/pdf/petition/templates.ts";
import { index } from "./helpers/addenda-layout.ts";

describe("the override table", () => {
  it("is what the templates contain: every override's rectangle and name are in the index", () => {
    for (const [key, list] of Object.entries(OVERRIDES)) {
      for (const o of list) {
        const f = (index[key] as PetitionTemplateEntry).fields[o.index]!;
        expect(f.name, `${key} widget ${o.index}`).toBe(o.rename ?? o.was);
        if (o.rect) expect(f.rect, `${key} widget ${o.index} ${f.name}`).toEqual(o.rect);
        expect(o.why.length).toBeGreaterThan(10);
      }
    }
  });

  it("appends the added widgets (the re-docket Zip line) with their name and rectangle", () => {
    for (const [key, list] of Object.entries(ADDED)) {
      const fields = (index[key] as PetitionTemplateEntry).fields;
      list.forEach((a, i) => {
        const f = fields[fields.length - list.length + i]!;
        expect([f.name, f.rect]).toEqual([a.name, a.rect]);
      });
    }
  });
});
