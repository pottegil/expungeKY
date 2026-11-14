// Builds one app's content file from the captured raw JSON in docs/<app>/raw/.
// User-facing text is copied programmatically; the only transformation is \r\n -> \n.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export interface AppConfig {
  key: string;
  dir: string; // folder under docs/
  file: string; // output file name
  afterpatternId: number;
  /**
   * Optional folder under docs/ with blocks captured live later (`block_*.json`, each `{ block: <served block> }`): a third
   * attachment source, for attachments that only appear with answers the original capture never gave.
   */
  liveBlocks?: string;
}

export const APP_CONFIGS: AppConfig[] = [
  { key: "eligibility", dir: "03-eligibility-app", file: "eligibility.json", afterpatternId: 586980 },
  { key: "petition", dir: "04-petition-app", file: "petition.json", afterpatternId: 587023, liveBlocks: "08-live-checks/pdf" },
  { key: "charge-lookup", dir: "05-charge-lookup-app", file: "charge-lookup.json", afterpatternId: 588038 },
];

// Raw JSON is loosely typed on purpose; anything unexpected is checked explicitly below.
type Json = any;

export interface BuildResult {
  content: Json;
  /** Attachments present only in edges.json (screen, template name). */
  edgeOnlyAttachments: Array<{ screen: string; templateName: string; globalTemplateId: string; writable: boolean }>;
  /** Filename tokens that could not be resolved (screen, token). */
  unresolvedTokens: Array<{ screen: string; token: string; filenameRaw: string }>;
}

export function nl(v: Json): Json {
  return typeof v === "string" ? v.replace(/\r\n/g, "\n") : v;
}

function readJson(path: string): Json {
  return JSON.parse(readFileSync(path, "utf8"));
}

const nn = (v: Json): Json => (v === undefined ? null : v);

/** Stable sort by numeric `order` (null/undefined last), ties keep raw order. */
function byOrder<T extends { order?: Json }>(items: T[]): T[] {
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => {
      const ao = a.item.order == null ? Infinity : a.item.order;
      const bo = b.item.order == null ? Infinity : b.item.order;
      return ao === bo ? a.i - b.i : ao < bo ? -1 : 1;
    })
    .map((x) => x.item);
}

/** Keys of the platform UI strings table in docs/06-app-platform-behavior.md (keys only, never text). */
export function readUiStringKeys(platformDocPath: string): string[] {
  const md = readFileSync(platformDocPath, "utf8").replace(/\r\n/g, "\n");
  const start = md.indexOf("## Platform UI strings");
  if (start < 0) throw new Error("Platform UI strings section not found");
  const next = md.indexOf("\n## ", start + 5);
  const section = md.slice(start, next < 0 ? undefined : next);
  const keys: string[] = [];
  for (const line of section.split("\n")) {
    const m = /^\| `([^`]+)` \|/.exec(line);
    if (m) keys.push(m[1]);
  }
  if (keys.length === 0) throw new Error("No UI string keys parsed");
  return keys;
}

export function lookupDotted(obj: Json, dotted: string): Json {
  let cur = obj;
  for (const part of dotted.split(".")) {
    if (cur === null || typeof cur !== "object" || !(part in cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

export function parseTranslations(meta: Json): Json {
  const t = typeof meta.translations === "string" ? JSON.parse(meta.translations) : meta.translations;
  return t;
}

function attachmentKey(screen: string, a: Json): string {
  return `${screen}|${a.globalTemplateId}|${a.writable}`;
}

function buildAttachment(a: Json, source: string): Json {
  return {
    templateName: a.templateName,
    templateId: a.templateId,
    globalTemplateId: a.globalTemplateId,
    writable: a.writable,
    scope: a.scope,
    condition: a.attachmentCondition ? a.attachmentCondition : null,
    filenameRaw: a.attachmentFilename,
    filenameParts: [],
    order: nn(a.order),
    attachConditionally: a.attachConditionally,
    runtimeOrder: nn(a.runtimeOrder),
    source,
  };
}

export function buildApp(cfg: AppConfig, repoRoot: string, uiKeys: string[]): BuildResult {
  const raw = join(repoRoot, "docs", cfg.dir, "raw");
  const blocks: Json = readJson(join(raw, "blocks.json"));
  const edges: Json[] = readJson(join(raw, "edges.json"));
  const screenIndex: Record<string, string> = readJson(join(raw, "screen_index.json"));
  const meta: Json = readJson(join(raw, "app_meta.json"));
  const shortcuts: Json = readJson(join(raw, "shortcut_definitions.json"));
  const displayMap: Record<string, string> = meta.display_map ?? {};

  const screenIds = Object.keys(screenIndex).sort();
  const blockToScreen = new Map<string, string>();
  for (const sid of screenIds) blockToScreen.set(screenIndex[sid], sid);

  // ---- screens and fields
  const knownVars = new Set<string>();
  for (const k of Object.keys(displayMap)) if (k.startsWith("___ivn_")) knownVars.add(k);
  const screens: Json[] = [];
  for (const sid of screenIds) {
    const blockId = screenIndex[sid];
    const b = blocks[blockId];
    if (!b) throw new Error(`${cfg.key} ${sid}: block ${blockId} missing from blocks.json`);
    for (const k of ["markdownAttachments", "wordAttachments", "fileAttachments"]) {
      if (Array.isArray(b[k]) && b[k].length) throw new Error(`${cfg.key} ${sid}: unexpected non-empty ${k}`);
    }
    const fields = byOrder<Json>(b.fields ?? []).map((f: Json) => {
      const expr = f.showIfExpressions;
      if (f.showIf && (!Array.isArray(expr) || expr.length !== 1)) {
        throw new Error(`${cfg.key} ${sid} field ${f.immutableVariableName}: showIf without exactly one expression`);
      }
      const e0 = f.showIf ? expr[0] : null;
      knownVars.add(f.immutableVariableName);
      const choices = byOrder<Json>(f.choices ?? []).map((c: Json) => ({
        value: c.value,
        label: nl(c.label),
        order: c.order,
      }));
      return {
        id: f.id,
        var: f.immutableVariableName,
        name: displayMap[f.immutableVariableName] ?? null,
        datatype: f.datatype,
        label: nl(f.label),
        collapseBody: nl(nn(f.collapseBody)),
        required: f.required,
        order: f.order,
        showIf: e0 ? e0.leftHandValue : null,
        showIfOperator: e0 && e0.operatorIdentifier ? e0.operatorIdentifier : null,
        showIfRight: e0 && e0.rightHandValue ? e0.rightHandValue : null,
        min: nn(f.min),
        max: nn(f.max),
        default: nn(f.default),
        choices,
      };
    });
    screens.push({
      id: sid,
      blockId,
      type: b.type,
      body: nl(nn(b.subquestion)),
      backButton: b.back_button,
      fields,
      attachments: [] as Json[],
    });
  }
  const screenById = new Map<string, Json>(screens.map((s) => [s.id, s]));

  // ---- attachments: merge blocks.json and edges.json
  const seen = new Map<string, Json>();
  const order: string[] = [];
  const edgeOnly: BuildResult["edgeOnlyAttachments"] = [];
  const rawByKey = new Map<string, Json>();
  for (const sid of screenIds) {
    for (const a of blocks[screenIndex[sid]].pdfAttachments ?? []) {
      const key = attachmentKey(sid, a);
      if (seen.has(key)) continue;
      seen.set(key, buildAttachment(a, "blocks"));
      rawByKey.set(key, a);
      order.push(key);
    }
  }
  for (const e of edges) {
    for (const a of e.to_attachments ?? []) {
      const sid = blockToScreen.get(a.blockId);
      if (!sid) throw new Error(`${cfg.key}: edge attachment for unknown block ${a.blockId}`);
      const key = attachmentKey(sid, a);
      const existing = seen.get(key);
      if (existing) {
        const r = rawByKey.get(key);
        if (
          r.templateId !== a.templateId ||
          r.attachmentFilename !== a.attachmentFilename ||
          r.attachmentCondition !== a.attachmentCondition
        ) {
          throw new Error(`${cfg.key} ${sid}: blocks and edges disagree about attachment ${a.globalTemplateId}`);
        }
        if (existing.source === "blocks") existing.source = "both";
        continue;
      }
      seen.set(key, buildAttachment(a, "edges"));
      rawByKey.set(key, a);
      order.push(key);
      edgeOnly.push({ screen: sid, templateName: a.templateName, globalTemplateId: a.globalTemplateId, writable: a.writable });
    }
  }

  // Third source: blocks served live for answers the capture never gave (e.g. the agencies addenda for 250+ characters).
  if (cfg.liveBlocks) {
    const dir = join(repoRoot, "docs", cfg.liveBlocks);
    for (const f of readdirSync(dir).filter((f) => /^block_.*\.json$/.test(f)).sort()) {
      const live: Json = readJson(join(dir, f)).block;
      const sid = blockToScreen.get(live?.id);
      if (!sid) throw new Error(`${cfg.key}: live block ${f} is not a known screen`);
      for (const a of live.pdfAttachments ?? []) {
        if (a.blockId !== live.id) throw new Error(`${cfg.key}: live block ${f} has an attachment of another block`);
        const key = attachmentKey(sid, a);
        const existing = seen.get(key);
        if (existing) {
          const r = rawByKey.get(key);
          if (
            r.templateId !== a.templateId ||
            r.attachmentFilename !== a.attachmentFilename ||
            (r.attachmentCondition || "") !== (a.attachmentCondition || "")
          ) {
            throw new Error(`${cfg.key} ${sid}: live block ${f} disagrees about attachment ${a.globalTemplateId}`);
          }
          continue;
        }
        seen.set(key, buildAttachment(a, "live"));
        rawByKey.set(key, a);
        order.push(key);
      }
    }
  }

  // Resolve "TEST LABEL" (a value the capture typed into a text field) to that field's variable.
  const labelVarsByScreen = new Map<string, Set<string>>();
  for (const e of edges) {
    const sid = blockToScreen.get(e.to);
    if (!sid) continue;
    const set = labelVarsByScreen.get(sid) ?? new Set<string>();
    const scan = (answers: Json): void => {
      if (answers && typeof answers === "object") {
        for (const [k, v] of Object.entries(answers)) if (v === "TEST LABEL") set.add(k);
      }
    };
    scan(e.answer);
    for (const step of e.path ?? []) scan(step[1]);
    labelVarsByScreen.set(sid, set);
  }

  const unresolved: BuildResult["unresolvedTokens"] = [];
  const resolveVarToken = (id: string): string | null => {
    const exact = `___ivn_${id}`;
    if (knownVars.has(exact)) return exact;
    const hits = [...knownVars].filter((v) => v.startsWith(exact));
    return hits.length === 1 ? hits[0] : null;
  };

  for (const key of order) {
    const att = seen.get(key);
    const sid = key.split("|")[0];
    const raw = att.filenameRaw as string;
    const parts: Json[] = [];
    let last = 0;
    const re = /\[V([0-9A-Za-z]+)\]|TEST LABEL/g;
    const pushText = (t: string): void => {
      if (t) parts.push({ text: t });
    };
    for (let m = re.exec(raw); m; m = re.exec(raw)) {
      pushText(raw.slice(last, m.index));
      last = m.index + m[0].length;
      if (m[0] === "TEST LABEL") {
        const cands = labelVarsByScreen.get(sid);
        if (cands && cands.size === 1) parts.push({ var: [...cands][0] });
        else {
          pushText(m[0]);
          unresolved.push({ screen: sid, token: m[0], filenameRaw: raw });
        }
      } else {
        const v = resolveVarToken(m[1]);
        if (v) parts.push({ var: v });
        else {
          pushText(m[0]);
          unresolved.push({ screen: sid, token: m[0], filenameRaw: raw });
        }
      }
    }
    pushText(raw.slice(last));
    att.filenameParts = mergeText(parts);
    screenById.get(sid).attachments.push(att);
  }
  for (const s of screens) {
    s.attachments = s.attachments
      .map((a: Json, i: number) => ({ a, i }))
      .sort((x: Json, y: Json) => {
        const xo = x.a.order == null ? Infinity : x.a.order;
        const yo = y.a.order == null ? Infinity : y.a.order;
        return xo === yo ? x.i - y.i : xo < yo ? -1 : 1;
      })
      .map((x: Json) => x.a);
  }

  // ---- loop variable (the sole example-value key of the loop-review block), platform strings
  const loopBlock = Object.values<Json>(blocks).find((b) => b.type === "loop_review");
  let loopVariable: string | null = null;
  if (loopBlock) {
    const ks = Object.keys(loopBlock._example_values ?? {});
    loopVariable = ks.length === 1 ? ks[0] : null;
  }

  const translations = parseTranslations(meta).en;
  const strings: Record<string, string> = {};
  for (const k of uiKeys) {
    const v = lookupDotted(translations, k);
    if (typeof v !== "string") throw new Error(`${cfg.key}: translation missing for UI string key ${k}`);
    strings[k] = v;
  }

  const content = {
    app: {
      key: cfg.key,
      afterpatternId: cfg.afterpatternId,
      title: meta.styles.app_name,
      nullDisposition: meta.null_disposition,
      loopVariable,
    },
    screens,
    shortcuts,
    strings,
  };
  return { content, edgeOnlyAttachments: edgeOnly, unresolvedTokens: unresolved };
}

/** Join adjacent text parts (can occur when an unresolved token is kept as text). */
function mergeText(parts: Json[]): Json[] {
  const out: Json[] = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    if (prev && "text" in prev && "text" in p) prev.text += p.text;
    else out.push(p);
  }
  return out;
}
