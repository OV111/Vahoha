import { TASK_TYPES } from "@/features/labs/taskTypes";

// A lab's steps as small colored dots: filled once done, hollow until then.
// The full task title is in the tooltip; the lab itself shows the rest.
export default function StepDots({ tasks, done }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Steps">
      {tasks.map((task, i) => {
        const t = TASK_TYPES[task.type];
        const finished = i < done;
        return (
          <li key={task.title} title={task.title} className="inline-flex items-center gap-1.5 text-xs text-neutral-400">
            <span aria-hidden="true" className={`size-2 rounded-full ${finished ? t.dot : `ring-1 ring-inset ${t.ring}`}`} />
            {t.short}
            {finished && <span className="sr-only">(done)</span>}
          </li>
        );
      })}
    </ul>
  );
}
