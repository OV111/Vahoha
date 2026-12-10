import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { roomById, roomOfTrack, tracksInRoom, tracksInSection, trackTitle } from "./rooms";
import { LAB_MANIFEST } from "./content/manifest";
import LabCard from "./components/LabCard";
import useNextLab from "./hooks/useNextLab";
import DotSwarm from "./components/dots/DotSwarm";
import usePrefersReducedMotion from "./components/dots/usePrefersReducedMotion";
import { trackHasProgress } from "@/features/learn/lib/lessonStatus";

// /labs/:roomId[?section=web&track=javascript] — one room of the Labs building.
// Open to everyone. A big room is split into sections (tabs); the Languages
// section adds track chips. Both live in the URL so a link opens the same view.
// A track the learner has started (and that has labs) opens its lab cards; every
// other track is a plain name they can open themselves, whether or not it has labs yet.
export default function RoomPage() {
  const { roomId } = useParams();
  const [params, setParams] = useSearchParams();
  const room = roomById(roomId);
  const roomTracks = useMemo(() => (room ? tracksInRoom(room.id) : []), [room]);
  const roomTrackIds = useMemo(() => new Set(roomTracks.map((t) => t.id)), [roomTracks]);
  const next = useNextLab(roomTrackIds);
  const [opened, setOpened] = useState(() => new Set());
  const reducedMotion = usePrefersReducedMotion();
  // The room's icon is drawn by the dot swarm (components/dots); the real icon only
  // sits invisibly in the slot, so the swarm can read its outline.
  const [iconSlot, setIconSlot] = useState(null);
  const swarmIcons = useMemo(() => {
    const svg = iconSlot?.querySelector("svg");
    return svg && room ? [{ id: room.id, svg }] : [];
  }, [iconSlot, room]);

  if (!room) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-2xl font-semibold text-white">This room doesn&rsquo;t exist</h1>
        <Link to="/labs" className="mt-6 inline-flex min-h-11 items-center gap-2 text-purple-300 hover:text-purple-200">
          <ArrowLeft size={14} aria-hidden="true" /> Back to all labs
        </Link>
      </section>
    );
  }

  const section = room.sections?.find((s) => s.id === params.get("section")) ?? room.sections?.[0] ?? null;
  const sectionTracks = section ? tracksInSection(room, section.id) : roomTracks;
  const pickedTrack = section?.pickTrack ? sectionTracks.find((t) => t.id === params.get("track")) ?? null : null;
  const visibleTracks = pickedTrack ? [pickedTrack] : sectionTracks;

  const roomLabs = LAB_MANIFEST.filter((lab) => roomOfTrack(lab.trackId) === room.id);
  const labsOf = (trackId) => roomLabs.filter((l) => l.trackId === trackId);
  const entries = visibleTracks.map((track) => ({ track, labs: labsOf(track.id) }));
  const inProgress = entries.filter((e) => e.labs.length && trackHasProgress(e.track.id));
  const others = entries.filter((e) => !inProgress.includes(e));
  const toggle = (id) =>
    setOpened((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // "Continue" when the learner has progress; otherwise "Start here" with the
  // first ready lab in this room. One card, one clear action.
  const start = next ?? (roomLabs[0] ? { lab: roomLabs[0], reason: "Start here" } : null);
  const flowLine =
    room.id === "build-software"
      ? "Debug → Build → Review AI code · pass tests, catch the AI’s bug"
      : room.surface;

  // Tabs and chips only change the view, not the page: replace the history entry
  // (Back leaves the room) and keep the scroll position. Without
  // preventScrollReset, the layout's <ScrollRestoration> treats every switch as
  // a new navigation and jumps to the top, which looks like a full re-render.
  const viewOnly = { replace: true, preventScrollReset: true };
  const openSection = (id) => setParams(id === room.sections[0].id ? {} : { section: id }, viewOnly);
  const pickTrack = (id) => setParams({ section: section.id, ...(id ? { track: id } : {}) }, viewOnly);

  return (
    <section>
      <DotSwarm
        target={{ id: room.id, anchor: iconSlot, icons: swarmIcons, variant: "hero", color: room.dots.color }}
        ready={swarmIcons.length === 1}
        reducedMotion={reducedMotion}
      />
      <div className="px-4 pb-24 pt-5 lg:px-6">
        <header className="grid content-start gap-4">
          <Link
            to="/labs"
            className="inline-flex min-h-11 w-fit items-center gap-2 text-[13px] text-neutral-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-purple-400"
          >
            <ArrowLeft size={16} aria-hidden="true" /> All labs
          </Link>

          <div className="flex items-start gap-4">
            <span ref={setIconSlot} className="mt-1 flex size-12 shrink-0 items-center justify-center">
              <room.Icon size={48} className="opacity-0" aria-hidden="true" />
            </span>
            <div>
              <p className={`text-[13px] ${room.accent.text}`}>Lab room · {roomTracks.length} tracks</p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-semibold leading-tight tracking-tight text-balance text-white">{room.title}</h1>
              <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-neutral-300">{room.tagline}</p>
              <p className="mt-2 text-[13px] text-neutral-400">{flowLine}</p>
            </div>
          </div>
        </header>

        {start && (
          <div className="mt-8">
            <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-neutral-400">
              {next ? "Continue" : "Start here"}
            </h2>
            <LabCard lab={start.lab} highlight={start.reason} />
          </div>
        )}

        {/* Sections: at most 5, each one roadmap category */}
        {room.sections && (
          <div role="tablist" aria-label={`${room.title} sections`} className="mt-10 flex gap-2 overflow-x-auto border-b border-neutral-800 pb-px">
            {room.sections.map((s) => {
              const active = s.id === section.id;
              const count = tracksInSection(room, s.id).length;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => openSection(s.id)}
                  className={`relative flex min-h-11 shrink-0 items-center gap-2 px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-purple-400 ${
                    active ? "text-white" : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  <s.Icon size={15} className={active ? room.accent.text : ""} aria-hidden="true" />
                  {s.title}
                  <span className="rounded-full border border-neutral-700 px-1.5 text-[11px] tabular-nums text-neutral-400">{count}</span>
                  {active && <span aria-hidden="true" className={`absolute inset-x-2 -bottom-px h-0.5 rounded-full ${room.accent.line}`} />}
                </button>
              );
            })}
          </div>
        )}

        {/* Languages: pick one language instead of scrolling through all of them */}
        {section?.pickTrack && (
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Pick a language">
            {[{ id: null, title: "All" }, ...sectionTracks].map((t) => {
              const active = (pickedTrack?.id ?? null) === t.id;
              return (
                <button
                  key={t.id ?? "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickTrack(t.id)}
                  className={`min-h-9 rounded-full border px-3 text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${
                    active ? `${room.accent.border} text-white` : "border-neutral-800 text-neutral-300 hover:border-neutral-600"
                  }`}
                >
                  {t.id ? trackTitle(t.id) : t.title}
                  {t.id && labsOf(t.id).length > 0 && <span className="ml-1 text-emerald-300">●</span>}
                </button>
              );
            })}
          </div>
        )}

        {inProgress.length > 0 && (
          <div className="mt-8 space-y-10">
            {inProgress.map(({ track, labs }) => (
              <div key={track.id}>
                <h2 className="text-lg font-semibold text-white">{track.title}</h2>
                <ul className="mt-3 space-y-3">
                  {labs.map((lab) => (
                    <li key={lab.slug}>
                      <LabCard lab={lab} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {others.length > 0 && (
          <>
            <ul className="mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {others.map(({ track }) => {
                const isOpen = opened.has(track.id);
                return (
                  <li key={track.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggle(track.id)}
                      className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-4 text-left text-sm text-neutral-200 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${
                        isOpen ? room.accent.border : "border-neutral-800 hover:border-neutral-600"
                      }`}
                    >
                      <span className="truncate">{track.title}</span>
                      <ChevronDown size={14} aria-hidden="true" className={`shrink-0 text-neutral-400 transition-transform duration-150 motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Tracks the learner opened themselves, in the order they opened them */}
            <div className="mt-8 space-y-10">
              {[...opened]
                .map((id) => others.find((e) => e.track.id === id))
                .filter(Boolean)
                .map(({ track, labs }) => (
                  <div key={track.id}>
                    <h2 className="text-lg font-semibold text-white">{track.title}</h2>
                    {labs.length > 0 ? (
                      <ul className="mt-3 space-y-3">
                        {labs.map((lab) => (
                          <li key={lab.slug}>
                            <LabCard lab={lab} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-neutral-400">No labs for this track yet. Its lessons are on the roadmap.</p>
                    )}
                  </div>
                ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
