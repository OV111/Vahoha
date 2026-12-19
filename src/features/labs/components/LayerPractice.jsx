import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, Clock, Code2, Flame, Scale, Users } from "lucide-react";
import { TASK_TYPES } from "@/features/labs/taskTypes";
import JudgmentPlayer from "./JudgmentPlayer";
import { finishedTasks } from "@/features/labs/lib/labProgress";
import { PRACTICE_KINDS, judgmentCaseFor, ticketsFor, workdayFor } from "@/features/labs/preview/workdayPreview";

// A layer's practice comes in four kinds. The switcher shows all four at once,
// so a learner sees the judgment case and real tickets without scrolling past
// ten code labs. Workday, judgment and tickets are UI preview (preview/workdayPreview).

const KIND_STYLE = {
  code: { Icon: Code2, title: "Code labs", icon: "bg-purple-500/10 text-purple-300", on: "border-purple-400/60 bg-purple-500/[0.06]" },
  workday: { Icon: Briefcase, title: "Workday", icon: "bg-teal-500/10 text-teal-300", on: "border-teal-400/60 bg-teal-500/[0.06]" },
  judgment: { Icon: Scale, title: "Judgment case", icon: "bg-yellow-500/10 text-yellow-300", on: "border-yellow-400/60 bg-yellow-500/[0.06]" },
  tickets: { Icon: Flame, title: "Real tickets", icon: "bg-orange-500/10 text-orange-300", on: "border-orange-400/60 bg-orange-500/[0.06]" },
};

const summaryOf = (kind, { labs, layerId }) => {
  if (kind === "code") {
    const done = labs.filter((l) => finishedTasks(l.trackId, l.layerId, l.slug).size >= l.tasks.length).length;
    return { line: `${done} of ${labs.length} done`, ready: true };
  }
  if (kind === "workday") {
    const day = workdayFor(layerId);
    return day ? { line: `${day.tasks.length} tickets · ~${day.minutes} min`, ready: true } : { line: "Not yet for this layer", ready: false };
  }
  if (kind === "judgment") {
    const c = judgmentCaseFor(layerId);
    if (!c) return { line: "Not yet for this layer", ready: false };
    return { line: `${c.decisions} decisions${c.bestScore != null ? ` · best ${c.bestScore}` : ` · ~${c.minutes} min`}`, ready: true };
  }
  const open = ticketsFor(layerId).length;
  return { line: open ? `${open} open from teams` : "None open right now", ready: open > 0 };
};

export function PracticeSwitcher({ labs, layerId, active, hrefOf }) {
  return (
    <div role="tablist" aria-label="Practice in this layer" className="mt-6 grid grid-cols-2 gap-2 lg:grid-cols-4">
      {PRACTICE_KINDS.map((kind) => {
        const style = KIND_STYLE[kind];
        const { line, ready } = summaryOf(kind, { labs, layerId });
        const on = kind === active;
        return (
          <Link
            key={kind}
            to={hrefOf(kind)}
            replace
            preventScrollReset
            role="tab"
            aria-selected={on}
            className={`flex min-h-16 items-center gap-3 rounded-xl border px-3 py-3 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${
              on ? style.on : "border-neutral-800 bg-neutral-950 hover:border-neutral-600"
            } ${ready || on ? "" : "opacity-60"}`}
          >
            <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${style.icon}`}>
              <style.Icon size={17} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className={`block text-sm font-semibold ${on ? "text-white" : "text-neutral-200"}`}>{style.title}</span>
              <span className="block truncate text-xs text-neutral-500">{line}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

const Empty = ({ children }) => (
  <p className="mt-6 rounded-2xl border border-dashed border-neutral-800 px-5 py-6 text-sm text-neutral-500">{children}</p>
);

export function PracticePanel({ kind, trackId, layerId }) {
  if (kind === "workday") return <WorkdayPanel trackId={trackId} layerId={layerId} />;
  if (kind === "judgment") return <JudgmentPanel layerId={layerId} />;
  return <TicketsPanel layerId={layerId} />;
}

function WorkdayPanel({ trackId, layerId }) {
  const day = workdayFor(layerId);
  if (!day) return <Empty>No workday for this layer yet. Its tickets are written after the code labs.</Empty>;

  return (
    <Link
      to={`/labs/workday/${trackId}/${layerId}`}
      className="group mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-5 transition-colors duration-150 hover:border-neutral-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-white">{day.title}</span>
        <span className="mt-0.5 block text-sm text-neutral-400">Refine a vague ticket before anyone builds it, then plan the week&rsquo;s backlog.</span>
        <span className="mt-3 flex flex-wrap items-center gap-2">
          {day.tasks.map((t) => {
            const type = TASK_TYPES[t.type];
            return (
              <span key={t.id} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${type.chip}`}>
                <type.Icon size={11} aria-hidden="true" /> {type.short}
              </span>
            );
          })}
          <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
            <Clock size={12} aria-hidden="true" /> ~{day.minutes} min
          </span>
        </span>
      </span>
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-200">
        Start the day <ArrowRight size={15} aria-hidden="true" className="transition duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
      </span>
    </Link>
  );
}

function JudgmentPanel({ layerId }) {
  const c = judgmentCaseFor(layerId);
  if (!c) return <Empty>No judgment case for this layer yet.</Empty>;
  // Keyed by layer: switching layers drops the previous layer's run view.
  return <JudgmentPlayer key={layerId} judgment={c} />;
}

function TicketsPanel({ layerId }) {
  const tickets = ticketsFor(layerId);
  if (!tickets.length) return <Empty>No open tickets for this layer right now. When a team opens one that needs these skills, it shows here.</Empty>;

  return (
    <>
      <p className="mt-6 text-xs text-neutral-500">From Build Teams · public projects · a merged PR becomes proof on your profile</p>
      <ul className="mt-2 divide-y divide-neutral-800 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950">
        {tickets.map((t) => (
          <li key={t.id}>
            <Link
              to={`/team/${t.team.id}/ticket/${t.key}`}
              className="group flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors duration-150 hover:bg-neutral-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-purple-400"
            >
              <span className="font-mono text-xs text-neutral-400">{t.key}</span>
              <span className="min-w-0 flex-1 text-sm font-medium text-white">{t.title}</span>
              <span className="flex items-center gap-3 text-xs text-neutral-500">
                <span className="rounded border border-neutral-700 px-1.5 font-semibold text-neutral-300">{t.size}</span>
                <span className="inline-flex items-center gap-1">
                  <Users size={12} aria-hidden="true" /> {t.team.name}
                </span>
                <span>
                  {t.submissions.length} submission{t.submissions.length === 1 ? "" : "s"} · open {t.openedDays}d
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-neutral-300 group-hover:text-white">
                  Take it <ArrowRight size={13} aria-hidden="true" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
