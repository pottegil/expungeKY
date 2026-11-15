// The override table and the template index agree: every override's rectangle and name are what the built template contains.
import { describe, expect, it } from "vitest";
import { OVERRIDES } from "../scripts/petition-template-overrides.ts";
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
});
