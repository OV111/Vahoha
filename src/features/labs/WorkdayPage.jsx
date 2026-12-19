import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, FlaskConical } from "lucide-react";
import TaskStepper from "./components/TaskStepper";
import TaskBrief from "./components/TaskBrief";
import RefineCard from "./components/RefineCard";
import TriageBoard from "./components/TriageBoard";
import { TaskComplete } from "./components/NameItCard";
import { roomById, roomOfTrack } from "./rooms";
import { ticketFor, workdayFor } from "./preview/workdayPreview";

const BOARDS = { refine: RefineCard, triage: TriageBoard };

// /labs/workday/:trackId/:layerId — the ticket side of a layer's practice:
// refine a vague ticket, then triage the week's backlog. UI preview: nothing is saved.
export default function WorkdayPage() {
  const { trackId, layerId } = useParams();
  const day = workdayFor(layerId);
  const room = roomById(roomOfTrack(trackId));
  const backHref = `/labs/${room?.id ?? ""}?track=${trackId}&layer=${layerId}`;
  const [current, setCurrent] = useState(0);
  const [done, setDone] = useState(() => new Set());

  if (!day) {
    return (
      <section className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="text-xl font-semibold text-white">No workday for this layer yet</h1>
        <Link to={backHref} className="mt-6 inline-flex min-h-11 items-center gap-2 text-purple-300 hover:text-purple-200">
          <ArrowLeft size={14} aria-hidden="true" /> Back to the labs
        </Link>
      </section>
    );
  }

  const { tasks } = day;
  const task = tasks[current];
  const finish = (id) => setDone((s) => new Set(s).add(id));

  return (
    <div className="flex flex-col bg-black text-neutral-100 lg:h-[calc(100dvh-var(--navbar-h,48px))]">
      <header className="border-b border-neutral-800 bg-black">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <Link
            to={backHref}
            aria-label="Back to the labs"
            className="flex size-11 items-center justify-center rounded-xl border border-neutral-800 text-neutral-300 transition-colors hover:border-neutral-600 hover:text-white focus-visible:outline-2 focus-visible:outline-purple-400"
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
          <div className="min-w-0 flex-1">
            <nav aria-label="Lab location" className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest">
              <Link to="/labs" className="inline-flex items-center gap-1.5 text-purple-400 hover:text-purple-300">
                <FlaskConical size={12} aria-hidden="true" /> Labs
              </Link>
              {room && (
                <>
                  <span className="text-neutral-600" aria-hidden="true">›</span>
                  <Link to={`/labs/${room.id}`} className={`${room.accent.text} hover:underline`}>
                    {room.title}
                  </Link>
                </>
              )}
              <span className="text-neutral-500">· ~{day.minutes} min</span>
              <span className="rounded-full border border-neutral-700 px-1.5 text-[10px] tracking-normal text-neutral-400 normal-case">Preview</span>
            </nav>
            <p className="text-sm font-medium leading-snug text-white">Workday · {day.title}</p>
          </div>
          <TaskStepper tasks={tasks} current={current} done={done} onSelect={setCurrent} />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(340px,420px)_1fr]">
        <aside className="overflow-y-auto border-b border-neutral-800 px-5 py-6 lg:border-r lg:border-b-0">
          <TaskBrief
            task={task}
            index={current}
            total={tasks.length}
            progress={done.has(task.id) ? 3 : 1}
            ticket={ticketFor(trackId, layerId, current, task)}
          />
          {done.has(task.id) && (
            <div className="mt-6">
              <TaskComplete
                isLast={current === tasks.length - 1}
                onNext={() => setCurrent((c) => Math.min(c + 1, tasks.length - 1))}
                backHref={backHref}
                doneTitle="Workday done. You refined a ticket and planned the week."
                backLabel="Back to the labs"
              />
            </div>
          )}
        </aside>

        <main className="min-h-[560px] lg:min-h-0 lg:overflow-y-auto">
          {/* Every board stays mounted, so going back to a task keeps what the learner did. */}
          {tasks.map((t, i) => {
            const Board = BOARDS[t.type];
            return (
              <div key={t.id} hidden={i !== current}>
                <Board task={t} onDone={() => finish(t.id)} />
              </div>
            );
          })}
        </main>
      </div>
    </div>
  );
}
