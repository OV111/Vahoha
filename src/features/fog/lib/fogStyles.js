import { FADE_AFTER_DAYS } from "@shared/fog";

export const STATE_STYLE = {
  lit: {
    block: "border-white/25 bg-white/[0.07] text-[#F7F7F8] shadow-[0_0_28px_-10px_rgba(255,255,255,0.45)]",
    dot: "bg-emerald-400",
    bar: "bg-emerald-400",
  },
  weak: {
    block: "border-red-500/40 bg-red-500/[0.07] text-red-100",
    dot: "bg-red-400",
    bar: "bg-red-400",
  },
  fading: {
    block: "border-amber-400/25 bg-white/[0.03] text-[#D4D4DC]",
    dot: "bg-amber-400",
    bar: "bg-amber-400",
  },
  fog: {
    block: "border-white/[0.06] bg-zinc-900/60 text-[#A1A0AB]",
    dot: "bg-zinc-500",
    bar: "bg-zinc-700",
  },
};

/** How much of a fading block the fog has taken back, 15–100%. */
export const fadeCover = (days) => {
  const over = Math.max(0, (days ?? FADE_AFTER_DAYS) - FADE_AFTER_DAYS) / FADE_AFTER_DAYS;
  return Math.round(Math.min(1, Math.max(0.15, over)) * 100);
};
