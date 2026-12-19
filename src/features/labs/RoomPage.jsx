import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { roomById, roomOfTrack, tracksInRoom, tracksInSection } from "./rooms";
import { LAB_MANIFEST } from "./content/manifest";
import LabCard from "./components/LabCard";
import TrackGrid from "./components/TrackGrid";
import TrackLabs from "./components/TrackLabs";
import useNextLab from "./hooks/useNextLab";
import DotSwarm from "./components/dots/DotSwarm";
import usePrefersReducedMotion from "./components/dots/usePrefersReducedMotion";
import { trackHasProgress } from "@/features/learn/lib/lessonStatus";
import { previewCountsFor } from "./preview/workdayPreview";

// /labs/:roomId[?section=web&track=mern&layer=mern-2] — one room of the Labs building.
// Open to everyone. A big room is split into sections (tabs). A section shows its
// tracks as a grid; picking one shows that track's labs one layer at a time. All
// three live in the URL so Back and shared links open the same view.
export default function RoomPage() {
  const { roomId } = useParams();
  const [params, setParams] = useSearchParams();
  const room = roomById(roomId);
  const roomTracks = useMemo(() => (room ? tracksInRoom(room.id) : []), [room]);
  const roomTrackIds = useMemo(() => new Set(roomTracks.map((t) => t.id)), [roomTracks]);
  const next = useNextLab(roomTrackIds);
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
  const pickedTrack = sectionTracks.find((t) => t.id === params.get("track")) ?? null;

  const roomLabs = LAB_MANIFEST.filter((lab) => roomOfTrack(lab.trackId) === room.id);
  const labsOf = (trackId) => roomLabs.filter((l) => l.trackId === trackId);
  const gridTracks = sectionTracks.map((track) => {
    const labCount = labsOf(track.id).length;
    return { track, labCount, started: labCount > 0 && trackHasProgress(track.id), ...previewCountsFor(track.id) };
  });
  // Without a layer in the URL, open where the learner is on this track.
  const layerId = params.get("layer") ?? (next && next.lab.trackId === pickedTrack?.id ? next.lab.layerId : null);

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
  const sectionQuery = section && section.id !== room.sections[0].id ? { section: section.id } : {};
  const hrefWith = (query) => {
    const search = new URLSearchParams({ ...sectionQuery, ...query }).toString();
    return search ? `?${search}` : `/labs/${room.id}`;
  };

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

          <div className="flex  gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <span ref={setIconSlot} className="mt-1 flex size-12 shrink-0 items-center justify-center">
                <room.Icon size={48} className="opacity-0" aria-hidden="true" />
              </span>
              <div>
                <p className={`text-[13px] ${room.accent.text}`}>Lab room · {roomTracks.length} tracks</p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-semibold leading-tight tracking-tight text-balance text-white">{room.title}</h1>
                {/* Build Software's flow line already says what its tagline says. */}
                {room.id !== "build-software" && <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-neutral-300">{room.tagline}</p>}
                <p className="mt-2 text-[13px] text-neutral-400">{flowLine}</p>
              </div>
            </div>

            {start && (
              <div className="w-full shrink-0 sm:max-w-sm">
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-neutral-400">
                  {next ? "Continue" : "Start here"}
                </h2>
                <LabCard lab={start.lab} highlight={start.reason} square />
              </div>
            )}
          </div>
        </header>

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

        {pickedTrack ? (
          <TrackLabs
            track={pickedTrack}
            labs={labsOf(pickedTrack.id)}
            layerId={layerId}
            backHref={hrefWith({})}
            layerHref={(id) => hrefWith({ track: pickedTrack.id, layer: id })}
            accent={room.accent}
          />
        ) : (
          <TrackGrid tracks={gridTracks} hrefOf={(id) => hrefWith({ track: id })} accent={room.accent} />
        )}
      </div>
    </section>
  );
}
