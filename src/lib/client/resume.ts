// Saving and restoring an interview session. The session is encrypted in the browser (resume-crypto.ts), the server stores
// only the ciphertext, and the key lives only in the link's #fragment.
import type { Answers, AnswerValue, App, State } from "../../engine/index.ts";
import { getResume, postResume } from "./api.ts";
import { MAX_DATA_CHARS, RESUME_VERSION, open, parseResumeHash, resumeLink, seal } from "./resume-crypto.ts";

export const appPath = (app: App): string => `/${app.def.key}/`;

export type MakeLink = { ok: true; link: string } | { ok: false };

/** The one request that writes to the server's store. `getToken` supplies a Turnstile token. */
export async function createResumeLink(app: App, state: State, getToken: () => Promise<string>): Promise<MakeLink> {
  try {
    const { data, key } = await seal(app.def.key, state);
    if (data.length > MAX_DATA_CHARS) return { ok: false };
    const turnstileToken = await getToken();
    const r = await postResume({ app: app.def.key, data, turnstileToken });
    if (!r.ok || typeof r.data.id !== "string" || r.data.id === "") return { ok: false };
    return { ok: true, link: resumeLink(location.origin, appPath(app), r.data.id, key) };
  } catch {
    return { ok: false };
  }
}

// ---- Reading a saved session back. The data is attacker-controllable (anyone can make a link), so it is rebuilt field by field. ----

const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_TEXT = 100_000;
const MAX_ITEMS = 200;
const MAX_HISTORY = 2_000;

const isPlain = (v: unknown): v is Record<string, unknown> => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const p = Object.getPrototypeOf(v) as unknown;
  return p === Object.prototype || p === null;
};

function cleanAnswers(raw: unknown, vars: ReadonlySet<string>): Answers | null {
  if (!isPlain(raw)) return null;
  const out: Answers = {};
  for (const [k, v] of Object.entries(raw)) {
    if (BAD_KEYS.has(k) || !vars.has(k)) return null;
    let value: AnswerValue;
    if (typeof v === "boolean") value = v;
    else if (typeof v === "string") {
      if (v.length > MAX_TEXT) return null;
      value = v;
    } else if (isPlain(v)) {
      const ticks: Record<string, boolean> = {};
      for (const [ck, cv] of Object.entries(v)) {
        if (BAD_KEYS.has(ck) || typeof cv !== "boolean") return null;
        ticks[ck] = cv;
      }
      value = ticks;
    } else return null;
    out[k] = value;
  }
  return out;
}

/** A clean copy of `raw` as a session state of `app`, or null when it is not one (unknown keys, screens or variables, wrong types). */
export function validateState(app: App, raw: unknown): State | null {
  if (!isPlain(raw)) return null;
  const keys = Object.keys(raw).sort().join(",");
  if (keys !== "draftItem,ended,globals,history,items,screen") return null;
  const vars = new Set<string>();
  for (const s of app.content.screens) for (const f of s.fields) vars.add(f.var);
  const screen = raw["screen"];
  if (typeof screen !== "string" || !Object.hasOwn(app.screenById, screen)) return null;
  const globals = cleanAnswers(raw["globals"], vars);
  if (!globals) return null;
  const rawItems = raw["items"];
  if (!Array.isArray(rawItems) || rawItems.length > MAX_ITEMS) return null;
  const items: Answers[] = [];
  for (const it of rawItems) {
    const a = cleanAnswers(it, vars);
    if (!a) return null;
    items.push(a);
  }
  let draftItem: State["draftItem"] = null;
  const rawDraft = raw["draftItem"];
  if (rawDraft !== null) {
    if (!isPlain(rawDraft) || Object.keys(rawDraft).sort().join(",") !== "answers,index,isNew") return null;
    const answers = cleanAnswers(rawDraft["answers"], vars);
    const index = rawDraft["index"];
    if (!answers || typeof rawDraft["isNew"] !== "boolean" || !Number.isInteger(index) || (index as number) < 0 || (index as number) > items.length) return null;
    draftItem = { index: index as number, answers, isNew: rawDraft["isNew"] };
  }
  const rawHistory = raw["history"];
  if (!Array.isArray(rawHistory) || rawHistory.length > MAX_HISTORY) return null;
  const history: string[] = [];
  for (const h of rawHistory) {
    if (typeof h !== "string" || !Object.hasOwn(app.screenById, h)) return null;
    history.push(h);
  }
  if (typeof raw["ended"] !== "boolean") return null;
  return { screen, globals, items, draftItem, history, ended: raw["ended"] };
}

/** Fetches, decrypts and checks the session named by a `#r=<id>.<key>` fragment. Null for anything wrong, expired or unreadable. */
export async function loadSession(app: App, hash: string): Promise<State | null> {
  const parsed = parseResumeHash(hash);
  if (!parsed) return null;
  try {
    const r = await getResume(parsed.id);
    if (!r.ok || r.data.app !== app.def.key || typeof r.data.data !== "string" || r.data.data.length > MAX_DATA_CHARS) return null;
    const payload = await open(r.data.data, parsed.key);
    if (payload.v !== RESUME_VERSION || payload.app !== app.def.key) return null;
    return validateState(app, payload.state);
  } catch {
    return null;
  }
}
