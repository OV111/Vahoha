import { ArrowRight } from "lucide-react";
import { FOG_STATES } from "@shared/fog";
import { FOG_COPY as COPY } from "@/constants/fog";
import { TEXT, MUTED, SOFT, BORDER, FOCUS } from "@/features/mastery/lib/tone";
import { STATE_STYLE } from "../lib/fogStyles";

const StateBar = ({ counts, total }) => (
  <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/5" aria-hidden="true">
    {FOG_STATES.map((state) =>
      counts[state] ? (
        <span key={state} className={STATE_STYLE[state].bar} style={{ width: `${(counts[state] / total) * 100}%` }} />
      ) : null,
    )}
  </div>
);

const Legend = ({ counts }) => (
  <ul className="flex flex-wrap gap-x-5 gap-y-2">
    {FOG_STATES.map((state) => (
      <li key={state} className={`flex items-center gap-2 text-[12px] ${SOFT}`} title={COPY.states[state].hint}>
        <span className={`size-2 rounded-full ${STATE_STYLE[state].dot}`} aria-hidden="true" />
        {COPY.states[state].label}
        <span className={MUTED}>{counts[state]}</span>
      </li>
    ))}
  </ul>
);

// The fog % never stands alone: a finite count and one next step sit beside it,
// so the number reads as a way forward and not as a verdict.
const NextStep = ({ topic, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className={`group flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-purple-500/40 bg-purple-500/10 px-4 py-2.5 text-left hover:bg-purple-500/15 ${FOCUS}`}
  >
    <span className="text-[13px]">
      <span className="text-purple-300">{COPY.nextStep.label}:</span> <span className={TEXT}>{topic.title}</span>
    </span>
    <ArrowRight size={14} className="text-purple-300 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
  </button>
);

const FogSummary = ({ goal, week, summary, nextTopic, onOpenNext }) => {
  const { counts, total } = summary;
  return (
    <section className={`grid gap-8 rounded-xl border p-6 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center ${BORDER}`}>
      <div>
        <p className={`text-[12px] ${MUTED}`}>
          {COPY.summary.goal}: <span className={SOFT}>{goal.title}</span>
        </p>
        <p className={`mt-1 text-5xl font-semibold tracking-tight ${TEXT}`}>
          {summary.foggedPercent}%<span className={`ml-2 text-base font-normal ${MUTED}`}>{COPY.summary.fogged}</span>
        </p>
        <p className={`mt-1 text-[12px] ${MUTED}`}>{COPY.summary.left(total - counts.lit, total)}</p>
      </div>

      <div className="grid gap-4">
        <StateBar counts={counts} total={total} />
        <Legend counts={counts} />
        {nextTopic && <NextStep topic={nextTopic} onOpen={onOpenNext} />}
      </div>

      <div className={`grid gap-1 text-[13px] sm:border-l sm:pl-8 ${BORDER}`}>
        <p className={`text-[12px] ${MUTED}`}>{COPY.summary.week}</p>
        <p className="text-emerald-300">{COPY.summary.cleared(week.cleared)}</p>
        <p className="text-amber-300">{COPY.summary.fading(week.fading)}</p>
      </div>
    </section>
  );
};

export default FogSummary;
