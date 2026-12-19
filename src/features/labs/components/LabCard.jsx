import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { labHref, lessonHref } from "@/features/labs/content/manifest";
import { finishedTasks } from "@/features/labs/lib/labProgress";
import { trackTitle } from "@/features/labs/rooms";
import StepDots from "./StepDots";

// One lab in a room or on the building page. Two ways out: into the lab, or
// back to the roadmap lesson it practices. The whole card opens the lab (stretched
// link: the lab link's ::after covers the card); "Read the lesson" sits above it.
export default function LabCard({ lab, highlight = null, square = false }) {
  // Tasks unlock in order (TaskStepper), so N finished means the first N.
  const done = finishedTasks(lab.trackId, lab.layerId, lab.slug).size;
  const corner = square ? "rounded-md" : "rounded-2xl";

  return (
    <article className={`group relative flex flex-col ${corner} border border-neutral-800 bg-neutral-950 p-5 transition-colors duration-150 hover:border-neutral-600`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-neutral-400">
          {trackTitle(lab.trackId)} · {lab.layerTitle}
        </p>
        {highlight && <span className="shrink-0 rounded-full bg-purple-600/20 px-2 py-0.5 text-[11px] text-purple-200">{highlight}</span>}
      </div>
      <h3 className="mt-1 text-base font-semibold leading-snug text-white">{lab.lessonTitle}</h3>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <StepDots tasks={lab.tasks} done={done} />
        <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
          <Clock size={12} aria-hidden="true" /> ~{lab.minutes} min
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <Link
          to={lessonHref(lab)}
          className="relative z-10 -ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-sm text-neutral-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400"
        >
          <BookOpen size={14} aria-hidden="true" /> Read the lesson
        </Link>
        <Link
          to={labHref(lab)}
          className={`inline-flex min-h-9 items-center gap-2 rounded-lg bg-purple-600 after:absolute after:inset-0 ${square ? "after:rounded-md" : "after:rounded-2xl"} px-4 text-sm font-medium text-white transition-colors hover:bg-purple-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300`}
        >
          Open the lab <ArrowRight size={14} aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none" />
        </Link>
      </div>
    </article>
  );
}
