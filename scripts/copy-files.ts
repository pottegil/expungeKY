// Copies the mirrored expungeky.com documents into dist/ at their original URL paths,
// e.g. /wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf, so every old file address keeps
// working and serves identical bytes. Each file's SHA-256 is checked against the manifest.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const mirror = join(root, "docs/assets/linked-documents");

export interface MirroredFile { urlPath: string; source: string; sha256Prefix: string; bytes: number }

export function mirroredFiles(): MirroredFile[] {
  const rows = readFileSync(join(mirror, "manifest.tsv"), "utf8").split("\n").slice(1).filter(Boolean);
  const files: MirroredFile[] = [];
  for (const row of rows) {
    const [status, bytes, sha, localPath, url] = row.split("\t");
    if (status !== "200" || localPath === "(not saved)") continue;
    const u = new URL(url);
    if (u.hostname !== "expungeky.com") continue; // government and DPA documents stay external links
    files.push({ urlPath: decodeURIComponent(u.pathname), source: join(mirror, localPath), sha256Prefix: sha, bytes: Number(bytes) });
  }
  return files;
}

export function copyMirroredFiles(dist: string): number {
  const files = mirroredFiles();
  for (const f of files) {
    const data = readFileSync(f.source);
    const sha = createHash("sha256").update(data).digest("hex");
    if (!sha.startsWith(f.sha256Prefix) || data.length !== f.bytes) throw new Error(`mirror file does not match manifest: ${f.source}`);
    const dest = join(dist, f.urlPath);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(f.source, dest);
  }
  return files.length;
}

if (import.meta.main) {
  console.log(`copy-files: ${copyMirroredFiles(join(root, "dist"))} mirrored documents copied into dist/`);
}
