import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Clock, GitBranch, Mic, Scale } from "lucide-react";
import { PLACEMENT_COPY as COPY } from "@/constants/placement";
import EntryChoice from "./components/EntryChoice";
import ExplainStep from "./components/ExplainStep";
import RepoStep from "./components/RepoStep";
import JudgmentStep from "./components/JudgmentStep";
import PlacementResult from "./components/PlacementResult";
import { BLOCK, PRIMARY, StepRail } from "./components/blocks";
import { MOCK_EXPLAIN, MOCK_JUDGMENT, MOCK_REPO, MOCK_RESULT, MOCK_TRACK } from "./lib/mockPlacement";

const PARTS = [
  { icon: Mic, title: "Explain 4 to 6 key topics aloud", body: "We start in the middle of the track and move up or down with your answers.", minutes: 10 },
  { icon: GitBranch, title: "Explain your own repo", body: "We scan what it is built from and ask about one of your choices.", minutes: 5 },
  { icon: Scale, title: "Make one judgment call", body: "A real situation: choose, say why, and say how sure you are.", minutes: 5 },
];

function Plan({ onStart }) {
  return (
    <section className="grid gap-4">
      <div>
        <h2 className="text-xl font-semibold text-white">{COPY.planTitle}</h2>
        <p className="mt-1 max-w-[65ch] text-[13px] text-neutral-400">{COPY.planBody}</p>
      </div>
      <ol className="grid gap-4 md:grid-cols-3">
        {PARTS.map(({ icon: Icon, title, body, minutes }) => (
          <li key={title} className={`${BLOCK} grid content-start gap-2`}>
            <Icon size={18} className="text-purple-300" aria-hidden="true" />
            <h3 className="text-base font-semibold text-white">{title}</h3>
            <p className="text-[13px] text-neutral-400">{body}</p>
            <p className="flex items-center gap-1.5 text-xs text-neutral-500">
              <Clock size={12} aria-hidden="true" /> about {minutes} min
            </p>
          </li>
        ))}
      </ol>
      <button type="button" onClick={onStart} className={`${PRIMARY} w-fit`}>{COPY.start}</button>
    </section>
  );
}

/** Preview only: jump straight to any screen while the flow is being designed. */
function PreviewBar({ go }) {
  const screens = ["choice", "plan", "explain", "repo", "judgment", "result"];
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-amber-500/40 px-3 py-2 text-xs text-amber-200/80">
      {COPY.preview}
      {screens.map((s) => (
        <button key={s} type="button" onClick={() => go(s)} className="rounded-md border border-neutral-700 px-2 py-0.5 text-neutral-300 hover:text-white">
          {s}
        </button>
      ))}
    </div>
  );
}

/**
 * Placement (docs/product/PLACEMENT.md): finds where a learner who already knows
 * part of a track should start. UI preview with sample data; no API calls yet.
 */
export default function PlacementPage({ inProfile = false }) {
  const track = MOCK_TRACK;
  const [screen, setScreen] = useState("choice");
  const [explainAt, setExplainAt] = useState(0);

  const go = (s) => {
    setScreen(s);
    if (s === "explain") setExplainAt(0);
  };
  const nextExplain = () => {
    if (explainAt + 1 < MOCK_EXPLAIN.length) setExplainAt(explainAt + 1);
    else setScreen("repo");
  };
  const inRun = ["explain", "repo", "judgment", "result"].includes(screen);
  const explainDone = screen === "explain" ? explainAt : MOCK_EXPLAIN.length;

  return (
    <div className={`grid content-start gap-6 pb-24 ${inProfile ? "px-4 py-8 sm:px-6 lg:px-10" : "mx-auto w-full max-w-6xl px-4 pt-5 lg:px-6"}`}>
      <PreviewBar go={go} />
      <Link to="/roadmaps" className="inline-flex min-h-11 w-fit items-center gap-2 text-[13px] text-neutral-400 hover:text-white">
        <ArrowLeft size={16} aria-hidden="true" /> {COPY.back}
      </Link>

      {inRun && (
        <div className="grid gap-3">
          <p className="text-[13px] text-neutral-400">{COPY.eyebrow} · {track.title}</p>
          <StepRail current={screen} explainDone={explainDone} explainTotal={MOCK_EXPLAIN.length} />
        </div>
      )}

      {screen === "choice" && <EntryChoice track={track} onLevelUp={() => go("plan")} />}
      {screen === "plan" && <Plan onStart={() => go("explain")} />}
      {screen === "explain" && (
        <ExplainStep
          key={explainAt}
          item={MOCK_EXPLAIN[explainAt]}
          index={explainAt}
          total={MOCK_EXPLAIN.length}
          onNext={nextExplain}
        />
      )}
      {screen === "repo" && <RepoStep repo={MOCK_REPO} onNext={() => go("judgment")} />}
      {screen === "judgment" && <JudgmentStep judgment={MOCK_JUDGMENT} onNext={() => go("result")} />}
      {screen === "result" && <PlacementResult track={track} result={MOCK_RESULT} />}
    </div>
  );
}
