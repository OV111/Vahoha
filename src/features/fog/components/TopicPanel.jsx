import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { FOG_COPY as COPY } from "@/constants/fog";
import { TEXT, MUTED, SOFT, BORDER, FOCUS } from "@/features/mastery/lib/tone";
import { STATE_STYLE } from "../lib/fogStyles";

const ACTION_STYLE = {
  fog: "bg-white text-black hover:bg-zinc-200",
  weak: "bg-red-500 text-white hover:bg-red-400",
  fading: "bg-amber-400 text-black hover:bg-amber-300",
  lit: "border border-white/20 text-[#F7F7F8] hover:bg-white/5",
};

const EmptyPanel = () => (
  <div className={`rounded-xl border border-dashed p-6 ${BORDER}`}>
    <h2 className={`text-base font-semibold ${TEXT}`}>{COPY.panel.emptyTitle}</h2>
    <p className={`mt-1 text-[13px] ${MUTED}`}>{COPY.panel.emptyBody}</p>
    <p className={`mt-4 text-[12px] ${MUTED}`}>{COPY.decayNote}</p>
  </div>
);

const TopicPanel = ({ topic, regionTitle, learnHref, onClose, onAskMentor }) => {
  if (!topic) return <EmptyPanel />;
  const state = COPY.states[topic.state];

  return (
    <div className={`rounded-xl border bg-zinc-950 p-6 ${BORDER}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={`flex items-center gap-2 text-[12px] ${SOFT}`}>
            <span className={`size-2 rounded-full ${STATE_STYLE[topic.state].dot}`} aria-hidden="true" />
            {state.label}
            <span className={MUTED}>· {regionTitle}</span>
          </p>
          <h2 className={`mt-2 text-xl font-semibold ${TEXT}`}>{topic.title}</h2>
          {topic.detail && <p className={`mt-1 text-[13px] ${SOFT}`}>{topic.detail}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={COPY.panel.close}
          className={`cursor-pointer rounded p-1 text-[#A1A0AB] hover:text-white ${FOCUS}`}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <p className={`mt-2 text-[13px] ${MUTED}`}>{state.hint}</p>

      <h3 className={`mt-6 text-[12px] font-medium ${MUTED}`}>{COPY.panel.evidence}</h3>
      {topic.evidence.length ? (
        <ul className="mt-2 grid gap-2">
          {topic.evidence.map((item) => (
            <li key={item.kind} className={`rounded-md border px-3 py-2 text-[13px] ${BORDER} ${SOFT}`}>
              {COPY.evidence[item.kind]?.(item) ?? item.kind}
            </li>
          ))}
        </ul>
      ) : (
        <p className={`mt-2 text-[13px] ${SOFT}`}>{COPY.panel.noEvidence}</p>
      )}
      {topic.daysSinceProof != null && (
        <p className={`mt-3 text-[12px] ${MUTED}`}>{COPY.panel.lastProof(topic.daysSinceProof)}</p>
      )}

      <div className="mt-6 grid gap-2">
        {topic.state === "weak" ? (
          <Link
            to={learnHref}
            className={`rounded-lg px-4 py-2.5 text-center text-[13px] font-medium transition-colors ${ACTION_STYLE.weak} ${FOCUS}`}
          >
            {COPY.panel.actions.weak}
          </Link>
        ) : (
          // Disabled until checks and reps exist (docs/product/FOG.md, "Next").
          <button
            type="button"
            disabled
            title={COPY.panel.soon}
            className={`cursor-not-allowed rounded-lg px-4 py-2.5 text-[13px] font-medium opacity-60 ${ACTION_STYLE[topic.state]} ${FOCUS}`}
          >
            {COPY.panel.actions[topic.state]}
          </button>
        )}
        <button
          type="button"
          onClick={() => onAskMentor(topic)}
          className={`cursor-pointer rounded-lg px-4 py-2 text-[13px] text-[#D4D4DC] hover:bg-white/5 ${FOCUS}`}
        >
          {COPY.panel.askMentor}
        </button>
      </div>
    </div>
  );
};

export default TopicPanel;
