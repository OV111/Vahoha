import { memo } from "react";
import { Link } from "react-router-dom";
import { SoonTag } from "@/components/home/SoonTag";
import { pos } from "./layout";
import { PixelSparks } from "./PixelSparks";

// Where the text sits relative to the icon. The icon itself is always centred on
// `at`, so lines drawn to the node's coordinates meet it exactly. Widths are kept at
// 120px or less so neighbouring labels do not touch when the diagram shrinks to fit
// a short screen.
const TEXT_SIDE = {
  bottom: "left-1/2 top-full mt-2 w-30 -translate-x-1/2 items-center text-center",
  // Study and Practice: narrow enough that the fork's lines pass between their labels.
  bottomNarrow: "left-1/2 top-full mt-2 w-28 -translate-x-1/2 items-center text-center",
  top: "left-1/2 bottom-full mb-2 w-30 -translate-x-1/2 items-center text-center",
  right: "left-full top-1/2 ml-3 w-40 -translate-y-1/2 items-start text-left",
};

const ICON = {
  idle: "text-neutral-500",
  done: "text-purple-400",
  current: "text-purple-200",
  fail: "hiw-shake text-red-400",
};

const SPARKS = {
  done: "fill-purple-700 opacity-60",
  current: "fill-purple-500",
  fail: "fill-red-500",
};

const NOTE = {
  bad: "border-red-500/40 bg-red-500/15 text-red-300",
  good: "border-purple-500/50 bg-purple-500/15 text-purple-200",
};

/**
 * One step of the diagram. `current` marks the step the story is on right now;
 * `failed` overrides both for the moment the first test attempt fails; `note` is the score chip under the test's label.
 */
export const Step = memo(function Step({ at, to, label, sub, icon: Icon, side = "bottom", active = false, current = false, failed = false, soon = false, noteText, noteTone }) {
  const tone = failed ? "fail" : current ? "current" : active ? "done" : "idle";
  return (
    <div className="absolute -translate-x-1/2 -translate-y-1/2" style={pos(at)}>
      <Link
        to={to}
        aria-label={label}
        className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-500"
      >
        <span
          className={`relative flex h-14 w-14 items-center justify-center transition-colors duration-500 group-hover:text-purple-200 ${ICON[tone]}`}
        >
          {tone !== "idle" && <PixelSparks className={SPARKS[tone]} />}
          <Icon active={active} />
        </span>
        <div className={`absolute flex flex-col ${TEXT_SIDE[side]}`}>
          {soon && <SoonTag className="mb-1" />}
          <span className="text-sm font-medium text-neutral-100">{label}</span>
          {sub && <span className="mt-0.5 text-xs text-neutral-400">{sub}</span>}
          {noteText && (
            <span className={`mt-2 rounded-full border px-2 py-0.5 text-[11px] whitespace-nowrap ${NOTE[noteTone]}`}>
              {noteText}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
});

// The small tag on the test's column: what happens on the way back to it.
export const LineTag = memo(function LineTag({ at, icon: Icon, label, active, playClass }) {
  return (
    <span
      className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 bg-black px-1.5 py-0.5 text-xs transition-colors duration-500 ${
        active ? "text-purple-300" : "text-neutral-500"
      }`}
      style={pos(at)}
    >
      <span className={`flex ${active ? playClass : ""}`}>
        <Icon size={11} aria-hidden="true" />
      </span>
      {label}
    </span>
  );
});
