import { useCallback, useEffect, useRef, useState } from "react";
import { KIND_ICONS } from "@/features/system-map/lib/nodeKinds";
import { paletteFor } from "@/features/system-map/lib/lenses";
import { SCROLL_ROW } from "@/features/system-map/lib/scrollRow";

export const DRAG_TYPE = "application/x-vahoha-node";

const FADE = "32px";

// From lg up the list scrolls down: the top or bottom edge fades only while there is more that way.
function useEdgeFade(dep) {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.scrollTop > 1;
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    setEdges((e) => (e.top === top && e.bottom === bottom ? e : { top, bottom }));
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, dep]);
  const style = { "--fade-top": edges.top ? FADE : "0px", "--fade-bottom": edges.bottom ? FADE : "0px" };
  return { ref, onScroll: measure, style };
}

export default function NodePalette({ lens, onAdd, disabled }) {
  const fade = useEdgeFade(lens);
  return (
    <div>
      <h2 className="max-lg:sr-only text-xs font-semibold uppercase tracking-wider text-neutral-400">Add a part</h2>
      <ul
        {...fade}
        className={`${SCROLL_ROW} flex gap-2 overflow-x-auto lg:mt-2 pb-1 lg:max-h-[calc(100vh-16rem)] lg:min-h-[440px] lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:[mask-image:linear-gradient(to_bottom,transparent,black_var(--fade-top),black_calc(100%_-_var(--fade-bottom)),transparent)]`}
      >
        {paletteFor(lens).map(({ kind, label }) => {
          const Icon = KIND_ICONS[kind];
          return (
            <li key={kind} className="shrink-0">
              <button
                type="button"
                draggable={!disabled}
                disabled={disabled}
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG_TYPE, kind);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onClick={() => onAdd(kind)}
                className="flex min-h-11 w-full cursor-grab items-center gap-2.5 rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-neutral-200 transition-colors hover:border-neutral-600 hover:text-white focus-visible:outline-2 focus-visible:outline-purple-400 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon size={16} className="text-amber-300" aria-hidden="true" />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
