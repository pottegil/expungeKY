// Builds templates/eligibility/*.pdf and index.json from the six captured sample printouts.
// Usage: node scripts/build-templates.ts [--out <dir>]
// In each sample, the two variable strings (date and the sample's label) in the page-1 /Xi0 XObject are replaced by
// unmistakable placeholders, so the capture date and "TEST LABEL" can never reach a user's document. Everything else
// is passed through pdf-lib unchanged (no re-compression, no metadata update, no object streams): deterministic.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument } from "pdf-lib";
import { parseShowOps, readXObject, writeXObject, XOBJECT_NAME } from "../src/pdf/printout-stream.ts";
import type { PrintoutSlots } from "../src/pdf/eligibility-printout.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const samplesDir = join(root, "docs/03-eligibility-app/generated-samples");

const KEYS: Record<string, string> = {
  "12": "felony-pardon",
  "11": "felony-no-pardon",
  "7": "misdemeanor-voided-enhanceable",
  "6": "misdemeanor-voided-no-enhanceable",
  "5": "misdemeanor-no-voided-enhanceable",
  "4": "misdemeanor-no-voided-no-enhanceable",
};
const DATE_PLACEHOLDER = "@@PRINTOUT_DATE@@";
const LABEL_PLACEHOLDER = "@@PRINTOUT_LABEL@@";
const DATE_RE = /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/;

interface IndexEntry {
  key: string;
  globalTemplateId: string;
  templateName: string;
  file: string;
  sha256: string;
  pages: number;
  slots: PrintoutSlots;
}

const outIdx = process.argv.indexOf("--out");
const outDir = outIdx >= 0 ? resolve(process.argv[outIdx + 1]!) : join(root, "templates/eligibility");
mkdirSync(outDir, { recursive: true });

const manifest = JSON.parse(readFileSync(join(samplesDir, "manifest.json"), "utf8")) as Record<
  string,
  { pdf: string; attachment: { templateName: string; globalTemplateId: string } }
>;

const index: Record<string, IndexEntry> = {};
for (const [gid, key] of Object.entries(KEYS)) {
  const entry = manifest[gid];
  if (!entry) throw new Error(`manifest has no template ${gid}`);
  const doc = await PDFDocument.load(readFileSync(join(samplesDir, entry.pdf.replace(/^generated-samples\//, ""))), { updateMetadata: false });
  const handle = readXObject(doc);
  const ops = parseShowOps(handle.text);
  const dates = ops.filter((o) => DATE_RE.test(o.text));
  const labels = ops.filter((o) => !DATE_RE.test(o.text));
  if (ops.length !== 2 || dates.length !== 1 || labels.length !== 1) {
    throw new Error(`${key}: expected exactly one date string and one label string in /${XOBJECT_NAME}, found ${ops.length} text operations`);
  }
  const [date] = dates as [(typeof ops)[number]];
  const [label] = labels as [(typeof ops)[number]];
  // Replace later operands first so earlier offsets stay valid.
  let stream = handle.text;
  for (const [op, ph] of ([[date, DATE_PLACEHOLDER], [label, LABEL_PLACEHOLDER]] as const).toSorted((a, b) => b[0].start - a[0].start)) {
    stream = stream.slice(0, op.start) + `[(${ph})]` + stream.slice(op.end);
  }
  writeXObject(doc, handle, stream);
  const bytes = await doc.save({ useObjectStreams: false, addDefaultPage: false });
  const file = `${key}.pdf`;
  writeFileSync(join(outDir, file), bytes);
  index[key] = {
    key,
    globalTemplateId: entry.attachment.globalTemplateId,
    templateName: entry.attachment.templateName,
    file,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    pages: doc.getPageCount(),
    slots: {
      xobject: XOBJECT_NAME,
      datePlaceholder: DATE_PLACEHOLDER,
      label: { placeholder: LABEL_PLACEHOLDER, x: label.x, y: label.y, fontSize: label.fontSize },
      pageWidth: doc.getPage(0).getWidth(),
    },
  };
  console.log(`${file}  ${bytes.length} bytes`);
}
writeFileSync(join(outDir, "index.json"), JSON.stringify(index, null, 2) + "\n");
