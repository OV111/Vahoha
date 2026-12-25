import { BookOpen, Bot, Briefcase, ClipboardCheck, Library, Lock, LockOpen, Map as MapIcon, Mic, Trophy } from "lucide-react";

// Every icon takes `active` so Step can pass it blindly. They are module-level
// components, not JSX elements, so Step's memo is not defeated on each render.

const staticIcon = (Icon) => {
  const StaticIcon = () => <Icon size={28} aria-hidden="true" />;
  return StaticIcon;
};
export const MapNode = staticIcon(MapIcon);
export const StudyNode = staticIcon(BookOpen);
export const LibraryNode = staticIcon(Library);
export const VoiceNode = staticIcon(Mic);
export const VoiceExamNode = staticIcon(ClipboardCheck);
export const MentorNode = staticIcon(Bot);
export const SeenNode = staticIcon(Briefcase);

const SVG_PROPS = {
  width: 28,
  height: 28,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  overflow: "visible",
  "aria-hidden": true,
};

// The lucide `</>` drawn by hand so its parts can move: the brackets split apart and
// the slash blinks out, then it closes again. "Practice, then pass."
export function SplitCode({ active }) {
  return (
    <svg {...SVG_PROPS}>
      <path d="m6 8-4 4 4 4" className={active ? "hiw-split-l" : undefined} />
      <path d="m18 16 4-4-4-4" className={active ? "hiw-split-r" : undefined} />
      <path d="m14.5 4-5 16" className={active ? "hiw-split-slash" : undefined} />
    </svg>
  );
}

// The lucide `users` icon: the second person slides in, so the node "joins a team".
export function JoinTeam({ active }) {
  return (
    <svg {...SVG_PROPS}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <g className={`transition-[opacity,transform] duration-500 ${active ? "translate-x-0 opacity-100" : "translate-x-1.5 opacity-0"}`}>
        <path d="M16 3.128a4 4 0 0 1 0 7.744" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      </g>
    </svg>
  );
}

export function TrophyPop({ active }) {
  return (
    <span className={`flex ${active ? "hiw-pop" : ""}`}>
      <Trophy size={28} aria-hidden="true" />
    </span>
  );
}

export const ExamLock = ({ active }) =>
  active ? <LockOpen size={28} aria-hidden="true" /> : <Lock size={28} aria-hidden="true" />;
