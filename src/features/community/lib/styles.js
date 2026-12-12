export const CARD = "rounded-2xl border border-white/10 bg-[#0b0b0d] p-6 sm:p-8";

export const TILE =
  "group flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 transition-colors hover:border-white/20 hover:bg-white/[0.06]";

export const BUTTON =
  "inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-neutral-200 disabled:opacity-60";

export const GHOST_BUTTON =
  "inline-flex items-center gap-2 rounded-full border border-white/15 bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:border-white/25 hover:bg-neutral-800 disabled:opacity-60";

export const chipClass = (active) =>
  `shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
    active
      ? "border-white bg-white text-black"
      : "border-neutral-800 text-neutral-400 hover:border-neutral-700 hover:text-white"
  }`;
