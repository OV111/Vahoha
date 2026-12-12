import { TASK_TYPES } from "@/features/labs/taskTypes";

// A lab's steps as one segmented bar: one segment per task in its type color,
// faint until done. Used in grids, where the step names appear once in a legend
// (TrackLabs) instead of on every tile.
export default function StepBar({ tasks, done }) {
  return (
    <div className="flex items-center gap-3">
      <ol className="flex flex-1 gap-1.5" aria-label={`${done} of ${tasks.length} steps finished`}>
        {tasks.map((task, i) => {
          const t = TASK_TYPES[task.type];
          return (
            <li
              key={task.title}
              title={`${t.short}: ${task.title}`}
              className={`h-1 flex-1 -skew-x-[30deg] transition-colors duration-300 ${i < done ? t.dot : t.track}`}
            />
          );
        })}
      </ol>
      <span className="text-[11px] tabular-nums text-neutral-500">
        {done}/{tasks.length}
      </span>
    </div>
  );
}
