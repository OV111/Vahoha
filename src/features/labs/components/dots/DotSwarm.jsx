import { useEffect, useRef, useState } from "react";
import { ParticleSwarm } from "./ParticleSwarm";
import { sampleShape } from "./sampleShape";

// One canvas pinned to the viewport; the dots live in page coordinates and the
// canvas is shifted by the scroll, so scrolling never moves them off their icon
// and a page this tall costs one screen of pixels. All motion logic is here:
// the page only says which element the dots should form on.
//
// Timings and look follow Picsart's Explore section.

const COUNT = 72;
const LOOKS = {
  hero: { dot: 1.6, color: [255, 255, 255], glow: 0 },
  compact: { dot: 0.85, color: [238, 226, 255], glow: 1 },
};
const TRAVEL = { duration: 620, spread: 320, order: "travel", arc: 0.14 };
const MORPH = { duration: 700, spread: 600, order: "sweep", arc: 0.25 };
const ENTRANCE = { duration: 1100, spread: 700, order: "sweep", arc: 0.3 };
const CYCLE_MS = 2800;

// A random icon other than the current one, so the header never shows the same shape twice in a row.
const otherThan = (current, length) => (length < 2 ? 0 : (current + 1 + Math.floor(Math.random() * (length - 1))) % length);

/**
 * @param {object} props
 * @param {{ id: string, anchor: HTMLElement | null, icons: { id: string, svg: SVGElement }[], variant: "hero" | "compact" }} props.target
 *   where the dots rest; `icons` is cycled while they rest (the hero shows every room's icon in turn);
 *   `color` and `glowColor` (rgb) override the variant's look, so a room can tint its dots
 * @param {boolean} props.ready the anchors are mounted: start the entrance
 */
export default function DotSwarm({ target, ready, reducedMotion }) {
  const canvasRef = useRef(null);
  const [swarm] = useState(() => new ParticleSwarm(COUNT));
  const st = useRef({ index: 0, nextCycle: Infinity, dirty: true, started: false });
  const pointer = useRef(null); // client coordinates, or null when the mouse is away
  const targetRef = useRef(target);
  // First effect, so the ones below always measure the latest target.
  useEffect(() => {
    targetRef.current = target;
  });

  // Measure the anchor in page coordinates.
  const resolve = () => {
    const { anchor, icons, variant, color, glowColor } = targetRef.current;
    if (!anchor || icons.length === 0) return null;
    const a = anchor.getBoundingClientRect();
    const look = LOOKS[variant];
    const icon = icons[st.current.index % icons.length];
    return {
      cx: a.left + window.scrollX + a.width / 2,
      cy: a.top + window.scrollY + a.height / 2,
      size: Math.min(a.width, a.height),
      points: sampleShape(icon.id, icon.svg, COUNT),
      dotRadius: look.dot,
      color: color ?? look.color,
      glow: look.glow,
      glowColor,
    };
  };

  // Keep the canvas the size of the viewport; snap to the new layout on resize.
  useEffect(() => {
    const canvas = canvasRef.current;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      const t = resolve();
      if (t && st.current.started) swarm.setTarget(t, performance.now(), { ...TRAVEL, instant: true });
      st.current.dirty = true;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [swarm]);

  // Entrance: a scattered cloud converging into the first shape.
  useEffect(() => {
    const s = st.current;
    if (!ready || s.started) return;
    s.index = Math.floor(Math.random() * targetRef.current.icons.length);
    const t = resolve();
    if (!t) return;
    s.started = true;
    const now = performance.now();
    if (reducedMotion) {
      swarm.setTarget(t, now, { ...ENTRANCE, instant: true });
    } else {
      swarm.scatter(t.cx - t.size * 0.3, t.cy, t.size * 1.5, t.size * 0.9, t.dotRadius);
      swarm.setTarget(t, now + 250, ENTRANCE);
    }
    s.nextCycle = now + ENTRANCE.duration + ENTRANCE.spread + CYCLE_MS;
    s.dirty = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, target.anchor]);

  // Hover and leave: the dots stream to the new anchor.
  useEffect(() => {
    const s = st.current;
    if (!s.started) return;
    s.index = target.variant === "hero" ? Math.floor(Math.random() * targetRef.current.icons.length) : 0;
    const t = resolve();
    if (!t) return;
    const now = performance.now();
    swarm.setTarget(t, now, { ...TRAVEL, instant: reducedMotion });
    s.nextCycle = now + TRAVEL.duration + TRAVEL.spread + CYCLE_MS;
    s.dirty = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.id]);

  // Render loop: paints only while something moves or the page scrolls.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const s = st.current;
    let raf = 0;
    const onScroll = () => { s.dirty = true; };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Mouse only: a touch would leave the dots pulled toward where the finger last was.
    const onMove = (e) => { pointer.current = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null; };
    const onLeave = () => { pointer.current = null; };
    if (!reducedMotion) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      window.addEventListener("blur", onLeave);
    }

    const frame = (now) => {
      const { icons } = targetRef.current;
      if (s.started && !reducedMotion && icons.length > 1 && now >= s.nextCycle) {
        s.index = otherThan(s.index, icons.length);
        const t = resolve();
        if (t) swarm.setTarget(t, now, MORPH);
        s.nextCycle = now + MORPH.duration + MORPH.spread + CYCLE_MS;
      }
      const moving = swarm.step(now);
      const p = pointer.current;
      const pulled = swarm.magnet(!reducedMotion && p ? { x: p.x + window.scrollX, y: p.y + window.scrollY } : null);
      if (moving || pulled || s.dirty) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (s.started) {
          const dpr = canvas.width / window.innerWidth;
          ctx.setTransform(dpr, 0, 0, dpr, -window.scrollX * dpr, -window.scrollY * dpr);
          swarm.draw(ctx);
        }
        // One extra frame after the motion ends clears the streaks.
        s.dirty = moving || pulled;
      }
      raf = requestAnimationFrame(frame);
    };
    const onVisibility = () => { s.dirty = true; };
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reducedMotion, swarm]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-dvh w-screen" />;
}
