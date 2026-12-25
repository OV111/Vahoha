/**
 * The desktop diagram's grid, mirrored top to bottom around the test, which sits dead
 * centre because nothing opens without passing it:
 *
 *                  Explain it back --- Voice exam     Join a Build Team
 *                 /                        |         /                 \
 *   Pick - Study ---- Practice ---- Pass the test ---                   ---- Share proof
 *                 \                        |         \                 /
 *                  Code Library ------ Mentor        Capstone
 *
 * Solid lines are the path every learner walks; dashed lines are optional help.
 * Nodes sit on a fixed 1200x560 grid and the SVG uses the same viewBox, so lines
 * and icons always line up.
 */

export const W = 1200;
export const H = 560;
export const pos = ({ x, y }) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

const MAIN = H / 2;
const ARM = 150; // how far both outer rows sit from the main row; one number keeps them mirrored
const UP = MAIN - ARM;
const DOWN = MAIN + ARM;

export const COL = { root: 80, study: 250, fork: 320, inner: 440, centre: 600, outer: 790, merge: 985, end: 1120 };

export const N = {
  root: { x: COL.root, y: MAIN },
  study: { x: COL.study, y: MAIN },
  practice: { x: COL.inner, y: MAIN },
  voice: { x: COL.inner, y: UP },
  library: { x: COL.inner, y: DOWN },
  exam: { x: COL.centre, y: MAIN },
  voiceExam: { x: COL.centre, y: UP },
  mentor: { x: COL.centre, y: DOWN },
  teams: { x: COL.outer, y: UP },
  capstone: { x: COL.outer, y: DOWN },
  fork: { x: COL.fork, y: MAIN },
  merge: { x: COL.merge, y: MAIN },
  recruiters: { x: COL.end, y: MAIN },
};

// Where the Verified and Retry tags sit: halfway up and down the test's column.
export const TAG = {
  verified: { x: COL.centre, y: MAIN - ARM / 2 },
  retry: { x: COL.centre, y: MAIN + ARM / 2 },
};

const R = 26; // clear space around an icon in grid units, where its lines stop
const D = R * 0.7; // the same distance along a 45-degree line

// Every path is written in the direction the beam travels, because the beam draws
// each one from its start to its end.
const curve = (a, b) => `M ${a.x + R} ${a.y} C ${a.x + 90} ${a.y}, ${b.x - 90} ${b.y}, ${b.x - R} ${b.y}`;

// Leaves the test from its diagonal edge, which keeps the line clear of the tags and label.
const branchOut = (a, b) => {
  const dir = b.y < a.y ? -1 : 1;
  return `M ${a.x + D} ${a.y + dir * D} C ${a.x + 65} ${a.y + dir * 65}, ${a.x + 100} ${b.y}, ${b.x - R} ${b.y}`;
};

const forkOut = (m, b) => `M ${m.x} ${m.y} C ${m.x + 50} ${m.y}, ${m.x + 50} ${b.y}, ${b.x - R} ${b.y}`;

const vertical = (a, b) => {
  const dir = b.y > a.y ? 1 : -1;
  return `M ${a.x} ${a.y + dir * R} L ${b.x} ${b.y - dir * R}`;
};

const mergeIn = (a, m) => `M ${a.x + R} ${a.y} C ${m.x - 50} ${a.y}, ${m.x - 50} ${m.y}, ${m.x} ${m.y}`;

export const BEATS = 8;

/**
 * Each edge draws during one beat of the scroll story. `from`/`to` narrow it to part of
 * that beat (0..1), so the fork leaves only once the main line passes it, and the last
 * line starts when the two merging lines arrive. A `ghost` edge has no line of its own:
 * only the beam travels it (the way back up from the mentor to the test).
 *
 * Beats: 0 pick→study, 1 study→practice + help forks, 2 practice→test (fails),
 * 3 down to the mentor, 4 back up (passes), 5 up to the voice exam,
 * 6 out to team and capstone, 7 merge into "Share your proof".
 */
export const EDGES = [
  { d: curve(N.root, N.study), beat: 0 },
  { d: curve(N.study, N.practice), beat: 1 },
  { d: forkOut(N.fork, N.voice), beat: 1, from: 0.3, dashed: true },
  { d: forkOut(N.fork, N.library), beat: 1, from: 0.3, dashed: true },
  { d: curve(N.practice, N.exam), beat: 2 },
  { d: vertical(N.exam, N.mentor), beat: 3, dashed: true },
  { d: curve(N.library, N.mentor), beat: 3, dashed: true },
  { d: vertical(N.mentor, N.exam), beat: 4, ghost: true },
  { d: vertical(N.exam, N.voiceExam), beat: 5, dashed: true },
  { d: curve(N.voice, N.voiceExam), beat: 5, dashed: true },
  { d: branchOut(N.exam, N.teams), beat: 6 },
  { d: branchOut(N.exam, N.capstone), beat: 6 },
  { d: mergeIn(N.teams, N.merge), beat: 7, to: 0.55 },
  { d: mergeIn(N.capstone, N.merge), beat: 7, to: 0.55 },
  { d: `M ${N.merge.x} ${N.merge.y} L ${N.recruiters.x - R} ${N.recruiters.y}`, beat: 7, from: 0.55 },
];
