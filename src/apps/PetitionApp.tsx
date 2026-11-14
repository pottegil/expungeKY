// The island for /petition/: the generic Interview bound to the petition app definition.
// Documents are not built yet: with no `buildDocument` the Interview lists each offered document as a non-interactive item.
// Next milestone: add src/apps/petition-documents.ts (a DocumentBuilder, lazy-importing the PDF code) and pass it below.
import { useMemo } from "preact/hooks";
import { makeApp, petitionDef } from "../engine/index.ts";
import { Interview } from "./Interview.tsx";
import type { InterviewProps } from "./types.ts";

export default function PetitionApp({ content, prepared }: Omit<InterviewProps, "filesBase">) {
  const app = useMemo(() => makeApp(content, petitionDef), [content]);
  return <Interview app={app} prepared={prepared} />;
}
