import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PLACEMENT_COPY as COPY, PLACEMENT_STAGES } from "@/constants/placement";
import { BLOCK, PRIMARY } from "./blocks";

const SEEN = {
  strong: { label: "Strong", className: "bg-emerald-400" },
  shaky: { label: "Shaky", className: "bg-amber-400" },
  assumed: { label: "Below your level", className: "bg-neutral-500" },
  untested: { label: "Not checked", className: "bg-neutral-800" },
};

/** Start layer, stage, weak spots and the per-layer picture behind them. */
export default function PlacementResult({ track, result }) {
  const start = result.startLayer;
  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="grid content-start gap-4">
        <div className={`${BLOCK} grid gap-3`}>
          <p className="text-xs text-neutral-400">{COPY.resultTitle}</p>
          <h2 className="text-2xl font-semibold leading-tight tracking-tight text-white">
            Layer {start.order}: {start.title}
          </h2>
          <p className="max-w-[65ch] text-[13px] text-neutral-400">{COPY.resultUnlockNote}</p>
          <Link to={`/learn/${track.id}/${start.id}`} className={`${PRIMARY} w-fit`}>
            {COPY.openLayer} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className={BLOCK}>
          <h3 className="text-[13px] font-semibold text-white">{COPY.ladderTitle}</h3>
          <ol className="mt-3 grid gap-1.5">
            {result.ladder.map((l) => (
              <li
                key={l.order}
                className={`grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-1.5 text-[13px] ${
                  l.order === start.order ? "bg-purple-500/10" : ""
                }`}
              >
                <span className="tabular-nums text-neutral-500">{l.order}</span>
                <span className={l.order === start.order ? "font-medium text-white" : "text-neutral-300"}>{l.title}</span>
                <span className="flex items-center gap-2 text-xs text-neutral-400">
                  <span className={`size-2 rounded-full ${SEEN[l.seen].className}`} aria-hidden="true" />
                  {SEEN[l.seen].label}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <aside className="grid content-start gap-4">
        <div className={`${BLOCK} grid gap-3`}>
          <p className="text-xs text-neutral-400">Stage</p>
          <ol className="grid grid-cols-4 gap-1.5">
            {PLACEMENT_STAGES.map((s) => (
              <li
                key={s}
                className={`rounded-md border px-1 py-1.5 text-center text-[11px] ${
                  s === result.stage ? "border-purple-500 bg-purple-500/15 text-white" : "border-neutral-800 text-neutral-500"
                }`}
              >
                {s}
              </li>
            ))}
          </ol>
          <p className="text-[13px] text-neutral-300">
            <span className="font-medium text-white">{result.stage}</span>, {result.stageNote}
          </p>
        </div>
        <div className={`${BLOCK} grid gap-2`}>
          <h3 className="text-[13px] font-semibold text-white">{COPY.weakTitle}</h3>
          <ul className="grid gap-1">
            {result.weak.map((w) => (
              <li key={w.title}>
                <Link to={w.href} className="flex min-h-9 items-center justify-between gap-2 rounded-lg px-2 text-[13px] text-neutral-300 hover:bg-white/5 hover:text-white">
                  {w.title} <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </section>
  );
}
