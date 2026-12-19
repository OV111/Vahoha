import { Bug, CalendarClock, Flame, GitPullRequest, MessageSquare, Sparkles, Wrench } from "lucide-react";
import { TICKET_KINDS, ticketExtrasFor } from "@/features/teams/mocks/ticketMocks";

const KIND_ICON = { bug: Bug, feature: Sparkles, chore: Wrench };
const KIND_COLOR = { bug: "var(--t-red)", feature: "var(--t-accent)", chore: "var(--t-fog)" };

const formatDue = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

const isOverdue = (task) =>
  task.dueAt && task.status !== "done" && new Date(task.dueAt) < new Date();

export default function TaskCard({ task, trackId, assigneeLogin, draggable, onOpen, onDragStart }) {
  const { kind, openToLearners, submissions } = ticketExtrasFor(task, trackId);
  const KindIcon = KIND_ICON[kind];

  return (
    <button
      type="button"
      className="t-task"
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", String(task.key));
        e.dataTransfer.effectAllowed = "move";
        onDragStart?.(task);
      }}
      onClick={() => onOpen(task)}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <KindIcon size={13} style={{ color: KIND_COLOR[kind] }} aria-label={TICKET_KINDS[kind]} />
          <span className="t-mono t-caption">{task.ref}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          {openToLearners && (
            <span className="inline-flex items-center gap-0.5 t-caption" style={{ color: "#fb923c" }} title="Open to learners">
              <Flame size={12} aria-hidden="true" />
              {submissions.length > 0 && <span className="t-mono">{submissions.length}</span>}
              <span className="sr-only">Open to learners</span>
            </span>
          )}
          <span className="t-badge t-mono">{task.size}</span>
        </span>
      </span>
      <span className="text-sm text-[var(--t-paper)]">{task.title}</span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 t-caption">
        <span className="t-mono">{assigneeLogin ? `@${assigneeLogin}` : "Unassigned"}</span>
        {task.area && <span>{task.area}</span>}
        {task.dueAt && (
          <span
            className={`inline-flex items-center gap-1 ${isOverdue(task) ? "text-[var(--t-red)]" : ""}`}
          >
            <CalendarClock size={12} aria-hidden="true" />
            {formatDue(task.dueAt)}
            {isOverdue(task) && <span className="sr-only">(overdue)</span>}
          </span>
        )}
        {task.commentCount > 0 && (
          <span className="inline-flex items-center gap-1">
            <MessageSquare size={12} aria-hidden="true" />
            {task.commentCount}
            <span className="sr-only">comments</span>
          </span>
        )}
        {task.pr && (
          <span className="inline-flex items-center gap-1 t-mono">
            <GitPullRequest size={12} aria-hidden="true" />#{task.pr.number}
          </span>
        )}
      </span>
    </button>
  );
}
