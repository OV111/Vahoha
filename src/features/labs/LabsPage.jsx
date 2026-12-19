import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FlaskConical } from "lucide-react";
import { ROOMS, roomOfTrack, tracksInRoom } from "./rooms";
import { FONT_MONO } from "@/features/coding-challenges/lib/arenaTheme";
import { LAB_MANIFEST } from "./content/manifest";
import LabCard from "./components/LabCard";
import useNextLab from "./hooks/useNextLab";
import DotSwarm from "./components/dots/DotSwarm";
import usePrefersReducedMotion from "./components/dots/usePrefersReducedMotion";
import { useInView } from "motion/react";
import CorridorSignal from "./components/CorridorSignal";

// /labs — the Labs building, drawn as a corridor: one line down the middle,
// rooms on alternating sides like doors along a hallway. Any room is open to
// anyone, whatever their roadmap progress. Below lg the corridor runs down
// the left edge and every room sits to its right: two columns leave tablet
// cards too narrow for the title and the badge.
//
// The room icons are alive: one swarm of dots (components/dots) rests as a big
// icon above the title, cycling through every room's icon, and streams into a
// room's icon box while that room is hovered or focused.
const labsIn = (roomId) => LAB_MANIFEST.filter((lab) => roomOfTrack(lab.trackId) === roomId);

// The lit tip of the corridor sits on this line of the viewport (70% down), so a
// door lights when it crosses the same line. Both numbers must agree.
const SIGNAL_LINE = "70%";
const SIGNAL_MARGIN = "0px 0px -30% 0px";
// Rooms shown lit on arrival, before any scroll.
const OPEN_FROM_START = 0;

const RoomDoor = ({ room, index, active, setAnchor, onActivate, onDeactivate, reducedMotion }) => {
  const count = room.openCount ?? labsIn(room.id).length;
  const noun = room.openNoun ?? "lab";
  const tracks = tracksInRoom(room.id).length;
  const onLeft = index % 2 === 0;
  const doorRef = useRef(null);
  const reached = useInView(doorRef, { once: true, margin: SIGNAL_MARGIN });
  const lit = reached || reducedMotion || index < OPEN_FROM_START;

  return (
    // The rows overlap on desktop (-mt-24), so the row itself ignores the pointer and only the
    // card takes it; otherwise the next row's empty area covers this card's bottom edge.
    <li className="pointer-events-none relative py-4 pl-12 sm:py-5 sm:pl-16 lg:-mt-24 lg:grid lg:grid-cols-2 lg:gap-28 lg:pl-0 lg:first:mt-6">
      <span
        ref={doorRef}
        data-door=""
        aria-hidden="true"
        className={`absolute left-6 top-1/2 z-10 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-black font-mono text-xs font-semibold tabular-nums transition-[border-color,color,box-shadow] duration-500 lg:left-1/2 ${
          lit
            ? "border-purple-400/80 text-purple-200 shadow-[0_0_18px_rgba(168,85,247,0.55),inset_0_0_8px_rgba(168,85,247,0.35)]"
            : "border-white/15 text-neutral-500"
        }`}
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <span
        aria-hidden="true"
        className={`absolute top-1/2 left-6 h-px w-6 origin-left bg-linear-to-r from-purple-400 to-purple-400/30 shadow-[0_0_8px_rgba(168,85,247,0.7)] transition-transform delay-150 duration-500 ease-out sm:w-10 lg:w-14 ${
          onLeft ? "lg:left-[calc(50%-3.5rem)] lg:origin-right lg:bg-linear-to-l" : "lg:left-1/2"
        } ${lit ? "scale-x-100" : "scale-x-0"}`}
      />

      <Link
        to={`/labs/${room.id}`}
        onPointerEnter={onActivate}
        onPointerLeave={onDeactivate}
        onFocus={onActivate}
        onBlur={onDeactivate}
        className={`group pointer-events-auto relative flex flex-col overflow-hidden rounded-2xl border bg-neutral-950 p-5 [transition:border-color_150ms,opacity_700ms_ease-out_150ms,filter_700ms_ease-out_150ms] border-neutral-800 ${room.accent.ring} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${
          onLeft ? "lg:col-start-1" : "lg:col-start-2"
        } ${lit ? "" : "opacity-75 blur-[1.5px]"}`}
      >
        <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b ${room.accent.glow} to-transparent`} />
        {/* Wraps so the badge drops under the title on narrow cards instead of being clipped. */}
        <div className="relative flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`relative flex size-11 shrink-0 items-center justify-center rounded-xl border ${room.accent.border} ${room.accent.bg} ${room.accent.text}`}>
              {/* The icon hands over to the dots while they sit in this box. */}
              <room.Icon size={20} className={`transition-opacity duration-200 ${active ? "opacity-0" : ""}`} aria-hidden="true" />
              <span ref={(el) => setAnchor(room.id, el)} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Room {index + 1}</p>
              <h3 className="text-lg font-semibold leading-tight text-white">{room.title}</h3>
            </div>
          </div>
          {count > 0 ? (
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
              {count} {noun}{count === 1 ? "" : "s"} open
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-neutral-400">Opening soon</span>
          )}
        </div>
        <p className="relative mt-3 text-sm text-neutral-300">{room.tagline}</p>
        <div className="relative mt-4 flex items-end justify-between gap-3">
          <p className="text-xs text-neutral-400">
            {room.vocabulary.join(" · ")} · {room.size ?? `${tracks} tracks`}
          </p>
          <ArrowRight
            size={16}
            aria-hidden="true"
            className="shrink-0 text-neutral-500 transition duration-150 group-hover:translate-x-0.5 group-hover:text-white group-focus-visible:text-white motion-reduce:transition-none"
          />
        </div>
      </Link>
    </li>
  );
};

// Pause before the dots go home, so crossing the gap between two rooms doesn't bounce them.
const LEAVE_DELAY = 120;

export default function LabsPage() {
  const next = useNextLab();
  const reducedMotion = usePrefersReducedMotion();
  const [heroEl, setHeroEl] = useState(null);
  const [anchors, setAnchors] = useState({});
  const [activeId, setActiveId] = useState(null);
  const leaveTimer = useRef(0);
  const corridorRef = useRef(null);

  // Null is ignored: only a mounted anchor matters, and ignoring it keeps the ref callbacks from looping.
  const setAnchor = useCallback((id, el) => {
    if (el) setAnchors((prev) => (prev[id] === el ? prev : { ...prev, [id]: el }));
  }, []);

  // The shapes are the room icons themselves: read their <svg> once the anchors exist.
  const icons = useMemo(() => {
    const found = ROOMS.map((room) => ({ id: room.id, svg: anchors[room.id]?.parentElement?.querySelector("svg") })).filter((i) => i.svg);
    return found.length === ROOMS.length ? found : [];
  }, [anchors]);

  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);
  const activate = (id) => {
    window.clearTimeout(leaveTimer.current);
    setActiveId(id);
  };
  const deactivate = () => {
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => setActiveId(null), LEAVE_DELAY);
  };

  const active = ROOMS.find((r) => r.id === activeId);
  const target = active
    ? { id: active.id, anchor: anchors[active.id] ?? null, icons: icons.filter((i) => i.id === active.id), variant: "compact", color: active.dots.color, glowColor: active.dots.glow }
    : { id: "hero", anchor: heroEl, icons, variant: "hero" };

  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-6 sm:pt-16">
      <DotSwarm target={target} ready={Boolean(heroEl) && icons.length === ROOMS.length} reducedMotion={reducedMotion} />
      <div className="text-center">
        {/* Where the dots rest while no room is hovered */}
        <span ref={setHeroEl} aria-hidden="true" className="mx-auto mb-6 block size-20 sm:size-24" />
        {/* Not `rm-mono`: that class lives in the roadmap stylesheet, which this page never loads. */}
        <p
          style={{ fontFamily: FONT_MONO }}
          className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.8px] text-neutral-400"
        >
          <FlaskConical size={13} aria-hidden="true" />
          Labs
        </p>
        <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-bold leading-tight text-balance text-white sm:text-4xl">
          {/* Ten */}
          10  rooms. Walk into any of them.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-neutral-300">
          Every field is practiced differently, Each lab is a short mission <br className="hidden sm:block" />
          Debug it, Build it, then Judge code an AI wrote.
        </p>
      </div>

      {/* The corridor */}
      <div ref={corridorRef} className="relative mt-12">
        <CorridorSignal corridorRef={corridorRef} reducedMotion={reducedMotion} line={SIGNAL_LINE} openFromStart={OPEN_FROM_START} />
        <p className="relative z-10 mx-auto w-fit rounded-full border border-purple-500/40 bg-black px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-purple-300 max-lg:ml-0">
          Entrance
        </p>
        <h2 className="sr-only">Lab rooms</h2>
        <ol className="relative mt-6" aria-label="Lab rooms">
          {ROOMS.map((room, i) => (
            <RoomDoor
              key={room.id}
              room={room}
              index={i}
              active={activeId === room.id}
              setAnchor={setAnchor}
              onActivate={() => activate(room.id)}
              onDeactivate={deactivate}
              reducedMotion={reducedMotion}
            />
          ))}
        </ol>
      </div>

      {/* Contextual: the lab that matches where you are on your roadmap */}
      {next && (
        <div className="mt-14">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-neutral-400">Your next lab</h2>
          <LabCard lab={next.lab} highlight={next.reason} />
        </div>
      )}
    </section>
  );
}
