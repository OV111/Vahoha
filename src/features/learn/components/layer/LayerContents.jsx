import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import LabLink from "@/features/learn/components/LabLink";

/** The whole block opens the lesson; the badge opens the lab of this same topic. */
function TopicBlock({ lesson, about, resuming }) {
  const { title, short, href, state, written, minutes } = lesson;
  const name = short ?? title;
  const current = state === "next";
  return (
    <li
      className={`group relative grid content-start gap-2 rounded-2xl border p-5 transition-colors ${
        current
          ? "border-purple-500/40 bg-purple-500/15 hover:bg-purple-500/20"
          : "border-neutral-800 bg-neutral-950 hover:border-neutral-600"
      }`}
    >
      <div className="grid min-h-8 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
        <h3 className={`text-base leading-snug font-semibold ${written ? "text-white" : "text-neutral-400"}`}>
          <Link
            to={href}
            title={title}
            aria-label={`${name}. ${state === "done" ? "Done" : written ? `${minutes} minutes` : "Coming soon"}`}
            className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-purple-400"
          >
            {name}
          </Link>
        </h3>
        <span className="flex items-center gap-3 text-xs tabular-nums text-neutral-400">
          {state === "done" ? (
            <Check size={16} strokeWidth={2.5} className="text-emerald-400" aria-hidden="true" />
          ) : (
            <span>{written ? `${minutes} min` : "Soon"}</span>
          )}
          <LabLink lesson={lesson} />
        </span>
      </div>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <p className="line-clamp-3 max-w-[60ch] text-[13px] leading-relaxed text-pretty text-neutral-400">{about}</p>
        {current && (
          <span className="grid min-h-8 place-items-center justify-self-end rounded-lg bg-purple-600 px-4 text-xs font-semibold text-white transition-colors group-hover:bg-purple-500">
            {resuming ? "Continue" : "Start"}
          </span>
        )}
      </div>
    </li>
  );
}

/** The layer's topics in teaching order, one block each. */
export default function LayerContents({ lessons, resuming }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2">
      {lessons.map((lesson, i) => (
        <TopicBlock
          key={lesson.slug}
          lesson={lesson}
          resuming={resuming}
          // Topics split from one story share its mystery: tell it once, then say what the topic is about.
          about={lessons.slice(0, i).some((l) => l.mystery === lesson.mystery) ? lesson.description : lesson.mystery}
        />
      ))}
    </ol>
  );
}
