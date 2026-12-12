import { DOWN, OVERLOADED, SLOW } from "@shared/projectMapCases";

export const CASE_STATUS = {
  [DOWN]: { tone: "bad", text: "Down" },
  [SLOW]: { tone: "warn", text: "Slow" },
  [OVERLOADED]: { tone: "warn", text: "Overloaded" },
};

export const QUALITY = {
  strong: { label: "Strong call", tone: "text-emerald-300", dot: "bg-emerald-400" },
  okay: { label: "Defensible", tone: "text-amber-300", dot: "bg-amber-400" },
  weak: { label: "Weak call", tone: "text-red-300", dot: "bg-red-400" },
};

export const PRACTICE_TABS = [
  { id: "explain", label: "Explain it" },
  { id: "cases", label: "Handle a case" },
];

export const BUTTON_PRIMARY =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 text-sm font-medium text-white transition-colors hover:bg-purple-500 focus-visible:outline-2 focus-visible:outline-purple-400 disabled:cursor-not-allowed disabled:bg-neutral-800 disabled:text-neutral-500";
export const BUTTON_SECONDARY =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-neutral-700 px-3 text-sm text-neutral-200 transition-colors hover:border-neutral-500 hover:text-white focus-visible:outline-2 focus-visible:outline-purple-400 disabled:cursor-not-allowed disabled:opacity-50";
