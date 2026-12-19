import { useState } from "react";
import { Check, X, Tag } from "lucide-react";

const MIN_QUESTION = 10;

// "Refine the ticket": the vague ticket as the PM wrote it, the gaps to pick,
// and the one question the learner would send back before building.
export default function RefineCard({ task, onDone }) {
  const [picked, setPicked] = useState(() => new Set());
  const [question, setQuestion] = useState("");
  const [checked, setChecked] = useState(false);

  const toggle = (id) =>
    setPicked((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const missed = task.options.filter((o) => o.missing && !picked.has(o.id)).length;
  const noise = task.options.filter((o) => !o.missing && picked.has(o.id)).length;
  const passed = missed === 0 && noise === 0 && question.trim().length >= MIN_QUESTION;

  const check = () => {
    setChecked(true);
    if (passed) onDone();
  };

  return (
    <div className="flex flex-col gap-6 p-5 lg:p-8">
      <article className="rounded-xl border border-neutral-800 bg-neutral-950">
        <header className="flex items-center justify-between border-b border-neutral-800 px-4 py-2.5 text-xs">
          <span className="font-mono font-semibold text-neutral-300">{task.ticket.key}</span>
          <span className="rounded-full border border-neutral-700 px-2 py-0.5 text-neutral-400">Backlog · unrefined</span>
        </header>
        <div className="px-4 py-4">
          <h2 className="text-lg font-semibold text-white">{task.vague.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-300">{task.vague.body}</p>
          <div className="mt-3 flex gap-2">
            {task.vague.labels.map((l) => (
              <span key={l} className="inline-flex items-center gap-1 rounded-md bg-neutral-900 px-2 py-0.5 text-[11px] text-neutral-400">
                <Tag size={10} aria-hidden="true" /> {l}
              </span>
            ))}
          </div>
          <p className="mt-4 text-[11px] uppercase tracking-wider text-neutral-600">Acceptance criteria</p>
          <p className="mt-1 text-sm italic text-neutral-500">None yet.</p>
        </div>
      </article>

      <fieldset>
        <legend className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">What's missing? Pick every real gap</legend>
        <ul className="mt-3 space-y-2">
          {task.options.map((o) => {
            const on = picked.has(o.id);
            const right = checked && on === o.missing;
            const wrong = checked && on !== o.missing;
            return (
              <li key={o.id}>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors duration-150 ${
                    wrong ? "border-rose-500/50 bg-rose-500/5" : right && on ? "border-emerald-500/40 bg-emerald-500/5" : on ? "border-teal-500/50 bg-teal-500/5" : "border-neutral-800 hover:border-neutral-600"
                  }`}
                >
                  <input type="checkbox" checked={on} onChange={() => { toggle(o.id); setChecked(false); }} className="mt-1 size-4 accent-teal-500" />
                  <span className="flex-1 text-sm text-neutral-200">
                    {o.label}
                    {checked && (on || o.missing) && <span className={`mt-1 block text-xs ${wrong ? "text-rose-300" : "text-neutral-400"}`}>{o.note}</span>}
                  </span>
                  {checked && (wrong ? <X size={16} className="mt-0.5 text-rose-400" aria-label="Wrong" /> : on ? <Check size={16} className="mt-0.5 text-emerald-400" aria-label="Right" /> : null)}
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <label className="block">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Your question to the PM</span>
        <textarea
          value={question}
          onChange={(e) => { setQuestion(e.target.value); setChecked(false); }}
          rows={3}
          placeholder="Ana, before I start: …"
          className="mt-2 w-full resize-y rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-teal-500/60 focus:outline-none"
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={check}
          className="inline-flex min-h-11 items-center rounded-lg bg-purple-600 px-5 text-sm font-medium text-white transition-colors hover:bg-purple-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400"
        >
          Send back to the PM
        </button>
        {checked && (
          <p role="status" className={`text-sm ${passed ? "text-emerald-300" : "text-amber-300"}`}>
            {passed
              ? "Ticket is ready to build. That question saves a week of the wrong feature."
              : question.trim().length < MIN_QUESTION
                ? "Write the one question you'd actually send."
                : `${missed ? `${missed} gap${missed > 1 ? "s" : ""} still open` : ""}${missed && noise ? " · " : ""}${noise ? `${noise} isn't a ticket question` : ""}.`}
          </p>
        )}
      </div>
    </div>
  );
}
