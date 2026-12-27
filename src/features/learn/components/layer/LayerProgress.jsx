import { ShieldCheck } from "lucide-react";
import { finishedTasks } from "@/features/labs/lib/labProgress";

const SEGMENT = {
  done: "bg-emerald-400",
  next: "bg-purple-500",
  todo: "bg-white/15",
  soon: "border border-dashed border-neutral-700",
};

const plural = (count, noun) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** The layer as a short road: one segment per topic, with the test at the end. */
export default function LayerProgress({ rows, labs, test }) {
  if (rows.length === 0) return null;
  // Only ready topics count: one that isn't written yet can't be finished.
  const ready = rows.filter((l) => l.written);
  const done = ready.filter((l) => l.state === "done").length;
  const coming = rows.length - ready.length;
  const labsDone = labs.filter((l) => finishedTasks(l.trackId, l.layerId, l.slug).size >= l.tasks.length).length;
  const passed = test === "passed";
  const atTest = !passed && ready.length > 0 && done === ready.length;

  let flag = "border-neutral-700 text-neutral-400";
  if (passed) flag = "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
  else if (atTest) flag = "border-purple-500 bg-purple-500/15 text-purple-200";

  const facts = [
    ready.length > 0 && `${done} of ${plural(ready.length, "topic")}`,
    labs.length > 0 && `${labsDone} of ${plural(labs.length, "lab")}`,
    coming > 0 && `${coming} coming soon`,
  ].filter(Boolean);

  return (
    <div className="grid max-w-xl gap-2">
      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="flex min-w-0 flex-1 gap-1">
          {rows.map((l) => (
            <span
              key={l.slug}
              title={l.short ?? l.title}
              className={`h-2 min-w-0 flex-1 rounded-full ${SEGMENT[l.written ? l.state : "soon"]}`}
            />
          ))}
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${flag}`}>
          <ShieldCheck size={14} /> {passed ? "Passed" : "Test"}
        </span>
      </div>
      <p className="text-[13px] tabular-nums text-neutral-400">{facts.join(" · ")}</p>
    </div>
  );
}
