# How it works: desktop diagram Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the desktop "How it works" timer animation with a scroll-driven beam story. Keep all 11 steps, and move the section into its own folder.

**Architecture:** A tall wrapper (`260vh`) holds a sticky pinned frame. A `requestAnimationFrame` loop runs only while the wrapper intersects the viewport. On each frame it:
- reads the scroll progress
- eases toward it
- writes SVG dash offsets and beam-head positions through refs

React state changes only when the completed-beat count changes, and that count drives the step states and the caption. The `motion` library is dropped from the diagram; icon moves are CSS keyframes.

**Tech Stack:** React 19, Tailwind v4, lucide-react, plain CSS keyframes.

**Spec:** `docs/superpowers/specs/2026-12-18-how-it-works-desktop-design.md`

## Global Constraints

- Desktop only (`lg` = 1024px and up). The phone list and CTA are unchanged.
- All 11 steps and today's 1200x560 grid positions are kept.
- Reduced motion: no pin, no beam, final state fully lit.
- No new tests (AGENTS.md: no new tests during churn). Verify with `npm run lint`, `npm run build` and the browser.
- Copy goes in `src/constants/howItWorks.js`.

## Review Focus

- Short laptop screens (768px tall): the pinned frame must fit, and labels must not overlap. Cap the diagram width by viewport height and use 120px labels.
- Scrolling fast or jumping with an anchor link (`#how-it-works`): the state must catch up, with no stuck half-drawn lines.
- Scrolling back up: everything rewinds, and the icon animations replay on the next pass.
- Leaving the section or switching tabs: the frame loop stops.
- Prerender or SSR: no `window` access during render.

---

### Task 1: Layout data and copy

**Files:**
- Create: `src/components/home/how-it-works/layout.js`
- Modify: `src/constants/howItWorks.js`

**Produces:**
- `W, H, R, N` (node centres), `COL`, `MAIN`, `ARM`.
- `EDGES: Array<{ d: string, beat: 0..7, from?: number, to?: number, dashed?: boolean, ghost?: boolean }>`
- `BEATS = 8`
- `CAPTIONS`, exported from `@/constants/howItWorks` as an array of 9 `[title, body]` pairs, indexed by completed beats 0..8.

- [ ] Move the grid, node positions and path builders (`curve`, `branchOut`, `forkOut`, `vertical`, `mergeIn`) from the old diagram as they are.
- [ ] Define the edges per the spec's beats:
  - The fork edges run over `from: 0.3`.
  - In beat 7, the merges run over `to: 0.55` and the final line over `from: 0.55`.
  - The return line from Mentor to the test is `ghost` (beam only).

### Task 2: Icons, Step, CSS

**Files:**
- Create: `StepIcons.jsx`, `Step.jsx`, `how-it-works.css` in the new folder

**Produces:**
- Step: `Step({ at, to, label, sub, icon, side, active, tone?: "fail", soon, note?: { text, tone: "bad"|"good" } })`
- `LineTag({ at, icon, label, active, play })`
- Icons taking `{ active }`: `SplitCode`, `JoinTeam`, `TrophyPop`, `SeenPing`, `ExamLock`, plus static ones.

- [ ] Port the icons, swapping motion variants for CSS classes:
  - split code: brackets apart, then back
  - join team: second person slides in
  - trophy: pops
  - rings: ping
  - Retry: spins once
  - Verified: pops
  - fail: shakes

### Task 3: Diagram and section

**Files:**
- Create: `how-it-works/HowItWorksDiagram.jsx`
- Move: `home/HowItWorks.jsx` → `how-it-works/HowItWorks.jsx`
- Delete: the old `home/HowItWorksDiagram.jsx`
- Modify: `src/pages/Home.jsx:8`

- [ ] Write the wrapper (`h-[260vh] motion-reduce:h-auto`) with a sticky frame at `top: var(--navbar-h)`.
- [ ] Measure each edge's length once.
- [ ] Write the frame loop, gated by an IntersectionObserver. Progress formula:
  `p = clamp(((stickyTop - rect.top) / (wrapper.offsetHeight - frame.offsetHeight) - 0.06) / 0.86)`
  The ease is `cur += (p - cur) * 0.12`.
- [ ] Track the beat count in state (`Math.min(8, Math.floor(cur * 8))`) and derive step states from it, as in the spec.
- [ ] Add the caption and progress bar.
- [ ] Verify: `npm run lint`, then `npm run build`, then check by eye in the browser at 1440x900 and 1280x720.
