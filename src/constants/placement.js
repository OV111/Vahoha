// Copy for the placement flow (docs/product/PLACEMENT.md).

export const PLACEMENT_COPY = {
  back: "Back to the roadmap",
  eyebrow: "Find your level",
  choiceTitle: "Where do you want to start?",
  choiceBody: "Start from the beginning, or show what you already know and start higher.",
  newTitle: "I'm new to this",
  newBody: "Start at layer 1 and go layer by layer.",
  levelUpTitle: "I already know some of this",
  levelUpBody: "About 20 minutes. You explain, show your code and make a call. No quiz.",
  planTitle: "Three short parts",
  planBody: "Nothing here unlocks or locks a layer. It only finds the best place for you to start.",
  start: "Start",
  next: "Next",
  explainTitle: "Explain it in your own words",
  explainHint: "Talk like you would to a teammate. About a minute is enough.",
  record: "Record",
  stop: "Stop",
  grading: "Checking your explanation",
  repoTitle: "Show your own code",
  repoBody: "Link a public repo you built. We read what it is made of, then ask you about your choices.",
  repoPlaceholder: "https://github.com/you/your-project",
  scan: "Scan repo",
  scanning: "Reading the repo",
  skipRepo: "I don't have one yet",
  judgmentTitle: "Make the call",
  judgmentReason: "Why this one? Name what you'd risk.",
  judgmentConfidence: "How sure are you?",
  submit: "Submit",
  resultTitle: "Your starting point",
  resultUnlockNote: "Placement recommends where to start. Layers still open by passing their tests, so you can take the tests for the layers before it back to back.",
  openLayer: "Open this layer",
  weakTitle: "Worth a look first",
  ladderTitle: "What we saw, layer by layer",
  preview: "Preview with sample data. Jump to a step:",
};

export const PLACEMENT_STEPS = [
  { id: "explain", label: "Explain" },
  { id: "repo", label: "Your repo" },
  { id: "judgment", label: "Judgment" },
  { id: "result", label: "Result" },
];

// Must match the stage names in docs/product/PLACEMENT.md.
export const PLACEMENT_STAGES = ["Beginner", "Junior", "Mid", "Senior"];
