# How it works: desktop diagram redesign

## Why

The owner wants the desktop "How it works" diagram to have a more modern animation, simpler code, and its own folder. The phone list stays as it is.

## Goals

- Keep all 11 steps and today's mirrored layout: Pick a path, Study the layer, Practice it, Explain it back (Soon), Code Library (Soon), Pass the test, Voice exam, Mentor, Join a Build Team, Capstone, Get seen by recruiters. The Verified and Retry tags stay too.
- Replace the 8-beat timer with a scroll-driven story (approved mockup `mix-beam-scroll.html`):
  - The section pins while the visitor scrolls through it (about 2.6 screens tall).
  - Scroll progress draws the purple line. A glowing beam head travels at each tip and glides to a stop rather than jumping.
  - A big caption under the diagram names the current beat. A thin progress bar sits below it.
  - Scrolling back rewinds it. Past the end, the diagram stays fully lit.
- Clean folder: `src/components/home/how-it-works/`.

## The story, beat by beat

Lines that run in the same beat draw in parallel.

1. Pick a path → Study the layer
2. Study → Practice, while the dashed help forks to Explain it back and Code Library
3. Practice → Pass the test. It fails ("72% · not yet")
4. Test → Mentor down the dashed line, with Code Library → Mentor
5. Mentor → back up to the test. Retry spins, and it passes ("86% · unlocked")
6. Test → Voice exam up the dashed line, with Explain it back → Voice exam. Verified pops
7. Test → Join a Build Team and Capstone
8. Team and Capstone merge → Get seen by recruiters, and the rings ripple

## Non-goals

- No changes to the phone list or the "Browse the roadmaps" button.
- No new or removed steps.

## Anti-goals

- No hijacking of the scroll wheel. The section only pins with `position: sticky`.
- No jank. Each frame writes SVG attributes through refs, and React re-renders only when the beat changes.
- No cost when the section is off screen. The frame loop runs only while the section is near the viewport.

## Approaches considered

1. **Light beam on a timer.** Lively, but the visitor has no control over it.
2. **Scroll-driven line with a caption.** The visitor controls it, but on its own it looks flat.
3. **Spotlight cards.** Modern, but it loses the map shape.

**Picked:** a mix of 1 and 2. The owner chose this.

## Decisions

- Desktop only (`lg` and up), mounted exactly as today. Prerender and phones still get the list.
- Reduced motion: no pinning and no beam. The diagram shows fully lit at normal height.
- The diagram drops the `motion` library. The custom icon moves (`</>` split, team join, trophy pop, rings, lock, Retry spin, Verified pop) become CSS transitions and keyframes toggled by state classes.
- Copy (beat captions) goes in `src/constants/howItWorks.js`. Links still come from `TO`.

## Files

```
src/components/home/how-it-works/
  HowItWorks.jsx         section, title, phone list, CTA (moved, unchanged)
  HowItWorksDiagram.jsx  pinned section, scroll progress, frame loop, caption
  Step.jsx               one step circle with its label and lit state
  StepIcons.jsx          the animated icons
  layout.js              grid size, node positions, line paths, beats
```

`src/pages/Home.jsx` updates its import. `SoonTag` stays in `home/`.
