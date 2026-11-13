// Renders the charge-lookup info screen. The source marks every line with "#", including whole
// paragraphs and empty lines. Text is never altered: empty "#" lines render nothing, a line that is
// only bold becomes a heading (the first is h1, the rest h2), any other "#" line becomes a paragraph.
// marked does no smart quotes or typography unless asked, and heading ids are not generated.
import { Marked, type Tokens } from "marked";

export function renderMarkdown(src: string): string {
  let seenHeading = false;
  const md = new Marked({ gfm: true, breaks: false });
  md.use({
    renderer: {
      heading(this: { parser: { parseInline(t: Tokens.Generic[]): string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        if (!token.text.trim()) return "";
        const onlyBold = token.tokens.length === 1 && token.tokens[0].type === "strong";
        if (!onlyBold) return `<p>${inner}</p>\n`;
        const level = seenHeading ? 2 : 1;
        seenHeading = true;
        return `<h${level}>${inner}</h${level}>\n`;
      },
    },
  });
  return md.parse(src, { async: false });
}
