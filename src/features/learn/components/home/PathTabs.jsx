import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { loadTrackLayers } from "@/features/roadmap/hooks/useTrackLayers";
import { LEARN_HOME_COPY as COPY } from "@/constants/learn";

const TAB =
  "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-4 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400";
const FOCUS_LIMIT = 3;

const preload = (track) => loadTrackLayers(track.domain.id, track.id).catch(() => {});

function SlideButton({ side, onClick }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Slide paths ${side}`}
      className={`absolute inset-y-0 z-10 hidden w-14 items-center from-black via-black/90 to-transparent text-neutral-300 hover:text-white sm:flex ${
        side === "left" ? "left-0 justify-start bg-linear-to-r" : "right-0 justify-end bg-linear-to-l"
      }`}
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}

/** One tab per started path. Looking at a tab changes nothing; working in it does. */
export default function PathTabs({ tracks, shownId, passed }) {
  const navRef = useRef(null);
  const [more, setMore] = useState({ left: false, right: false });

  const measure = () => {
    const nav = navRef.current;
    if (!nav) return;
    const left = nav.scrollLeft > 4;
    const right = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  };
  const slide = (direction) => {
    const nav = navRef.current;
    nav.scrollBy({ left: direction * nav.clientWidth * 0.7 });
  };

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    const tab = nav.querySelector("[aria-current]");
    if (tab) nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [shownId, tracks.length]);

  if (tracks.length < 2) return null;
  const passedOn = (track) =>
    Object.entries(passed).filter(([id, status]) => status === "done" && id.replace(/-\d+$/, "") === track.id).length;

  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)] gap-2">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0">
          {more.left && <SlideButton side="left" onClick={() => slide(-1)} />}
          <nav
            ref={navRef}
            onScroll={measure}
            aria-label="My paths"
            className="no-scrollbar relative flex gap-2 overflow-x-auto scroll-smooth p-1 motion-reduce:scroll-auto"
          >
            {tracks.map((track) => {
              const shown = track.id === shownId;
              const count = passedOn(track);
              return (
                <Link
                  key={track.id}
                  to={`/learn?path=${track.id}`}
                  replace
                  preventScrollReset
                  onPointerEnter={() => preload(track)}
                  onFocus={() => preload(track)}
                  aria-current={shown ? "page" : undefined}
                  className={`${TAB} ${
                    shown
                      ? "border-purple-500/60 bg-purple-500/15 text-white"
                      : "border-neutral-800 text-neutral-400 hover:border-neutral-600 hover:text-white"
                  }`}
                >
                  {track.title}
                  {count > 0 && <span className="text-xs tabular-nums text-emerald-300">{count} passed</span>}
                </Link>
              );
            })}
          </nav>
          {more.right && <SlideButton side="right" onClick={() => slide(1)} />}
        </div>
        <Link
          to="/roadmaps"
          aria-label={COPY.addPath}
          title={COPY.addPath}
          className={`${TAB} border-dashed border-neutral-800 text-neutral-400 hover:border-neutral-600 hover:text-white`}
        >
          <Plus size={16} aria-hidden="true" />
        </Link>
      </div>
      {tracks.length > FOCUS_LIMIT && <p className="text-xs text-neutral-400">{COPY.manyPaths}</p>}
    </div>
  );
}
