import { Link } from "react-router-dom";
import { Check, FlaskConical } from "lucide-react";
import { labHref } from "@/features/labs/content/manifest";
import { finishedTasks } from "@/features/labs/lib/labProgress";

/** The badge that takes a topic from theory to its own lab. */
export default function LabLink({ lesson }) {
  const { lab, state, short, title } = lesson;
  if (!lab)
    return (
      <span className="inline-flex min-h-8 items-center gap-1.5 text-xs text-neutral-500">
        <FlaskConical size={14} aria-hidden="true" /> Lab soon
      </span>
    );
  const total = lab.tasks.length;
  const done = finishedTasks(lab.trackId, lab.layerId, lab.slug).size;
  const complete = done >= total;
  // With the lesson read, its lab is the natural next step, so it stands out.
  let look = "border-neutral-700 text-neutral-200";
  if (complete) look = "border-emerald-500/30 text-emerald-300";
  else if (state === "done" || done > 0) look = "border-purple-500/60 bg-purple-500/10 text-purple-200";
  return (
    <Link
      to={labHref(lab)}
      aria-label={`Lab: ${short ?? title}. ${done} of ${total} tasks done`}
      // The ::before widens the tap area to 44px without making the pill bigger.
      className={`relative z-10 inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap tabular-nums transition-colors before:absolute before:-inset-1.5 hover:border-purple-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${look}`}
    >
      {complete ? <Check size={14} aria-hidden="true" /> : <FlaskConical size={14} aria-hidden="true" />}
      {done > 0 && !complete ? `Lab ${done} of ${total}` : "Lab"}
    </Link>
  );
}
