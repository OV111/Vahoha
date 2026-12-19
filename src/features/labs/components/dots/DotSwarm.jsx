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
    const at = { cx: a.left + window.scrollX + a.width / 2, cy: a.top + window.scrollY + a.height / 2 };
    st.current.at = at;
    return {
      ...at,
      size: Math.min(a.width, a.height),
      points: sampleShape(icon.svg, COUNT),
      dotRadius: look.dot,
      color: color ?? look.color,
      glow: look.glow,
      glowColor,
    };
  };

  // Keep the canvas the size of the viewport; snap to the new layout on resize.
  useEffect(() => {
    const canvas = canvasRef.current;
    const snap = () => {
      const t = resolve();
      if (!t || !st.current.started) return;
      swarm.setTarget(t, performance.now(), { ...TRAVEL, instant: true });
      st.current.dirty = true;
      st.current.wake?.();
    };
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      st.current.dirty = true;
      st.current.wake?.();
      snap();
    };
    // The anchor is measured once; content loading in above or beside it (cards,
    // fonts) moves it without a window resize. The page height also changes on
    // every tab switch, so snap only when the anchor really moved.
    const follow = () => {
      const anchor = targetRef.current.anchor;
      const last = st.current.at;
      if (!anchor || !last || !st.current.started) return;
      const a = anchor.getBoundingClientRect();
      const cx = a.left + window.scrollX + a.width / 2;
      const cy = a.top + window.scrollY + a.height / 2;
      if (Math.abs(cx - last.cx) > 1 || Math.abs(cy - last.cy) > 1) snap();
    };
    fit();
    window.addEventListener("resize", fit);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(follow);
    observer?.observe(document.body);
    return () => {
      window.removeEventListener("resize", fit);
      observer?.disconnect();
    };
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
    s.wake?.();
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
    s.wake?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.id]);

  // Render loop: paints only while something moves or the page scrolls.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const s = st.current;
    // The loop sleeps while nothing moves; anything that changes the picture calls wake().
    let raf = 0;
    let timer = 0;
    const wake = () => {
      window.clearTimeout(timer);
      if (!raf) raf = requestAnimationFrame(frame);
    };
    s.wake = wake;
    const onScroll = () => {
      s.dirty = true;
      wake();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // Morphing an icon nobody can see only burns frames.
    const anchorVisible = () => {
      const a = targetRef.current.anchor?.getBoundingClientRect();
      return Boolean(a) && a.bottom > 0 && a.top < window.innerHeight;
    };

    const frame = (now) => {
      raf = 0;
      const { icons } = targetRef.current;
      const cycles = s.started && !reducedMotion && icons.length > 1;
      if (cycles && now >= s.nextCycle && anchorVisible()) {
        s.index = otherThan(s.index, icons.length);
        const t = resolve();
        if (t) swarm.setTarget(t, now, MORPH);
        s.nextCycle = now + MORPH.duration + MORPH.spread + CYCLE_MS;
      }
      const moving = swarm.step(now);
      if (moving || s.dirty) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (s.started) {
          const dpr = canvas.width / window.innerWidth;
          ctx.setTransform(dpr, 0, 0, dpr, -window.scrollX * dpr, -window.scrollY * dpr);
          swarm.draw(ctx);
        }
        // One extra frame after the motion ends clears the streaks.
        s.dirty = moving;
      }
      if (moving) wake();
      // Idle until the next morph; while the icon is off screen, scrolling wakes it.
      else if (cycles && s.nextCycle < Infinity && anchorVisible()) timer = window.setTimeout(wake, Math.max(0, s.nextCycle - now));
    };
    const onVisibility = () => {
      s.dirty = true;
      wake();
    };
    document.addEventListener("visibilitychange", onVisibility);
    wake();
    return () => {
      s.wake = null;
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reducedMotion, swarm]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-dvh w-screen" />;
}
