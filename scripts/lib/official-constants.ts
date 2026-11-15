// Reads wording the OFFICIAL-form mappings need but the captured constants (src/pdf/petition/constants.json) do not hold, out of
// the captured old samples' text (docs/04-petition-app/generated-samples/*.pdf.txt). Never typed by hand. Pure; no fs.

/**
 * The fee waiver's caption line on the plaintiff side: the one line of the old sample's text that ends with the printed label
 * PLAINTIFF/PETITIONER after at least two spaces; the wording is what precedes the label. Throws unless exactly one such line
 * exists and its wording is a single non-empty piece of text (so an ambiguous sample can never produce a guess).
 */
export function extractIfpPlaintiff(sampleText: string): string {
  const hits = sampleText
    .split("\n")
    .map((line) => /^\s*(\S.*?\S|\S)\s{2,}PLAINTIFF\/PETITIONER\s*$/.exec(line)?.[1])
    .filter((x): x is string => x !== undefined);
  if (hits.length !== 1) throw new Error(`expected exactly one PLAINTIFF/PETITIONER caption line, found ${hits.length}`);
  return hits[0]!;
}
