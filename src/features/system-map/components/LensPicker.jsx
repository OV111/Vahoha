import { LENSES } from "@/features/system-map/lib/lenses";
import { SCROLL_ROW } from "@/features/system-map/lib/scrollRow";

export default function LensPicker({ lens, onChange }) {
  return (
    <div className="mt-4 sm:mt-5">
      <div className={`${SCROLL_ROW} flex gap-2 overflow-x-auto pb-1`} role="group" aria-label="What are you mapping?">
        {LENSES.map((l) => {
          const active = l.id === lens;
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(l.id)}
              className={`shrink-0 cursor-pointer rounded-lg border px-4 py-2 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-purple-400 ${
                active ? "border-purple-500 bg-purple-500/15 text-white" : "border-neutral-700 text-neutral-300 hover:border-neutral-500 hover:text-white"
              }`}
            >
              {l.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}
