import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { BadgeCheck, RotateCcw } from "lucide-react";
import { CAPTIONS, TO } from "@/constants/howItWorks";
import { BEATS, EDGES, H, N, TAG, W } from "./layout";
import { LineTag, Step } from "./Step";
import {
  ExamLock,
  JoinTeam,
  LibraryNode,
  MapNode,
  MentorNode,
  SeenNode,
  SplitCode,
  StudyNode,
  TrophyPop,
  VoiceExamNode,
  VoiceNode,
} from "./StepIcons";
import "./how-it-works.css";

const PURPLE = "rgba(168,85,247,0.8)";
const GREY = "rgba(115,115,115,0.7)";
const DASH = "4 6";
const TRAIL = 90; // length of the glowing beam, in grid units
const EASE = 0.12; // share of the gap to the scroll position closed each frame: the glide
const HOLD = 0.06; // scroll share at each end where nothing moves, so the first and last states can be read

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (onChange) => {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeReduce,
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const edgeProgress = (edge, at) => {
  const from = edge.from ?? 0;
  const to = edge.to ?? 1;
  return clamp01((at - edge.beat - from) / (to - from));
};

/**
 * Desktop-only. The section is 2.6 screens tall and its frame pins while the visitor
 * scrolls through it; scroll progress draws the line and a glowing beam rides its tip.
 *
 * Per frame, only SVG attributes are written (through refs). React re-renders only
 * when a whole beat completes, which is what lights the steps and swaps the caption.
 * The frame loop runs only while the section is on screen.
 */
const HowItWorksDiagram = () => {
  const wrapRef = useRef(null);
  const frameRef = useRef(null);
  const barRef = useRef(null);
  const svgRef = useRef(null);
  const glowId = `hiw-glow-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const reduce = useReducedMotion();
  const [beat, setBeat] = useState(0);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const frame = frameRef.current;
    // Each edge's moving parts, found by the data attributes Edge puts on them.
    const edges = EDGES.map((_, i) => {
      const get = (role) => svgRef.current.querySelector(`[data-edge="${i}"][data-role="${role}"]`);
      return { lit: get("lit"), comet: get("comet"), head: get("head") };
    });
    const lengths = edges.map((p) => p.comet.getTotalLength());
    edges.forEach((p, i) => {
      if (p.lit) p.lit.style.strokeDasharray = `${lengths[i]} ${lengths[i]}`;
      p.comet.style.strokeDasharray = `${TRAIL} ${lengths[i] + TRAIL}`;
    });

    let lastBeat = -1;
    const draw = (progress) => {
      const at = progress * BEATS;
      EDGES.forEach((edge, i) => {
        const { lit, comet, head } = edges[i];
        const k = edgeProgress(edge, at);
        const h = k * lengths[i];
        // Hidden at zero so the round line cap does not leave a dot at the start.
        if (lit) {
          lit.style.strokeDashoffset = lengths[i] - h;
          lit.style.opacity = h > 0 ? 1 : 0;
        }
        const moving = !reduce && k > 0 && k < 1;
        comet.style.opacity = head.style.opacity = moving ? 1 : 0;
        if (moving) {
          comet.style.strokeDashoffset = TRAIL - h;
          const pt = comet.getPointAtLength(h);
          head.setAttribute("cx", pt.x);
          head.setAttribute("cy", pt.y);
        }
      });
      const done = Math.min(BEATS, Math.floor(at + 1e-6));
      if (done !== lastBeat) {
        lastBeat = done;
        setBeat(done);
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
    };

    if (reduce) {
      draw(1);
      return;
    }

    let stickyTop = parseFloat(getComputedStyle(frame).top) || 0;
    const target = () => {
      const span = wrap.offsetHeight - frame.offsetHeight;
      if (span <= 0) return 1;
      const raw = (stickyTop - wrap.getBoundingClientRect().top) / span;
      return clamp01((raw - HOLD) / (1 - 2 * HOLD));
    };

    let cur = target();
    let drawn = -1;
    let raf = 0;
    const tick = () => {
      const t = target();
      cur += (t - cur) * EASE;
      if (Math.abs(t - cur) < 0.0005) cur = t;
      if (cur !== drawn) {
        draw(cur);
        drawn = cur;
      }
      raf = requestAnimationFrame(tick);
    };

    // Opening the page halfway down (reload, #how-it-works) lands in the right state.
    draw(cur);
    drawn = cur;

    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) {
        stickyTop = parseFloat(getComputedStyle(frame).top) || 0;
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(wrap);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduce]);

  const failed = beat >= 3 && beat < 5;
  const passed = beat >= 5;
  const caption = CAPTIONS[beat];

  return (
    <div ref={wrapRef} className="relative h-[260vh] motion-reduce:h-auto">
      <div
        ref={frameRef}
        className="sticky top-[var(--navbar-h,56px)] flex h-[calc(100vh-var(--navbar-h,56px))] flex-col items-center justify-center motion-reduce:static motion-reduce:h-auto"
      >
        {/* Fit the diagram to short screens too, so the whole pinned frame is visible. */}
        <div
          className="relative aspect-[1200/560]"
          style={{ width: "min(100%, max(940px, calc((100vh - 260px) * 2.14)))" }}
        >
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
            <defs>
              {/* userSpaceOnUse: a vertical line has a zero-width box, which would clip its glow away */}
              <filter id={glowId} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {EDGES.map((edge, i) => (
              <Edge key={i} edge={edge} glowId={glowId} index={i} />
            ))}
          </svg>

          <Step at={N.root} to={TO.root} label="Pick a path" sub="Choose your track." icon={MapNode} active current={beat === 0} />
          <Step at={N.study} to={TO.study} label="Study the layer" sub="One layer at a time, in order." icon={StudyNode} side="bottomNarrow" active={beat >= 1} current={beat === 1} />
          <Step at={N.practice} to={TO.practice} label="Practice it" sub="Solve real coding challenges." icon={SplitCode} side="bottomNarrow" active={beat >= 2} current={beat === 2} />
          <Step at={N.library} to={TO.library} label="Code Library" sub="Books for each layer. Your mentor reads them too." icon={LibraryNode} soon active={beat >= 2} current={beat === 2} />
          <Step at={N.voice} to={TO.voice} label="Explain it back" sub="Say it out loud. Your mentor checks you get it." icon={VoiceNode} side="top" soon active={beat >= 2} current={beat === 2} />
          <Step
            at={N.exam}
            to={TO.test}
            label="Pass the test"
            sub="Score 80% to unlock the next layer."
            icon={ExamLock}
            side="right"
            active={passed} current={beat === 5}
            failed={failed}
            noteText={passed ? "86% · unlocked" : failed ? "72% · not yet" : undefined}
            noteTone={passed ? "good" : "bad"}
          />
          <Step at={N.voiceExam} to={TO.exam} label="Voice exam" sub="Explain a layer out loud and get a verified result." icon={VoiceExamNode} side="top" active={beat >= 6} current={beat === 6} />
          <Step at={N.mentor} to={TO.mentor} label="Mentor" sub="Finds your weak spots and helps you retry." icon={MentorNode} active={beat >= 4} current={beat === 4} />
          <Step at={N.teams} to={TO.teams} label="Join a Build Team" sub="Ship real PRs with other learners." icon={JoinTeam} side="top" active={beat >= 7} current={beat === 7} />
          <Step at={N.capstone} to={TO.capstone} label="Capstone" sub="Build and defend a real project." icon={TrophyPop} active={beat >= 7} current={beat === 7} />
          <Step at={N.recruiters} to={TO.recruiters} label="Share your proof" sub="One page for recruiters. You pick what it shows." icon={SeenNode} active={beat >= 8} current={beat === 8} />

          <LineTag at={TAG.verified} icon={BadgeCheck} label="Verified" active={beat >= 6} playClass="hiw-badge" />
          <LineTag at={TAG.retry} icon={RotateCcw} label="Retry" active={beat >= 5} playClass="hiw-spin" />
        </div>

        {!reduce && (
          <div className="mt-16 flex flex-col items-center text-center">
            <div key={beat} className="hiw-fade min-h-[64px]">
              {caption && (
                <>
                  <p className="text-2xl font-[450] tracking-tight text-white">{caption[0]}</p>
                  <p className="mt-1 text-sm text-neutral-400">{caption[1]}</p>
                </>
              )}
            </div>
            <div className={`mt-5 h-0.5 w-64 overflow-hidden rounded-full bg-neutral-800 transition-opacity duration-500 ${caption ? "" : "opacity-0"}`}>
              <div ref={barRef} className="h-full origin-left bg-purple-500" style={{ transform: "scaleX(0)" }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// One line: a grey base, the purple line the scroll draws over it, and the glowing
// beam with its head. Dashed lines reveal a purple dashed copy through a mask, since
// drawing by dash offset would wipe out the dash pattern. A ghost edge is beam only.
function Edge({ edge, glowId, index }) {
  const { d, dashed, ghost } = edge;
  const maskId = `${glowId}-m${index}`;
  const shared = { d, fill: "none", strokeWidth: 1.5, strokeLinecap: "round" };
  return (
    <>
      {!ghost && <path {...shared} stroke={GREY} strokeDasharray={dashed ? DASH : undefined} />}
      {!ghost && !dashed && <path {...shared} stroke={PURPLE} data-edge={index} data-role="lit" style={{ opacity: 0 }} />}
      {!ghost && dashed && (
        <>
          {/* userSpaceOnUse: the default mask box is the path's bounding box, which is
              zero-width for a vertical line and would hide it completely */}
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <path d={d} fill="none" stroke="white" strokeWidth="8" strokeLinecap="round" data-edge={index} data-role="lit" style={{ opacity: 0 }} />
          </mask>
          <path {...shared} stroke={PURPLE} strokeDasharray={DASH} mask={`url(#${maskId})`} />
        </>
      )}
      <path {...shared} stroke="#d8b4fe" strokeWidth={2.5} filter={`url(#${glowId})`} data-edge={index} data-role="comet" style={{ opacity: 0 }} />
      <circle r="4" fill="#fff" filter={`url(#${glowId})`} data-edge={index} data-role="head" style={{ opacity: 0 }} />
    </>
  );
}

export default HowItWorksDiagram;
