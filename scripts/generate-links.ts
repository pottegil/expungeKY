// Builds content/link-map.json: the approved link replacements from docs/owner-approvals.md
// (rows whose Location starts with "link:"). src/shared/links.ts applies them.
import { mkdirSync, writeFileSync } from "node:fs";
import { loadApprovals, isApproved } from "./lib/approvals.ts";

export function buildLinkMap(approvalsPath: string): { replacements: Record<string, string> } {
  const replacements: Record<string, string> = {};
  for (const row of loadApprovals(approvalsPath)) {
    if (!row.location.startsWith("link:") || !isApproved(row)) continue;
    if (row.location !== "link:all") throw new Error(`owner-approvals row ${row.id}: only "link:all" is supported, got "${row.location}"`);
    // "Current text" is the href exactly as captured; one captured href (eligibility S25) is a bare relative address.
    if (!/^https?:\/\//.test(row.proposed)) throw new Error(`owner-approvals row ${row.id}: proposed text is not a URL`);
    if (row.current in replacements) throw new Error(`owner-approvals row ${row.id}: duplicate replacement for ${row.current}`);
    replacements[row.current] = row.proposed;
  }
  for (const target of Object.values(replacements)) {
    if (target in replacements) throw new Error(`link replacement chain: ${target} is itself replaced`);
  }
  return { replacements: Object.fromEntries(Object.entries(replacements).sort(([a], [b]) => (a < b ? -1 : 1))) };
}

if (import.meta.main) {
  const root = new URL("../", import.meta.url);
  const map = buildLinkMap(new URL("docs/owner-approvals.md", root).pathname);
  mkdirSync(new URL("content/", root), { recursive: true });
  writeFileSync(new URL("content/link-map.json", root), JSON.stringify(map, null, 2) + "\n");
  console.log(`link-map.json: ${Object.keys(map.replacements).length} approved link replacements`);
}
