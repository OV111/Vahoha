import { Link } from "react-router-dom";
import { ArrowRight, Sprout, TrendingUp } from "lucide-react";
import { PLACEMENT_COPY as COPY } from "@/constants/placement";
import { BLOCK } from "./blocks";

/** The fork: start at layer 1, or show what you know and start higher. */
export default function EntryChoice({ track, onLevelUp }) {
  return (
    <section className="grid gap-5">
      <div>
        <p className="text-[13px] text-neutral-400">{COPY.eyebrow} · {track.title}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{COPY.choiceTitle}</h1>
        <p className="mt-2 max-w-[65ch] text-sm text-neutral-300">{COPY.choiceBody}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Link to={`/learn/${track.id}/${track.id}-1`} className={`${BLOCK} group grid content-start gap-2 hover:border-neutral-600`}>
          <Sprout size={20} className="text-emerald-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-white">{COPY.newTitle}</h2>
          <p className="text-[13px] text-neutral-400">{COPY.newBody}</p>
          <ArrowRight size={16} className="mt-2 text-neutral-500 group-hover:text-white" aria-hidden="true" />
        </Link>
        <button type="button" onClick={onLevelUp} className={`${BLOCK} group grid content-start gap-2 text-left hover:border-purple-500/60`}>
          <TrendingUp size={20} className="text-purple-300" aria-hidden="true" />
          <h2 className="text-base font-semibold text-white">{COPY.levelUpTitle}</h2>
          <p className="text-[13px] text-neutral-400">{COPY.levelUpBody}</p>
          <ArrowRight size={16} className="mt-2 text-neutral-500 group-hover:text-white" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
