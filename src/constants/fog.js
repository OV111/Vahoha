// Copy for the /fog page.

import { FADE_AFTER_DAYS } from "@shared/fog";

const dateOf = (at) => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const FOG_COPY = Object.freeze({
  title: "Your fog",
  intro:
    "Where you have proof, and where nobody knows yet, including you. Only proof clears fog: a check, an exam or an explanation done without AI.",
  retry: "Try again",

  noPath: {
    title: "Pick a path first",
    body: "Your fog map covers the topics of the track you're working toward.",
    cta: "Choose a path",
  },

  summary: {
    goal: "Goal",
    fogged: "fogged",
    foggedHint: "Topics for your goal with no recent proof",
    left: (n, total) => `${n} of ${total} topics still to prove`,
    week: "This week",
    cleared: (n) => `${n} cleared`,
    fading: (n) => `${n} started fading`,
  },

  nextStep: {
    label: "Start here",
    open: "Open",
  },

  states: {
    lit: { label: "Proven", hint: "Proven recently, without AI." },
    weak: { label: "Weak", hint: "Your evidence says this is shaky." },
    fading: { label: "Fading", hint: "Proven before, but no recent proof without AI." },
    fog: { label: "Fog", hint: "No evidence yet. Nobody knows, including you." },
  },

  region: {
    proven: (lit, total) => `${lit} of ${total} proven`,
  },

  evidence: {
    teachBack: ({ score }) => `Explained it back: ${score}%`,
    examMissed: ({ score }) => `Missed in an exam that scored ${score}%`,
    confused: ({ count }) => (count === 1 ? "Got it wrong or confused once" : `Got it wrong or confused ${count} times`),
    layerPassed: ({ at }) => (at ? `Layer exam passed on ${dateOf(at)}` : "Layer exam passed"),
  },

  panel: {
    emptyTitle: "Pick a block",
    emptyBody: "Each block is one topic your goal needs. Pick one to see the evidence and how to clear it.",
    evidence: "Evidence",
    noEvidence: "Nothing yet. Vahoha hasn't seen you use this.",
    lastProof: (days) =>
      days === 0 ? "Proven today" : days === 1 ? "Last proven 1 day ago" : `Last proven ${days} days ago`,
    actions: {
      fog: "Clear it: 2-minute check",
      weak: "Fix it",
      fading: "90-second rep",
      lit: "Prove it again",
    },
    soon: "Coming soon",
    askMentor: "Ask the mentor",
    close: "Close",
    mentorPrompt: (title, state) =>
      `My fog map says "${title}" is ${state.toLowerCase()} for me. What should I check first?`,
  },

  decayNote: `Proven skills start fading after ${FADE_AFTER_DAYS} days without new proof.`,
});
