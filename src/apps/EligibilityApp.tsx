// The island for /eligibility/: the generic Interview bound to the eligibility app definition and its document builder.
import { useMemo } from "preact/hooks";
import { eligibilityDef, makeApp } from "../engine/index.ts";
import { eligibilityDocumentBuilder } from "./eligibility-documents.ts";
import { Interview } from "./Interview.tsx";
import type { InterviewProps } from "./types.ts";

export default function EligibilityApp({ content, prepared, filesBase }: InterviewProps) {
  const app = useMemo(() => makeApp(content, eligibilityDef), [content]);
  const build = useMemo(() => eligibilityDocumentBuilder(filesBase), [filesBase]);
  return <Interview app={app} prepared={prepared} buildDocument={build} />;
}
