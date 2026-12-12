import { useCallback, useEffect, useState } from "react";
import { Check, RotateCcw, Shuffle } from "lucide-react";
import useCachedResource from "@/hooks/useCachedResource";
import { casesKey, chooseOption, fetchCases, startCase } from "@/features/system-map/casesApi";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, QUALITY } from "@/constants/projectMapCases";

function CaseList({ cases, busy, onStart }) {
  if (cases.length === 0) {
    return (
      <p className="mt-2 text-sm leading-relaxed text-neutral-400">
        No case fits your map yet. Add parts like a server and a database, and wire them together.
      </p>
    );
  }
  return (
    <>
      <p className="mt-1 text-sm leading-relaxed text-neutral-400">
        Something goes wrong in your system. You decide what to do, step by step, and see what a senior engineer would do.
      </p>
      <button type="button" className={`${BUTTON_PRIMARY} mt-3`} disabled={busy} onClick={() => onStart()}>
        <Shuffle size={15} aria-hidden="true" /> {busy ? "Starting…" : "Start a case"}
      </button>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {cases.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStart(c.id)}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-black/40 px-3 py-2 text-left text-sm text-neutral-200 transition-colors hover:border-neutral-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {c.title}
              {c.done && <Check size={15} className="shrink-0 text-emerald-400" aria-label="Done" />}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Outcome({ text }) {
  return <p className="mt-3 rounded-lg border-l-2 border-purple-400 bg-purple-500/10 px-3 py-2 text-sm leading-relaxed text-purple-100">{text}</p>;
}

function CaseStep({ run, busy, onChoose }) {
  const { current } = run;
  return (
    <div className="mt-2">
      <p className="text-xs text-neutral-400">
        {run.title} · Step {run.step} of {run.steps}
      </p>
      {run.outcome && <Outcome text={run.outcome} />}
      <h3 className="mt-4 text-sm font-semibold text-amber-300">{current.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-white">{current.body}</p>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-neutral-400">What do you do?</p>
      <ul className="mt-2 space-y-2">
        {current.options.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              disabled={busy}
              onClick={() => onChoose(o.id)}
              className="min-h-11 w-full cursor-pointer rounded-lg border border-neutral-700 bg-black/40 px-3 py-2 text-left text-sm text-neutral-200 transition-colors hover:border-purple-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {o.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DebriefStep({ step }) {
  const quality = QUALITY[step.quality];
  return (
    <li className="rounded-xl border border-neutral-800 bg-black/40 p-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-neutral-400">{step.title}</p>
        <span className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${quality.tone}`}>
          <span className={`size-2 rounded-full ${quality.dot}`} aria-hidden="true" />
          {quality.label}
        </span>
      </div>
      <p className="mt-1 text-sm text-white">You chose: {step.chose}</p>
      <p className="mt-2 text-sm leading-relaxed text-neutral-300">{step.senior}</p>
      {step.best.length > 0 && <p className="mt-2 text-sm text-emerald-300">Stronger: {step.best.join(" Or: ")}</p>}
      <p className="mt-2 text-xs text-neutral-400">
        <span className="font-semibold text-neutral-300">{step.principle.title}.</span> {step.principle.text}
      </p>
    </li>
  );
}

function CaseDebrief({ run, busy, onAgain, onBack }) {
  const { debrief } = run;
  return (
    <div className="mt-2" aria-live="polite">
      <p className="text-xs text-neutral-400">{run.title} · Finished</p>
      {run.outcome && <Outcome text={run.outcome} />}
      <p className="mt-4 text-sm font-semibold text-white">
        {debrief.strong} of {debrief.total} strong calls
      </p>
      <ol className="mt-3 space-y-3">
        {debrief.steps.map((step, i) => (
          <DebriefStep key={i} step={step} />
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={BUTTON_PRIMARY} disabled={busy} onClick={onAgain}>
          <Shuffle size={15} aria-hidden="true" /> Another case
        </button>
        <button type="button" className={BUTTON_SECONDARY} onClick={onBack}>
          <RotateCcw size={14} aria-hidden="true" /> All cases
        </button>
      </div>
    </div>
  );
}

export default function CasePanel({ mapId, active, onHighlight }) {
  const fetcher = useCallback(() => fetchCases(mapId), [mapId]);
  const list = useCachedResource(casesKey(mapId), fetcher, { enabled: active });
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const highlight = active ? (run?.current?.highlight ?? null) : null;
  useEffect(() => onHighlight(highlight), [highlight, onHighlight]);
  useEffect(() => () => onHighlight(null), [onHighlight]);

  const act = async (request) => {
    setBusy(true);
    setError(null);
    try {
      setRun(await request());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="cases-title" className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-300">Cases</p>
      <h2 id="cases-title" className="mt-1 text-base font-semibold text-white">
        What would you do?
      </h2>

      {!run && list.loading && <p className="mt-2 text-sm text-neutral-400">Finding cases for your map…</p>}
      {!run && list.data && <CaseList cases={list.data.cases} busy={busy} onStart={(caseId) => act(() => startCase(mapId, caseId))} />}
      {run?.current && <CaseStep run={run} busy={busy} onChoose={(optionId) => act(() => chooseOption(run.runId, optionId))} />}
      {run?.debrief && <CaseDebrief run={run} busy={busy} onAgain={() => act(() => startCase(mapId))} onBack={() => setRun(null)} />}

      {(error || (!run && list.error)) && (
        <p role="alert" className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error ?? list.error.message}
        </p>
      )}
    </section>
  );
}
