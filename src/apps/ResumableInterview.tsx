// The Interview, plus opening a saved session. If the address ends in #r=<id>.<key> the fragment is removed from the address bar
// at once (so the key does not linger in history or referrers), the session is fetched and decrypted, and the interview starts
// from it. A link that cannot be used shows a notice above the normal first screen.
import { useEffect, useState } from "preact/hooks";
import type { State } from "../engine/index.ts";
import { loadSession } from "../lib/client/resume.ts";
import { RESUME_INVALID } from "../ui-strings.ts";
import { Interview, type InterviewViewProps } from "./Interview.tsx";

type Phase = { kind: "fresh" } | { kind: "loading" } | { kind: "resumed"; state: State } | { kind: "invalid" };

export function ResumableInterview(props: InterviewViewProps) {
  const [phase, setPhase] = useState<Phase>({ kind: "fresh" });

  useEffect(() => {
    const hash = location.hash;
    if (!hash.startsWith("#r=")) return;
    history.replaceState(history.state, "", location.pathname + location.search);
    setPhase({ kind: "loading" });
    let live = true;
    void loadSession(props.app, hash).then((state) => {
      if (live) setPhase(state ? { kind: "resumed", state } : { kind: "invalid" });
    });
    return () => {
      live = false;
    };
  }, []);

  if (phase.kind === "loading") return <div class="app" aria-busy="true" />;
  return (
    <>
      {phase.kind === "invalid" ? (
        <p class="error-summary resume-notice" role="alert">
          {RESUME_INVALID}
        </p>
      ) : null}
      <Interview {...props} initial={phase.kind === "resumed" ? phase.state : props.initial} />
    </>
  );
}
