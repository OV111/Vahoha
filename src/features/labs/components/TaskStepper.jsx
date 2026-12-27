import { useState } from "react";
import { Check, Lock } from "lucide-react";
import { TASK_TYPES } from "@/features/labs/taskTypes";

function StepCard({ id, task, type }) {
  return (
    <div
      id={id}
      role="tooltip"
      className="pointer-events-none absolute top-full right-0 z-30 mt-1 w-64 rounded-xl border border-neutral-700 bg-neutral-950 p-3.5 text-left shadow-xl shadow-black"
    >
      <p className="text-xs text-neutral-400">
        {type.label} · {type.verb}
      </p>
      <p className="mt-1 text-sm leading-snug font-medium text-white">{task.title}</p>
    </div>
  );
}

// The lab as a short mission: stations joined by a track that fills purple as
// tasks are done. Every station shows its task on hover, focus or tap. Later
// ones stay locked so the order (debug -> build -> review) is kept.
export default function TaskStepper({ tasks, current, done, onSelect }) {
  const [shown, setShown] = useState(null);

  return (
    <ol className="relative flex items-center md:static" aria-label="Lab tasks">
      {tasks.map((task, i) => {
        const type = TASK_TYPES[task.type];
        const isDone = done.has(task.id);
        const isCurrent = i === current;
        const reachable = isDone || isCurrent || (i > 0 && done.has(tasks[i - 1].id));
        const Icon = isDone ? Check : reachable ? type.Icon : Lock;

        const cardId = `lab-step-${task.id}`;

        return (
          <li key={task.id} className="flex items-center md:relative">
            {i > 0 && (
              <span aria-hidden="true" className="mx-1 h-0.5 w-6 overflow-hidden rounded-full bg-neutral-800 sm:w-12">
                <span
                  className="block h-full bg-purple-500 transition-[width] duration-300 motion-reduce:transition-none"
                  style={{ width: done.has(tasks[i - 1].id) ? "100%" : "0%" }}
                />
              </span>
            )}
            <button
              type="button"
              aria-disabled={!reachable}
              aria-describedby={shown === i ? cardId : undefined}
              onMouseEnter={() => setShown(i)}
              onMouseLeave={() => setShown(null)}
              onFocus={() => setShown(i)}
              onBlur={() => setShown(null)}
              onKeyDown={(e) => e.key === "Escape" && setShown(null)}
              onClick={() => {
                // A tap has no hover, so a locked step answers with its card.
                setShown(reachable ? null : i);
                if (reachable) onSelect(i);
              }}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Task ${i + 1}: ${type.label}. ${isDone ? "Done" : isCurrent ? "Current" : reachable ? "Open" : "Locked"}`}
              className="group flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400"
            >
              <span
                className={`flex size-8 items-center justify-center rounded-full border transition-colors duration-200 ${
                  isDone
                    ? "border-purple-500 bg-purple-600 text-white"
                    : isCurrent
                      ? `border-transparent bg-neutral-900 text-white ring-2 ${type.ring}`
                      : "border-neutral-700 bg-neutral-950 text-neutral-500 group-hover:border-neutral-500 group-hover:text-neutral-300"
                }`}
              >
                <Icon size={15} aria-hidden="true" />
              </span>
              <span
                className={`text-xs font-medium md:inline ${isCurrent ? "text-white" : isDone ? "hidden text-neutral-300" : "hidden text-neutral-500"}`}
              >
                {type.label}
              </span>
            </button>
            {shown === i && <StepCard id={cardId} task={task} type={type} />}
          </li>
        );
      })}
    </ol>
  );
}
