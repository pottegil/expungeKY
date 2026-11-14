// Encryption of a saved session, in the browser. Pure WebCrypto: no dependencies; works in browsers and Node.
// The key is made here, stays here and travels only in the link's #fragment, which a browser never sends to a server.
// The server stores `data` (base64url of iv || ciphertext) and cannot read it.

export const RESUME_VERSION = 1;
/** The server accepts at most this many characters of `data`. */
export const MAX_DATA_CHARS = 280_000;
const KEY_BYTES = 32;
const IV_BYTES = 12;
const KEY_CHARS = 43; // 32 bytes in base64url, no padding

export function b64urlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64urlDecode(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) throw new Error("bad base64url");
  const std = text.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(std + "=".repeat((4 - (std.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export interface Sealed {
  /** base64url(iv || ciphertext), what the server stores. */
  data: string;
  /** base64url of the 256-bit key, what goes after the "." in the link fragment. Never send it anywhere. */
  key: string;
}

export interface ResumePayload {
  v: number;
  app: string;
  state: unknown;
}

/** Encrypts `{ v, app, state }` with a fresh AES-GCM 256-bit key and a fresh random 96-bit IV. */
export async function seal(app: string, state: unknown): Promise<Sealed> {
  const raw = crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const plain = new TextEncoder().encode(JSON.stringify({ v: RESUME_VERSION, app, state } satisfies ResumePayload));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  const all = new Uint8Array(IV_BYTES + cipher.length);
  all.set(iv, 0);
  all.set(cipher, IV_BYTES);
  return { data: b64urlEncode(all), key: b64urlEncode(raw) };
}

/** Decrypts what `seal` made. Throws on a wrong key, altered data or anything that is not a payload object. */
export async function open(data: string, keyText: string): Promise<ResumePayload> {
  const raw = b64urlDecode(keyText);
  if (raw.length !== KEY_BYTES) throw new Error("bad key");
  const all = b64urlDecode(data);
  if (all.length <= IV_BYTES + 16) throw new Error("bad data");
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.subarray(0, IV_BYTES) }, key, all.subarray(IV_BYTES));
  const parsed: unknown = JSON.parse(new TextDecoder().decode(plain));
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("bad payload");
  return parsed as ResumePayload;
}

/** `<origin>/<app>/#r=<id>.<key>` */
export function resumeLink(origin: string, appPath: string, id: string, key: string): string {
  return `${origin}${appPath}#r=${id}.${key}`;
}

/**
 * Reads `#r=<id>.<key>`. A few trailing full stops are tolerated: the saved-link email text puts a full stop right after the link,
 * and a mail program may include it when the reader clicks. Returns null for anything else.
 */
export function parseResumeHash(hash: string): { id: string; key: string } | null {
  const m = new RegExp(`^#r=([A-Za-z0-9_-]{1,128})\\.([A-Za-z0-9_-]{${KEY_CHARS}})\\.{0,3}$`).exec(hash);
  return m ? { id: m[1]!, key: m[2]! } : null;
}
