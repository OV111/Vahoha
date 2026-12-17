import { FEATURES } from "@/constants/features";

// Where each step leads. The layer test and the voice exam both live inside a
// layer, so they open the roadmaps, where the layer is picked. "Get seen" goes to the
// candidates list when that feature is on, otherwise to the user's own profile.
export const TO = {
  root: "/roadmaps",
  study: "/roadmaps",
  practice: "/coding-challenges",
  library: "/libs",
  voice: "/roadmaps",
  test: "/roadmaps",
  exam: "/roadmaps",
  mentor: "/mentor",
  teams: "/teams",
  capstone: "/capstone",
  recruiters: FEATURES.candidates ? "/candidates" : "/my-profile",
};

// The caption under the desktop diagram, one per number of beats the scroll has
// completed (0..8). Must stay in step with the beats in how-it-works/layout.js.
export const CAPTIONS = [
  ["Pick a path", "Choose your track."],
  ["Study the layer", "One layer at a time, in order."],
  ["Practice it", "Solve real coding challenges. Explaining it back and the Code Library help too."],
  ["Take the test", "72%. Not yet, so the next layer stays locked."],
  ["Your mentor finds the gaps", "It knows which questions you missed and helps you fix them."],
  ["Pass the test", "86%. The next layer opens."],
  ["Voice exam", "Explain the layer out loud and get a verified result."],
  ["Build for real", "Ship PRs with a Build Team and defend a capstone."],
  ["Get seen by recruiters", "Every PR and project becomes public proof."],
];

// The three acts of the story, shared by the diagram and the phone list.
export const PHASES = { learn: "Learn", prove: "Prove it", seen: "Get seen" };
