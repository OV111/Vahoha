import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { PLACEMENT_COPY as COPY } from "@/constants/placement";
import MockRecorder from "./MockRecorder";
import { BLOCK, PRIMARY } from "./blocks";

const MOVE_TEXT = {
  up: "Next: a harder topic from a later layer.",
  down: "Next: a topic from an earlier layer.",
  stay: "Next: another topic from this layer.",
};

/** One key topic: the learner explains it aloud, then sees which ideas landed. */
export default function ExplainStep({ item, index, total, onNext }) {
  const [phase, setPhase] = useState("ask"); // ask | grading | graded

  const finish = () => {
    setPhase("grading");
    setTimeout(() => setPhase("graded"), 1200);
  };

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className={`${BLOCK} grid content-start gap-4`}>
        <p className="text-xs text-neutral-400">
          Topic {index + 1} of {total} · Layer {item.layer}, {item.layerTitle}
        </p>
        <div>
          <h2 className="text-base font-semibold text-white">{item.topic}</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-200">{item.prompt}</p>
        </div>
        <p className="text-xs text-neutral-500">{COPY.explainHint}</p>
        {phase === "ask" && <MockRecorder onDone={finish} />}
        {phase === "grading" && (
          <p className="flex items-center justify-center gap-2 py-8 text-[13px] text-neutral-400">
            <Loader2 size={16} className="animate-spin" aria-hidden="true" /> {COPY.grading}
          </p>
        )}
      </div>

      <aside className={`${BLOCK} grid content-start gap-3`}>
        <h3 className="text-[13px] font-semibold text-white">What a good answer covers</h3>
        {phase !== "graded" ? (
          <p className="text-[13px] text-neutral-500">Shown after you answer.</p>
        ) : (
          <>
            <ul className="grid gap-2">
              {item.ideas.map((idea) => (
                <li key={idea.text} className="grid grid-cols-[16px_minmax(0,1fr)] gap-2 text-[13px]">
                  {idea.hit ? (
                    <Check size={16} className="text-emerald-400" aria-label="Covered" />
                  ) : (
                    <X size={16} className="text-neutral-500" aria-label="Missed" />
                  )}
                  <span className={idea.hit ? "text-neutral-200" : "text-neutral-500"}>{idea.text}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-neutral-400">{MOVE_TEXT[item.move]}</p>
            <button type="button" onClick={onNext} className={PRIMARY}>
              {COPY.next}
            </button>
          </>
        )}
      </aside>
    </section>
  );
}
