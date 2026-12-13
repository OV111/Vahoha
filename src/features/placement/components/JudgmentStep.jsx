import { useState } from "react";
import { PLACEMENT_COPY as COPY } from "@/constants/placement";
import { INPUT_CLASS } from "@/components/primitives/styles";
import { BLOCK, PRIMARY } from "./blocks";

/** One judgment case: choose, say why, and say how sure you are. */
export default function JudgmentStep({ judgment, onNext }) {
  const [choice, setChoice] = useState(null);
  const [reason, setReason] = useState("");
  const [confidence, setConfidence] = useState(60);

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className={`${BLOCK} grid content-start gap-4`}>
        <p className="text-xs text-neutral-400">{COPY.judgmentTitle}</p>
        <div>
          <h2 className="text-base font-semibold text-white">{judgment.title}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-200">{judgment.situation}</p>
        </div>
        <fieldset className="grid gap-2">
          <legend className="sr-only">Your decision</legend>
          {judgment.options.map((o) => (
            <label
              key={o.id}
              className={`grid min-h-11 cursor-pointer grid-cols-[16px_minmax(0,1fr)] items-center gap-3 rounded-xl border px-3 py-2 text-[13px] transition-colors ${
                choice === o.id ? "border-purple-500 bg-purple-500/10 text-white" : "border-neutral-800 text-neutral-300 hover:border-neutral-600"
              }`}
            >
              <input type="radio" name="decision" value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} className="accent-purple-500" />
              {o.text}
            </label>
          ))}
        </fieldset>
      </div>

      <aside className={`${BLOCK} grid content-start gap-4`}>
        <label className="grid gap-2 text-[13px] text-neutral-300">
          {COPY.judgmentReason}
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={5} className={INPUT_CLASS} />
        </label>
        <label className="grid gap-2 text-[13px] text-neutral-300">
          <span className="flex justify-between">
            {COPY.judgmentConfidence}
            <span className="tabular-nums text-neutral-400">{confidence}%</span>
          </span>
          <input type="range" min={0} max={100} step={10} value={confidence} onChange={(e) => setConfidence(Number(e.target.value))} className="accent-purple-500" />
        </label>
        <button type="button" onClick={onNext} disabled={!choice || reason.trim().length < 10} className={PRIMARY}>
          {COPY.submit}
        </button>
      </aside>
    </section>
  );
}
