// Registry of the official-form mappings: template key (templates/petition/official/index.json) -> rules.
// Each flow's file (one per template) adds one line here.
import { nonConviction } from "./non-conviction.ts";
import { felony } from "./felony.ts";
import { misdemeanor } from "./misdemeanor.ts";
import { inFormaPauperis } from "./in-forma-pauperis.ts";
import type { OfficialRule } from "./types.ts";

export const OFFICIAL_MAPPINGS: Record<string, OfficialRule[]> = {
  "non-conviction": nonConviction,
  felony,
  misdemeanor,
  "in-forma-pauperis": inFormaPauperis,
};
