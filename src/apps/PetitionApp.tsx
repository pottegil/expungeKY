// The island for /petition/: the generic Interview bound to the petition app definition and its document builder
// (src/apps/petition-documents.ts, which lazy-loads the PDF code).
import { useMemo } from "preact/hooks";
import { makeApp, petitionDef } from "../engine/index.ts";
import { petitionDocumentBuilder } from "./petition-documents.ts";
import { ResumableInterview } from "./ResumableInterview.tsx";
import type { InterviewProps } from "./types.ts";

export default function PetitionApp({ content, prepared, filesBase }: InterviewProps) {
  const app = useMemo(() => makeApp(content, petitionDef), [content]);
  const build = useMemo(() => petitionDocumentBuilder(filesBase), [filesBase]);
  return <ResumableInterview app={app} prepared={prepared} buildDocument={build} />;
}
