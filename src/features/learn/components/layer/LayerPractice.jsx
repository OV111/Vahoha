import { Link } from "react-router-dom";
import { Code2, FlaskConical } from "lucide-react";
import { labHref } from "@/features/labs/content/manifest";
import { finishedTasks } from "@/features/labs/lib/labProgress";

const CARD = "grid content-start gap-3 rounded-2xl border border-neutral-800 bg-neutral-950 p-5";

function CardTitle({ Icon, title, aside }) {
  return (
    <div className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-3">
      <Icon size={18} className="text-neutral-400" aria-hidden="true" />
      <h3 className="text-base font-semibold leading-snug text-white">{title}</h3>
      {aside && <span className="text-xs tabular-nums text-neutral-400">{aside}</span>}
    </div>
  );
}

function Labs({ labs }) {
  if (labs.length === 0)
    return (
      <div className={CARD}>
        <CardTitle Icon={FlaskConical} title="Labs" />
        <p className="text-[13px] leading-relaxed text-neutral-300">
          Fix broken code, write your own, and review what an AI wrote.
        </p>
        <p className="grid min-h-11 place-items-center rounded-xl border border-dashed border-neutral-800 px-4 text-[13px] text-neutral-400">
          Coming soon
        </p>
      </div>
    );

  const isDone = (lab) => finishedTasks(lab.trackId, lab.layerId, lab.slug).size >= lab.tasks.length;
  const next = labs.find((lab) => !isDone(lab));
  return (
    <div className={CARD}>
      <CardTitle Icon={FlaskConical} title="Labs" aside={`${labs.filter(isDone).length} of ${labs.length} done`} />
      <p className="text-[13px] leading-relaxed text-neutral-300">
        {next ? `Next lab: ${next.lessonTitle}, ${next.minutes} min.` : "You finished every lab in this layer."}
      </p>
      {next && (
        <Link to={labHref(next)} className="grid min-h-11 w-fit items-center text-[13px] font-medium text-purple-400 hover:text-purple-300">
          Open lab
        </Link>
      )}
    </div>
  );
}

/** Hands-on work for the layer: its labs and the project to build. */
export default function LayerPractice({ labs, challenge, challengesHref }) {
  return (
    <section aria-labelledby="practice-title" className="grid gap-4">
      <h2 id="practice-title" className="text-lg font-semibold text-white">Practice</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Labs labs={labs} />
        <div className={CARD}>
          <CardTitle Icon={Code2} title="Build" />
          <p className="max-w-[65ch] text-[13px] leading-relaxed text-neutral-300">{challenge}</p>
          <Link to={challengesHref} className="grid min-h-11 w-fit items-center text-[13px] font-medium text-purple-400 hover:text-purple-300">
            Practice challenges
          </Link>
        </div>
      </div>
    </section>
  );
}
