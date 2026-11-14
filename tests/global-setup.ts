// Builds the site once (`npm run build:test`) before the rendered-output tests, so they test real dist/ output.
// Skipped when SKIP_BUILD=1, when DIST_DIR points at another dist (e.g. a doctored copy), or when the
// command line names test files and none of them is a rendered-* test.
import { execSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export default function setup(): void {
  if (process.env["SKIP_BUILD"] === "1" || process.env["DIST_DIR"]) return;
  const filters = process.argv.slice(2).filter((a) => !a.startsWith("-") && a !== "run" && a !== "watch");
  if (filters.length > 0 && !filters.some((f) => f.includes("rendered"))) return;
  try {
    execSync("npm run build:test", { cwd: root, stdio: "pipe", timeout: 600_000, maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    const err = e as { stdout?: Buffer; stderr?: Buffer; message?: string };
    const tail = (b?: Buffer): string => (b ? b.toString("utf8").split("\n").slice(-25).join("\n") : "");
    throw new Error(`npm run build:test failed; build output tail:\n${tail(err.stdout)}\n${tail(err.stderr)}`);
  }
}
