// Renders a numbered overlay of every fillable widget on the AOC official forms,
// so each widget can be matched to its blank on the printed page.
//
// Usage: node scripts/render-field-overlay.ts <outDir>
//
// For each form in docs/assets/official-forms/kycourts-2026-11-15/ it writes:
//   <name>.overlay.pdf      original PDF plus red rectangles and widget numbers (not flattened)
//   <name>.overlay-N.png    one PNG per page (110 dpi) from pdftoppm
//   <name>.legend.md        table of widgets: # | name | type | page | rect | onStates | maxLen | options
//   <name>.txt              pdftotext -layout of the original blank
// The source PDFs and fields.json files are read only.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const srcDir = join(repoRoot, 'docs/assets/official-forms/kycourts-2026-11-15');
interface Widget {
  name: string;
  type: string;
  page?: number;
  rect: number[];
  maxLen?: number | null;
  onStates?: string[] | string | null;
  options?: unknown;
}

const names = ['026', '496', '496.2', '496.3', '496.4', '497', '497.2'];

const outDir = process.argv[2];
if (!outDir) {
  console.error('usage: node scripts/render-field-overlay.ts <outDir>');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

// Table cells must not break on pipes or newlines.
function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') value = JSON.stringify(value);
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function fmtRect(rect: unknown): string {
  if (!Array.isArray(rect)) return '';
  return '[' + rect.map((n) => Number(n).toFixed(2)).join(', ') + ']';
}

function fmtOptions(options: unknown): string {
  if (!Array.isArray(options) || options.length === 0) return '';
  const label = (o: unknown): unknown => (o && typeof o === 'object' ? ((o as { export?: unknown; display?: unknown }).export ?? (o as { display?: unknown }).display ?? JSON.stringify(o)) : o);
  const firstTwo = options.slice(0, 2).map((o) => JSON.stringify(label(o))).join(', ');
  return `${options.length} (${firstTwo})`;
}

function legendFor(widgets: Widget[]): string[] {
  const header = [
    '# | field name | type | page (1-based) | rect | onStates | maxLen | options',
    '--- | --- | --- | --- | --- | --- | --- | ---',
  ];
  const rows = widgets.map((w: Widget, i: number) =>
    [
      i + 1,
      cell(w.name),
      cell(w.type),
      cell((w.page ?? 0) + 1),
      cell(fmtRect(w.rect)),
      cell(Array.isArray(w.onStates) ? w.onStates.join(', ') : w.onStates),
      cell(w.maxLen),
      cell(fmtOptions(w.options)),
    ].join(' | ')
  );
  return [...header, ...rows.map((r: string) => `| ${r} |`)];
}

async function buildOverlay(name: string, widgets: Widget[]): Promise<string> {
  const pdfBytes = readFileSync(join(srcDir, `${name}.pdf`));
  const pdf = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pages = pdf.getPages();

  widgets.forEach((w: Widget, i: number) => {
    if (w.type === 'button') return;
    const page = pages[w.page ?? 0];
    if (!page) throw new Error(`${name}: widget ${i + 1} points at missing page ${w.page}`);
    const [x1, y1, x2, y2] = w.rect;
    const x = Math.min(x1, x2);
    const y = Math.min(y1, y2);
    const width = Math.abs(x2 - x1);
    const height = Math.abs(y2 - y1);
    page.drawRectangle({
      x,
      y,
      width,
      height,
      borderColor: rgb(1, 0, 0),
      borderWidth: 0.5,
      opacity: 0,
      borderOpacity: 1,
    });
    page.drawText(String(i + 1), {
      x: x + 1,
      y: y + 1,
      size: 6,
      font,
      color: rgb(0, 0, 1),
    });
  });

  const overlayPath = join(outDir, `${name}.overlay.pdf`);
  writeFileSync(overlayPath, await pdf.save());
  return overlayPath;
}

for (const name of names) {
  const widgets: unknown = JSON.parse(readFileSync(join(srcDir, `${name}.fields.json`), 'utf8'));
  if (!Array.isArray(widgets)) throw new Error(`${name}.fields.json is not an array`);

  const overlayPath = await buildOverlay(name, widgets as Widget[]);

  execFileSync('pdftoppm', ['-r', '110', '-png', overlayPath, join(outDir, `${name}.overlay`)]);

  writeFileSync(join(outDir, `${name}.legend.md`), legendFor(widgets).join('\n') + '\n');

  const txt = execFileSync('pdftotext', ['-layout', join(srcDir, `${name}.pdf`), '-']);
  writeFileSync(join(outDir, `${name}.txt`), txt);

  console.log(`${name}: ${widgets.length} widgets`);
}
