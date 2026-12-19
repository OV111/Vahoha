import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";

const MIN_REASON = 10;
const KIND_STYLE = {
  Bug: "text-amber-300 border-amber-500/40",
  Feature: "text-sky-300 border-sky-500/40",
  Chore: "text-neutral-300 border-neutral-600",
};

// "Triage the backlog": order the tickets with up/down buttons (keyboard-friendly,
// no drag library), give a reason, then see where each one should have gone.
export default function TriageBoard({ task, onDone }) {
  // Start sorted by id, not by rank: content lists tickets in the right order, and the learner must not get it for free.
  const [order, setOrder] = useState(() => task.items.map((i) => i.id).sort());
  const [reason, setReason] = useState("");
  const [checked, setChecked] = useState(false);
  const byId = Object.fromEntries(task.items.map((i) => [i.id, i]));

  const move = (from, to) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    setOrder(next);
    setChecked(false);
  };

  const inPlace = order.filter((id, i) => byId[id].rank === i + 1).length;
  // The top two carry the risk; the rest is taste.
  const passed = byId[order[0]].rank === 1 && byId[order[1]].rank === 2 && reason.trim().length >= MIN_REASON;

  const check = () => {
    setChecked(true);
    if (passed) onDone();
  };

  return (
    <div className="flex flex-col gap-6 p-5 lg:p-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">This week · top goes first</p>
        <ol className="mt-3 space-y-2">
          {order.map((id, i) => {
            const item = byId[id];
            const right = item.rank === i + 1;
            return (
              <li
                key={id}
                className={`flex items-start gap-3 rounded-xl border bg-neutral-950 px-3 py-3 transition-colors duration-150 ${
                  checked ? (right ? "border-emerald-500/40" : "border-neutral-700") : "border-neutral-800"
                }`}
              >
                <span className="mt-1 w-5 text-center text-sm font-semibold tabular-nums text-neutral-500">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-neutral-400">{item.key}</span>
                    <span className={`rounded-full border px-1.5 py-px text-[10px] font-medium ${KIND_STYLE[item.kind]}`}>{item.kind}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-white">{item.title}</p>
                  <p className="text-xs text-neutral-500">{item.meta}</p>
                  {checked && (
                    <p className={`mt-2 text-xs ${right ? "text-emerald-300" : "text-neutral-400"}`}>
                      {right ? "" : `A senior puts this #${item.rank}. `}
                      {item.note}
                    </p>
                  )}
                </div>
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => move(i, i - 1)}
                    disabled={i === 0}
                    aria-label={`Move ${item.key} up`}
                    className="flex size-8 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-800 hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, i + 1)}
                    disabled={i === order.length - 1}
                    aria-label={`Move ${item.key} down`}
                    className="flex size-8 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-800 hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown size={15} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Why does #1 go first?</span>
        <textarea
          value={reason}
          onChange={(e) => { setReason(e.target.value); setChecked(false); }}
          rows={3}
          placeholder="Because …"
          className="mt-2 w-full resize-y rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-indigo-500/60 focus:outline-none"
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={check}
          className="inline-flex min-h-11 items-center rounded-lg bg-purple-600 px-5 text-sm font-medium text-white transition-colors hover:bg-purple-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400"
        >
          Lock the plan
        </button>
        {checked && (
          <p role="status" className={`text-sm ${passed ? "text-emerald-300" : "text-amber-300"}`}>
            {passed
              ? `Plan locked. ${inPlace} of ${order.length} where a senior would put them.`
              : reason.trim().length < MIN_REASON
                ? "Say why #1 goes first."
                : "The top of the list isn't right yet. What hurts users or money today?"}
          </p>
        )}
      </div>
    </div>
  );
}
