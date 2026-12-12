import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

// Every track of a room section as a plain block. Picking one opens its labs
// (TrackLabs); the grid itself never lists labs, so a 30-track section stays short.
export default function TrackGrid({ tracks, hrefOf, accent }) {
  return (
    <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {tracks.map(({ track, labCount, started }) => (
        <li key={track.id}>
          <Link
            to={hrefOf(track.id)}
            preventScrollReset
            className={`group flex min-h-16 items-center justify-between gap-3 rounded-xl border bg-neutral-950 px-4 py-3 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${
              started ? accent.border : "border-neutral-800 hover:border-neutral-600"
            }`}
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-white">{track.title}</span>
              <span className={`mt-0.5 block text-xs ${labCount ? "text-emerald-300" : "text-neutral-500"}`}>
                {started ? "In progress · " : ""}
                {labCount ? `${labCount} lab${labCount === 1 ? "" : "s"}` : "Opening soon"}
              </span>
            </span>
            <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-neutral-500 transition-colors group-hover:text-neutral-300" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
