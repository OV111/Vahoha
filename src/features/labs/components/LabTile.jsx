import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Clock } from "lucide-react";
import { labHref, lessonHref } from "@/features/labs/content/manifest";
import { finishedTasks } from "@/features/labs/lib/labProgress";
import StepBar from "./StepBar";

// One lab as a grid cell under its track and layer tabs. The whole tile opens
// the lab (stretched link on the title); "Read the lesson" sits above it. The
// full task titles live in the lab itself, so the grid stays calm.
export default function LabTile({ lab, number }) {
  // Tasks unlock in order (TaskStepper), so N finished means the first N.
  const done = finishedTasks(lab.trackId, lab.layerId, lab.slug).size;
  const complete = done >= lab.tasks.length;

  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-neutral-800 bg-neutral-950 p-5 transition-colors duration-150 hover:border-neutral-600">
      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span className="tabular-nums">{number}</span>
        {complete ? (
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <Check size={12} aria-hidden="true" /> Done
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <Clock size={12} aria-hidden="true" /> ~{lab.minutes} min
          </span>
        )}
      </div>

      <h3 className="mt-2 text-base font-semibold leading-snug text-white">
        <Link
          to={labHref(lab)}
          className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-400"
        >
          {lab.lessonTitle}
        </Link>
      </h3>

      <div className="mt-auto pt-5">
        <StepBar tasks={lab.tasks} done={done} />
        <div className="mt-2 flex items-center justify-between">
          <Link
            to={lessonHref(lab)}
            className="relative z-10 -ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm text-neutral-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-purple-400"
          >
            <BookOpen size={14} aria-hidden="true" /> Read the lesson
          </Link>
          <ArrowRight size={16} aria-hidden="true" className="text-neutral-500 transition duration-150 group-hover:translate-x-0.5 group-hover:text-white motion-reduce:transition-none" />
        </div>
      </div>
    </article>
  );
}
