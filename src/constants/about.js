import { Lock, Target, Bot } from "lucide-react";

// Copy for the About page (src/pages/About.jsx), following VISION.md.
// Everything here must be true today: no invented user counts, and status items
// only for work that's built or actually planned.

export const ABOUT_PILLARS = [
  {
    icon: Lock,
    title: "Roadmaps you have to earn",
    body: "Every layer is locked until you pass a server-graded test on the one before it. No checkbox to tick, no skipping ahead.",
  },
  {
    icon: Target,
    title: "Your weak spots, not a score",
    body: "Fail a test and you see exactly which topics you missed, so you review those instead of starting over.",
  },
  {
    icon: Bot,
    title: "A mentor that knows your journey",
    body: "The mentor can see your path, test history and weak spots. It guides you to the answer instead of handing it over.",
  },
];

export const ABOUT_AUDIENCE = [
  "Self-taught developers who want proof they're job-ready",
  "Career switchers and bootcamp grads filling gaps in what they learned",
  "Early-career devs who want an honest signal of what they don't know yet",
];

export const ABOUT_STATUS = [
  {
    done: true,
    label: "Gated roadmaps",
    desc: "Layer-by-layer paths; each layer unlocks only after a server-graded test.",
  },
  {
    done: true,
    label: "Learn topics",
    desc: "Interactive written lessons with code you run in the page and questions on every idea. MERN, PERN, Python, JavaScript and backend paths go deepest.",
  },
  {
    done: true,
    label: "Labs",
    desc: "Hands-on tasks next to the lessons: fix broken code, write it yourself, review what an AI wrote. Plus the Foundations room.",
  },
  {
    done: true,
    label: "Mentor",
    desc: "Grounded in your progress, test history and weak spots. It guides you instead of handing over the answer.",
  },
  {
    done: true,
    label: "Your fog",
    desc: "A map of where you have proof and where you don't. Only a check, an exam or an explanation done without AI clears it.",
  },
  {
    done: true,
    label: "Find your level",
    desc: "Already know some of a path? Explain, show your code and make a call to start higher. No quiz.",
  },
  {
    done: true,
    label: "Voice exams",
    desc: "Explain a layer out loud and get graded on your understanding.",
  },
  {
    done: true,
    label: "Judgment simulator",
    desc: "Run a realistic incident, make calls under pressure, see the consequences and get a debrief.",
  },
  {
    done: true,
    label: "Coding challenges",
    desc: "Practice problems you solve in the browser, tied to your current layer.",
  },
  {
    done: true,
    label: "Capstones & certificates",
    desc: "Build a real project, defend it under a timer, and earn a certificate anyone can verify.",
  },
  {
    done: true,
    label: "Build Teams & Project Maps",
    desc: "Build with others, with every member's part reviewed and rated. Draw how a system fits together, or scan a repo to start one.",
  },
  {
    done: false,
    label: "Every path written",
    desc: "Learn topics and labs for every layer of every path, starting with the most popular ones.",
  },
  {
    done: false,
    label: "A mentor that diagnoses",
    desc: "Every question you ask becomes evidence: the mentor spots gaps and knowledge that is fading, and sends you to the right review.",
  },
  {
    done: false,
    label: "Deeper judgment practice",
    desc: "Spoken reasoning graded like the voice exam, scenarios built on your own project, and harder levels.",
  },
  {
    done: false,
    label: "Proof that travels",
    desc: "An evidence profile that shows each skill with the work behind it, which you can choose to share with recruiters.",
  },
];
