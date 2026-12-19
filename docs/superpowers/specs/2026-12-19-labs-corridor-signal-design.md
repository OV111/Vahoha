# Labs corridor: "Signal" redesign

## Why
The corridor on `/labs` (the line down the middle, the 10 connectors and the numbered
door circles) feels flat, and each room tints its connector and circle a different
colour, which looks busy. The owner wants this part to feel modern and futuristic,
with an animation on the first scroll. The room cards are fine and stay as they are.

## Goals
- One colour for the whole corridor (purple). Room colours stay only inside the cards.
- The corridor reacts to scroll: a lit line fills down as the page scrolls, and each
  room "turns on" when the light reaches it.
- Works on mobile (corridor on the left edge) and desktop (corridor in the middle).

## Non-goals
- No change to the cards, the dot swarm, the hero, routes or data.
- No looping, always-on animation.

## Anti-goals
- Anything that fights the dot swarm for attention or drops frames while scrolling.
- Motion for people who asked for less: with reduced motion, everything shows lit and still.

## Approaches
- **A. Signal (picked).** Dim hairline; a purple fill tied to scroll position with a
  soft glowing tip. Doors light up, connectors draw out and cards fade in as the
  fill reaches them. Lit state stays once reached.
- B. Circuit: angled traces with looping pulses. Rejected: always moving, competes
  with the dot swarm.
- C. Clean only: one colour plus a fade-in. Rejected: tidy but not futuristic.

## Design
- Base line: thin neutral hairline (`white/10`), full height of the corridor.
- Lit line: purple gradient on top, its height follows scroll progress through the
  corridor (`useScroll` from `motion/react`, target = the corridor). A small blurred
  purple glow sits at its tip.
- Doors: dark circle with a neutral border and grey number; when reached, border and
  number turn purple with a soft glow. "Reached" = the lit tip has passed the door's
  centre, and it never un-lights while scrolling back up (first-scroll reveal).
- Connectors: start at zero width, grow to full width when their door is reached
  (scale on the x axis from the corridor side).
- Cards: fade and rise a few pixels when their door is reached. Hover/focus and the
  dot swarm unchanged.
- Reduced motion: lit line full, every door lit, connectors full, cards visible.
- `room.accent.line` stops being used by the corridor (cards still use the rest of `accent`).

## Left to the builder
Exact durations, glow sizes and the scroll offsets, tuned by eye in the browser.
