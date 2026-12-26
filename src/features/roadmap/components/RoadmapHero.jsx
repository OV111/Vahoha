import { Route } from "lucide-react";
import { ROADMAP_DOMAINS } from "@shared/categories";
import { TRACKS } from "@shared/roadmapPaths";

// Counts come from the same constants the page renders, so the meta strip
// can't drift from what the user will actually see.
const ALL_TRACKS = Object.values(TRACKS).flat().filter((track) => !track.hidden);
const META = [
  `${ROADMAP_DOMAINS.length} domains`,
  `${ALL_TRACKS.length} tracks`,
  `${ALL_TRACKS.filter((t) => t.available).length} available`,
];

/**
 * Presentational only: static intro, no store access. No entrance fade: the
 * title is the page's LCP, and a fade ships it at opacity 0 in the prerendered
 * HTML, hidden until the JS loads.
 */
export default function RoadmapHero() {
  return (
    <div className="relative mb-16 pt-16 text-center">
      <div className="relative">
        <p className="rm-mono inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.8px] text-neutral-600 dark:text-neutral-400">
          <Route size={13} aria-hidden="true" />
          Roadmaps
        </p>

        <h1 className="mt-4 text-5xl lg:text-[56px] font-normal leading-[1.17] tracking-[0.22px] bg-clip-text text-transparent bg-gradient-to-b from-neutral-900 to-neutral-500 dark:from-white dark:to-neutral-400">
          Pick your path.
        </h1>

        <p className="mx-auto mt-4 max-w-[480px] text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
          Choose a domain, follow a track, and unlock each layer by passing its test.
        </p>

        <p className="rm-mono mt-6 text-xs text-neutral-500 dark:text-neutral-400">
          {META.map((item, i) => (
            <span key={item}>
              {i > 0 && <span className="mx-2 text-neutral-700 dark:text-neutral-400">|</span>}
              {item}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
