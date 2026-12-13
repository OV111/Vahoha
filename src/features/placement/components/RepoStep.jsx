import { useState } from "react";
import { GitBranch, Loader2 } from "lucide-react";
import { PLACEMENT_COPY as COPY } from "@/constants/placement";
import { INPUT_CLASS } from "@/components/primitives/styles";
import MockRecorder from "./MockRecorder";
import { BLOCK, PRIMARY } from "./blocks";

/** Link a repo, see what the scan found, then explain one choice in it aloud. */
export default function RepoStep({ repo, onNext }) {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState("link"); // link | scanning | ask | answered

  const scan = () => {
    setPhase("scanning");
    setTimeout(() => setPhase("ask"), 1200);
  };

  return (
    <section className="grid gap-4">
      <div className={`${BLOCK} grid gap-3`}>
        <h2 className="text-base font-semibold text-white">{COPY.repoTitle}</h2>
        <p className="max-w-[65ch] text-[13px] text-neutral-400">{COPY.repoBody}</p>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={COPY.repoPlaceholder}
            className={INPUT_CLASS}
            disabled={phase !== "link"}
          />
          <button type="button" onClick={scan} disabled={phase !== "link"} className={PRIMARY}>
            {phase === "scanning" ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <GitBranch size={14} aria-hidden="true" />}
            {phase === "scanning" ? COPY.scanning : COPY.scan}
          </button>
          <button type="button" onClick={onNext} className="min-h-10 px-3 text-[13px] text-neutral-400 hover:text-white">
            {COPY.skipRepo}
          </button>
        </div>
      </div>

      {(phase === "ask" || phase === "answered") && (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className={`${BLOCK} grid content-start gap-3`}>
            <h3 className="text-[13px] font-semibold text-white">What the scan found</h3>
            <ul className="flex flex-wrap gap-1.5">
              {repo.stack.map((s) => (
                <li key={s} className="rounded-md border border-neutral-800 px-2 py-0.5 text-xs text-neutral-300">{s}</li>
              ))}
            </ul>
            <ul className="grid gap-1 text-xs text-neutral-400">
              {repo.facts.map((f) => <li key={f}>{f}</li>)}
            </ul>
          </aside>
          <div className={`${BLOCK} grid content-start gap-3`}>
            <p className="text-xs text-neutral-400">Question about your code</p>
            <p className="text-[15px] leading-relaxed text-neutral-200">{repo.question}</p>
            {phase === "ask" ? (
              <MockRecorder onDone={() => setPhase("answered")} />
            ) : (
              <button type="button" onClick={onNext} className={`${PRIMARY} w-fit`}>{COPY.next}</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
