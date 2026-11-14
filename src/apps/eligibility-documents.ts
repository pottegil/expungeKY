// Builds an eligibility printout in the browser. Imported lazily (dynamic import) so pdf-lib is only downloaded when a
// user asks for a document. Everything happens locally; the only request is a same-origin GET of the template file.
import type { PrintoutSlots } from "../pdf/eligibility-printout.ts";
import { DocumentError, type BuiltDocument, type DocumentBuilder } from "./documents.ts";

interface TemplateEntry {
  globalTemplateId: string;
  file: string;
  slots: PrintoutSlots;
}

export function eligibilityDocumentBuilder(filesBase: string): DocumentBuilder {
  let index: Promise<Record<string, TemplateEntry>> | null = null;
  const loadIndex = (): Promise<Record<string, TemplateEntry>> => {
    index ??= fetch(`${filesBase}index.json`, { credentials: "omit" }).then((r) => {
      if (!r.ok) throw new DocumentError("failed");
      return r.json() as Promise<Record<string, TemplateEntry>>;
    });
    return index;
  };
  return async ({ offered, label }): Promise<BuiltDocument> => {
    const globalTemplateId = offered.globalTemplateId;
    try {
      const [pdf, entries] = await Promise.all([import("../pdf/eligibility-printout.ts"), loadIndex()]);
      const entry = Object.values(entries).find((e) => e.globalTemplateId === globalTemplateId);
      if (!entry) throw new DocumentError("failed");
      const res = await fetch(`${filesBase}${entry.file}`, { credentials: "omit" });
      if (!res.ok) throw new DocumentError("failed");
      const template = new Uint8Array(await res.arrayBuffer());
      const substituted = pdf.analyzeLabel(label.trim()).substituted;
      const bytes = await pdf.fillPrintout(template, entry.slots, { label, date: new Date() });
      return { bytes, substituted };
    } catch (e) {
      index = null; // let a retry fetch the index again
      if (e instanceof DocumentError) throw e;
      if ((e as Error)?.name === "LabelTooLongError") throw new DocumentError("label-too-long");
      throw new DocumentError("failed");
    }
  };
}
