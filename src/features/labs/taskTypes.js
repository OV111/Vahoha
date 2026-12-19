import { Wrench, PenLine, ScanSearch, ClipboardList, ListOrdered } from "lucide-react";

// Each task type has its own accent so a learner always knows which mode they
// are in. Purple stays the brand thread (stepper, primary actions); these
// colors only mark the task type. Classes are written out in full so
// Tailwind can see them.
export const TASK_TYPES = {
  fix: {
    label: "Debug",
    short: "Debug",
    verb: "Why doesn't it work?",
    Icon: Wrench,
    chip: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    ring: "ring-amber-400/60",
    dot: "bg-amber-400",
    // An unfinished step on the lab tiles' step bar.
    track: "bg-amber-400/20",
    glow: "from-amber-500/10",
  },
  write: {
    label: "Build",
    short: "Build",
    verb: "Write it yourself",
    Icon: PenLine,
    chip: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    ring: "ring-sky-400/60",
    dot: "bg-sky-400",
    track: "bg-sky-400/20",
    glow: "from-sky-500/10",
  },
  review: {
    label: "Review AI code",
    short: "Review",
    verb: "Is it production-ready?",
    Icon: ScanSearch,
    chip: "border-rose-500/40 bg-rose-500/10 text-rose-300",
    ring: "ring-rose-400/60",
    dot: "bg-rose-400",
    track: "bg-rose-400/20",
    glow: "from-rose-500/10",
  },
  refine: {
    label: "Refine the ticket",
    short: "Refine",
    verb: "What's missing before you build?",
    Icon: ClipboardList,
    chip: "border-teal-500/40 bg-teal-500/10 text-teal-300",
    ring: "ring-teal-400/60",
    dot: "bg-teal-400",
    track: "bg-teal-400/20",
    glow: "from-teal-500/10",
  },
  triage: {
    label: "Triage the backlog",
    short: "Triage",
    verb: "What goes first, and why?",
    Icon: ListOrdered,
    chip: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
    ring: "ring-indigo-400/60",
    dot: "bg-indigo-400",
    track: "bg-indigo-400/20",
    glow: "from-indigo-500/10",
  },
};
