import { Bug, GitPullRequest, Sparkles, SquareKanban } from "lucide-react";

const KIND_ICON = { Bug, Feature: Sparkles, "Pull request": GitPullRequest, Backlog: SquareKanban };

const STATUS = [
  { label: "To do", className: "border-neutral-700 text-neutral-400" },
  { label: "In progress", className: "border-sky-500/40 text-sky-300" },
  { label: "In review", className: "border-amber-500/40 text-amber-300" },
  { label: "Done", className: "border-emerald-500/40 text-emerald-300" },
];

// The task as a card from a real board: key, kind, who filed it, and where it is.
// `progress` uses the same 0-3 scale as TaskBrief.
export default function TicketHeader({ ticket, progress = 0 }) {
  const Icon = KIND_ICON[ticket.kind] ?? Sparkles;
  const status = STATUS[Math.min(progress, 3)];

  return (
    <div className="relative mt-4 flex items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-950/80 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2 text-xs">
        <Icon size={14} className="shrink-0 text-neutral-400" aria-hidden="true" />
        <span className="font-mono font-semibold text-neutral-200">{ticket.key}</span>
        <span className="text-neutral-600" aria-hidden="true">·</span>
        <span className="text-neutral-400">{ticket.kind}</span>
        <span className="truncate text-neutral-500">· from {ticket.from}</span>
      </div>
      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${status.className}`}>{status.label}</span>
    </div>
  );
}
