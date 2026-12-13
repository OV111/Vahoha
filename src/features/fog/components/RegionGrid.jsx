import { FOG_COPY as COPY } from "@/constants/fog";
import { TEXT, MUTED, FOCUS } from "@/features/mastery/lib/tone";
import { STATE_STYLE, fadeCover } from "../lib/fogStyles";

// The veil lifts a little on hover so the learner can read what's underneath:
// fog hides proof, not the fact that the topic exists.
const FogVeil = () => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 bg-zinc-950/35 backdrop-blur-[1.5px] transition-opacity duration-300 group-hover:opacity-40 group-focus-visible:opacity-40"
  />
);

const FadeVeil = ({ days }) => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/60 to-transparent backdrop-blur-[1px]"
    style={{ height: `${fadeCover(days)}%` }}
  />
);

const TopicBlock = ({ topic, selected, isNext, onSelect }) => {
  const style = STATE_STYLE[topic.state];
  const label = isNext ? `${COPY.states[topic.state].label} · ${COPY.nextStep.label}` : COPY.states[topic.state].label;
  return (
    <button
      type="button"
      onClick={() => onSelect(topic)}
      aria-pressed={selected}
      aria-label={`${topic.title}: ${label}`}
      className={`group relative grid h-20 cursor-pointer content-start gap-1.5 overflow-hidden rounded-lg border p-3 text-left transition-colors hover:border-white/30 ${style.block} ${
        selected
          ? "ring-2 ring-purple-500 ring-offset-2 ring-offset-black"
          : isNext
            ? "ring-1 ring-purple-500/60"
            : ""
      } ${FOCUS}`}
    >
      <span className="flex items-center gap-1.5 text-[11px] opacity-80">
        <span className={`size-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
        {label}
      </span>
      <span className="text-[13px] font-medium leading-snug">{topic.title}</span>
      {topic.state === "fog" && <FogVeil />}
      {topic.state === "fading" && <FadeVeil days={topic.daysSinceProof} />}
    </button>
  );
};

const RegionGrid = ({ region, selectedSlug, nextSlug, onSelect }) => {
  const lit = region.topics.filter((topic) => topic.state === "lit").length;
  return (
    <section aria-labelledby={`fog-region-${region.id}`}>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id={`fog-region-${region.id}`} className={`text-base font-semibold ${TEXT}`}>
          {region.title}
        </h2>
        <p className={`text-[12px] ${MUTED}`}>{COPY.region.proven(lit, region.topics.length)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {region.topics.map((topic) => (
          <TopicBlock
            key={topic.slug}
            topic={topic}
            selected={topic.slug === selectedSlug}
            isNext={topic.slug === nextSlug}
            onSelect={onSelect}
          />
        ))}
      </div>
    </section>
  );
};

export default RegionGrid;
