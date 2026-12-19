import { useEffect, useRef } from "react";
import { motion as Motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";

// The corridor's line: a dim hairline with a purple light that fills down it as
// the page scrolls. The light only moves forward, so rooms that already lit up
// stay connected when scrolling back. `line` is the point of the viewport the
// tip sits on, the same point where the doors light up. The first `openFromStart`
// doors are lit on arrival, so the light starts at least as far as the last of them.
export default function CorridorSignal({ corridorRef, reducedMotion, line = "70%", openFromStart = 0 }) {
  const { scrollYProgress } = useScroll({ target: corridorRef, offset: [`start ${line}`, `end ${line}`] });
  const reached = useMotionValue(0);
  const boxRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) {
      reached.set(1);
      return;
    }
    let floor = 0;
    const door = corridorRef.current?.querySelectorAll("[data-door]")[openFromStart - 1];
    if (door && boxRef.current) {
      const box = boxRef.current.getBoundingClientRect();
      const d = door.getBoundingClientRect();
      floor = (d.top + d.height / 2 - box.top) / box.height;
    }
    reached.set(Math.max(floor, scrollYProgress.get()));
  }, [reducedMotion, reached, scrollYProgress, corridorRef, openFromStart]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (!reducedMotion && p > reached.get()) reached.set(p);
  });

  const fill = useSpring(reached, { stiffness: 140, damping: 30, restDelta: 0.001 });
  const tipTop = useTransform(fill, (p) => `${p * 100}%`);
  const tipOpacity = useTransform(fill, [0, 0.01, 0.97, 1], [0, 1, 1, 0]);

  return (
    <div ref={boxRef} aria-hidden="true" className="pointer-events-none absolute top-4 bottom-0 left-6 w-0.5 -translate-x-1/2 lg:left-1/2">
      <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/10" />
      <Motion.span
        style={{ scaleY: fill }}
        className="absolute inset-0 origin-top rounded-full bg-linear-to-b from-purple-500/30 via-purple-400/80 to-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.6)]"
      />
      {!reducedMotion && (
        <Motion.span style={{ top: tipTop, opacity: tipOpacity }} className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2">
          <span className="absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-500/30 blur-md" />
          <span className="relative block size-2 rounded-full bg-purple-100 shadow-[0_0_12px_4px_rgba(192,132,252,0.8)]" />
        </Motion.span>
      )}
    </div>
  );
}
