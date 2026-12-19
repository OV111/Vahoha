import { useState } from "react";
import { AlertTriangle, ArrowLeft, Loader2, Play, RotateCcw } from "lucide-react";
import { startRun } from "@/features/judgment/api/judgmentApi";
import { useJudgmentRun } from "@/features/judgment/hooks/useJudgmentRun";
import Meters from "@/features/judgment/components/Meters";
import DecisionCard from "@/features/judgment/components/DecisionCard";
import RunHistory from "@/features/judgment/components/RunHistory";
import Debrief from "@/features/judgment/components/Debrief";

const HOW_IT_WORKS = [
  "Each week you get one event and three options. No option is free.",
  "Say why, and how sure you are. The reason counts as much as the pick.",
  "Shortcuts come back later as new events.",
  "At the end, a debrief: what a senior would weigh, and how well you judged your own confidence.",
];

// A layer's judgment case, played inside the room's "Judgment case" tab.
// The run only starts on click, so opening the tab never uses the daily quota;
// the server resumes an open run instead of starting a second one.
export default function JudgmentPlayer({ judgment }) {
  const [runId, setRunId] = useState(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

  const start = async () => {
    if (starting) return;
    setStarting(true);
    setError(null);
    try {
      const run = await startRun(judgment.scenarioId);
      setRunId(run.id);
    } catch (err) {
      setError(err.status === 401 ? "Sign in to play the judgment case." : err.message);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(280px,360px)_1fr]">
      <aside className="relative h-fit overflow-hidden rounded-2xl border border-yellow-500/25 bg-neutral-950 p-5">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-yellow-500/10 to-transparent" />
        <h3 className="relative text-lg font-semibold leading-snug text-white">{judgment.title}</h3>
        <p className="relative mt-2 text-sm leading-relaxed text-neutral-300">{judgment.summary}</p>
        <p className="relative mt-3 text-xs text-neutral-500">
          {judgment.decisions} decisions · ~{judgment.minutes} min · practice, no XP
          {judgment.bestScore != null && <span className="text-yellow-300"> · best score {judgment.bestScore}</span>}
        </p>
        <p className="relative mt-5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">How it works</p>
        <ol className="relative mt-2 space-y-1.5 text-sm text-neutral-300">
          {HOW_IT_WORKS.map((line, i) => (
            <li key={line} className="flex gap-2">
              <span className="tabular-nums text-neutral-500">{i + 1}.</span> {line}
            </li>
          ))}
        </ol>
        <p className="relative mt-5 text-xs leading-relaxed text-neutral-600">
          Preview: every case plays the Pantry backend scenario until this layer&rsquo;s own case is written.
        </p>
      </aside>

      <div className="min-w-0">
        {runId ? (
          <CaseRun runId={runId} onLeave={() => setRunId(null)} />
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-800 p-8 text-center">
            <p className="max-w-sm text-sm text-neutral-400">You run the product for a few weeks. Every call moves users, stability and budget.</p>
            <button
              type="button"
              onClick={start}
              disabled={starting}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-yellow-400 px-5 text-sm font-semibold text-black transition-colors hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-200 disabled:opacity-60"
            >
              {starting ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              {judgment.bestScore != null ? "Play again" : "Start the case"}
            </button>
            {error && <ErrorBox message={error} />}
          </div>
        )}
      </div>
    </div>
  );
}

function CaseRun({ runId, onLeave }) {
  const { run, error, isBusy, decide } = useJudgmentRun(runId);

  if (!run) {
    return error ? (
      <ErrorBox message={error} />
    ) : (
      <div className="flex justify-center py-16 text-neutral-500">
        <Loader2 size={20} className="animate-spin" aria-label="Loading" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-neutral-500">{run.scenario.title}</p>
        {!run.debrief && (
          <button type="button" onClick={onLeave} className="inline-flex min-h-9 items-center gap-1.5 text-xs text-neutral-400 hover:text-white">
            <ArrowLeft size={13} aria-hidden="true" /> Leave · your run stays open
          </button>
        )}
      </div>
      {error && <ErrorBox message={error} />}
      <Meters meters={run.meters} start={run.scenario.start} />
      {run.debrief ? (
        <Debrief
          debrief={run.debrief}
          footer={
            <button
              type="button"
              onClick={onLeave}
              className="flex items-center justify-center gap-2 rounded-xl border border-neutral-800 px-4 py-3 text-sm font-medium text-neutral-200 hover:border-neutral-700"
            >
              <RotateCcw size={15} aria-hidden="true" /> Back to the case
            </button>
          }
        />
      ) : (
        run.event && (
          <DecisionCard
            key={run.event.id}
            event={run.event}
            step={run.step}
            total={run.scenario.decisions}
            isBusy={isBusy}
            onDecide={decide}
          />
        )
      )}
      <RunHistory history={run.history} />
    </div>
  );
}

const ErrorBox = ({ message }) => (
  <div role="alert" className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-900/60 bg-rose-950/30 px-4 py-3 text-sm text-rose-300">
    <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
    {message}
  </div>
);
