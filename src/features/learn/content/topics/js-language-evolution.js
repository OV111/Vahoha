import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, runnable, source, outputOrCaption, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable,
  ...(Array.isArray(outputOrCaption) ? { output: outputOrCaption } : { caption: outputOrCaption }),
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "js-language-evolution",
  title: "How JavaScript evolves: proposals and the spec",
  mystery:
    "Array.prototype.at() didn't exist in 2021 and is everywhere in 2026. Object.groupBy went from 'stage 3 idea' to Baseline in two years. Who decides what JavaScript becomes — and how do you read the document that decides?",
  minutes: 15,
  lang: "js",
  requires: ["js-engine"],

  shortAnswer:
    "JavaScript is standardized by TC39 through a staged proposal process: stage 0 (idea) → stage 4 (in the spec). tc39.es publishes the living spec; proposals live on GitHub with stage labels, championed by implementers. Features reach browsers only after multiple engines ship them — hence the Baseline concept for safe adoption.",

  ideas: [
    { id: "tc39-process", text: "TC39 moves proposals through stages 0–4; only stage 4 is 'in the language'" },
    { id: "stages-meaning", text: "Each stage means something different: idea, spec text, implementation, shipped" },
    { id: "reading-spec", text: "tc39.es is the spec — dense but authoritative; sections map to language areas" },
    { id: "baseline", text: "Baseline = feature supported across all major engines for 30 months — safe to use" },
    { id: "proposal-tracking", text: "Finished proposals and their status live on GitHub under tc39/proposals" },
  ],

  misconceptions: [
    {
      id: "chrome-decides",
      belief: "Whatever Chrome ships becomes JavaScript",
      correction: "V8 implements proposals, but TC39 standardizes them. A feature exists in the language only when the spec says so — Chrome can ship stage-3 features early, but they're not standard yet.",
    },
    {
      id: "stage4-instant",
      belief: "Once a proposal hits stage 4, all browsers support it immediately",
      correction: "Stage 4 means 'in the spec'. Browsers ship at their own pace — that's why Baseline exists: it tracks actual cross-browser support, not spec status.",
    },
    {
      id: "spec-readable",
      belief: "The ECMAScript spec is written for humans to learn from",
      correction: "It's a formal contract for implementers — precise algorithms, not tutorials. Read it to resolve edge cases, not to learn the language.",
    },
    {
      id: "polyfill-free",
      belief: "New features always need polyfills",
      correction: "Syntax can't be polyfilled reliably; built-ins often can (core-js). Whether you need one depends on your browserslist targets, not the feature's age alone.",
    },
  ],

  sections: [
    {
      id: "process",
      title: "The TC39 pipeline: stages 0 to 4",
      simpler:
        "Think of a bill becoming law: committee discussion (stage 0-1), drafted text (stage 2), signed but not yet effective (stage 3), and finally in force everywhere (stage 4).",
      blocks: [
        text(
          "process-1",
          `TC39 (Ecma International's technical committee) meets regularly; proposals are championed by members and tracked on GitHub at **tc39/proposals**.

- **Stage 0** — an idea worth exploring. No spec text required.
- **Stage 1** — a proposal with a champion and rough shape; early experiments welcome.
- **Stage 2** — a complete spec draft exists; implementers can start.
- **Stage 3** — the design is done and browsers are implementing; the proposal is 'finished' pending web reality.
- **Stage 4** — ratified into ECMA-262. Done — the feature IS JavaScript.

Most proposals die before stage 4. Shipping browsers can ship stage 3 features early (V8 does), which is why 'in Chrome' ≠ 'standard'.`,
        ),
        code(
          "process-code",
          "js",
          true,
          `// Where recent features sit in the pipeline
const features = [
  { name: "Array.prototype.at", stage: 4, baseline: true },
  { name: "Object.groupBy", stage: 4, baseline: "newly" },
  { name: "Iterator helpers", stage: 4, baseline: "newly" },
  { name: "Explicit resource management", stage: 3, baseline: false },
];
for (const f of features) {
  console.log(f.name + ": stage " + f.stage +
    (f.baseline ? " — in the spec" + (f.baseline === "newly" ? " (Baseline New)" : "") : " — not standard yet"));
}`,
          [
            "Array.prototype.at: stage 4 — in the spec",
            "Object.groupBy: stage 4 — in the spec (Baseline New)",
            "Iterator helpers: stage 4 — in the spec (Baseline New)",
            "Explicit resource management: stage 3 — not standard yet",
          ],
          "Stage tells you the spec status; Baseline tells you browser reality — you need both",
        ),
        question(
          "process-q",
          "stages-meaning",
          "A feature works in Chrome and Firefox but isn't in ECMA-262 yet. Its stage is most likely…",
          {
            three: "Stage 3 — implementations exist, spec nearly final",
            four: "Stage 4 — it's already standard",
            zero: "Stage 0 — just an idea",
          },
          "three",
          "Stage 3 means the design is complete and engines are implementing. Stage 4 requires the spec text to be ratified — browser support can precede it.",
        ),
      ],
    },
    {
      id: "reading-spec",
      title: "Reading the spec without drowning",
      simpler:
        "The spec is a legal contract, not a tutorial. You don't read it cover to cover — you look up the clause for the exact edge case the tutorial glossed over.",
      blocks: [
        text(
          "spec-1",
          `**tc39.es** hosts the living ECMAScript spec — every clause numbered (e.g. 21.1.3.15 for Array.prototype.at). Structure:

- **Clauses 1–6**: scope, conformance, types — the formal machinery.
- **Clauses 7–16**: the language itself — syntax-directed operations.
- **Clauses 17–28**: standard library — Object, Array, Promise, etc.

How to actually use it:
- Search for the method name; each entry has algorithm steps ('Let O be ? ToObject(this value)'…).
- The **spec prose is precise**: 'abrupt completion' means throw, '? ' means 'if this throws, propagate'.
- **MDN is the readable layer** — use it first; drop to the spec when MDN says 'see spec' or behavior is ambiguous.
- **proposal-spec.html** on tc39/proposals GitHub repos shows stage 2-3 drafts.`,
        ),
        compare(
          "spec-compare",
          `// MDN: 'at() takes an integer index'
// ...but what about at(1.9)? at(-0)? at(NaN)?`,
          `// spec 23.1.3.32: ToIntegerOrInfinity is applied
// 1.9 -> 1, -0 -> 0, NaN -> 0 — precise answers`,
          "The spec resolves the edge cases MDN summarizes. Learn the language from MDN; settle disputes with tc39.es.",
        ),
        question(
          "spec-q",
          "reading-spec",
          "You need the exact behavior of Array.prototype.with() on a frozen array. Best source?",
          {
            spec: "tc39.es clause for the method — it defines the algorithm step by step",
            mdn: "MDN alone — it's always complete",
            blog: "A blog post about the feature",
          },
          "spec",
          "MDN summarizes; the spec defines. For edge cases like frozen receivers, the algorithm steps are the authority.",
        ),
      ],
    },
    {
      id: "baseline",
      title: "Baseline: when 'new' means 'safe'",
      simpler:
        "Baseline is the 'new-but-proven' shelf at the library: a feature that has worked in all major browsers for 30 months is considered safe to use without a fallback.",
      blocks: [
        text(
          "baseline-1",
          `web-features explorer (web-platform-dxs.github.io/web-features) and Baseline labels tell you real-world support:

- **Baseline Widely available** — all major engines, ≥30 months. Use freely.
- **Baseline Newly available** — just crossed all engines. Still fresh — check your analytics.
- **Limited availability** — not everywhere yet; needs a polyfill or fallback for some users.

The 30-month rule matters: it means two release cycles of bug fixes have passed. Newly-available features work but may still have edge-case bugs the ecosystem hasn't surfaced.

Pair this with your **browserslist** — Baseline tells you what's safe generally; your analytics tell you what YOUR users actually run.`,
        ),
        question(
          "baseline-q",
          "baseline",
          "Object.groupBy reached stage 4 and all browsers shipped it within a year. Is it Baseline?",
          {
            newly: "Baseline Newly available — all engines yes, but under 30 months",
            widely: "Baseline Widely available — safe for everyone",
            no: "Not Baseline — stage 4 isn't enough",
          },
          "newly",
          "Baseline Newly = all major engines support it, but less than 30 months have passed. Widely needs the 30-month soak.",
        ),
        realCase(
          "iterator-adoption",
          "The feature that shipped before its browsers",
          "A codebase adopted Iterator helpers the week they hit stage 4, assuming 'standard = supported'.",
          "Users on slightly older Safari hit 'helpers.map is not a function' in production.",
          "Stage 4 means spec-complete, not deployed-everywhere. Baseline Newly availability lagged the spec by months.",
          "Switched to checking Baseline labels and browserslist targets before adopting — features now gated on actual support data, not spec status.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Deciding whether a new JS feature is safe to adopt",
      "Looking up exact spec behavior for edge cases",
      "Following a proposal you're interested in",
    ],
    avoid: [
      "Learning JavaScript fundamentals — MDN tutorials are better",
      "Browser-engine internals beyond what the spec defines",
    ],
  },

  explain: {
    prompt: "Explain the difference between a stage-4 proposal and a Baseline feature.",
    modelAnswer:
      "Stage 4 means the proposal is ratified into ECMA-262 — it's officially JavaScript. Baseline tracks real browser support: Widely available needs all major engines plus 30 months of soak time. A feature can be stage 4 but not yet Baseline — spec-complete doesn't mean deployed everywhere.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-stage4",
      "tc39-process",
      "What does stage 4 mean for a proposal?",
      {
        spec: "It's ratified into the ECMAScript spec — officially JavaScript",
        chrome: "Chrome ships it",
        idea: "It's just an idea",
      },
      "spec",
      "Stage 4 = in ECMA-262. Browser support follows separately — that's why Baseline exists.",
    ),
    reviewQuestion(
      "rq-stage3",
      "stages-meaning",
      "A feature works in Chrome and Firefox but isn't in the spec. Likely stage?",
      {
        three: "Stage 3 — design complete, engines implementing",
        four: "Stage 4 — spec ratified",
        two: "Stage 2 — spec draft only",
      },
      "three",
      "Stage 3 = finished design with implementations underway; stage 4 requires spec ratification.",
    ),
    reviewQuestion(
      "rq-spec",
      "reading-spec",
      "When should you read tc39.es instead of MDN?",
      {
        edge: "For exact edge-case behavior the summary glosses over",
        learn: "To learn JavaScript from scratch",
        never: "Never — MDN is always enough",
      },
      "edge",
      "MDN is the readable layer; the spec's algorithm steps are the authority for edge cases.",
    ),
    reviewQuestion(
      "rq-baseline",
      "baseline",
      "Baseline Widely available requires…",
      {
        soak: "All major engines + 30 months of support",
        stage: "Just stage 4 status",
        chrome: "Only Chrome support",
      },
      "soak",
      "Widely = all engines AND ≥30 months. Newly = all engines but under 30 months.",
    ),
    reviewQuestion(
      "rq-polyfill",
      "baseline",
      "Which statement about polyfills is true?",
      {
        syntax: "Syntax can't be polyfilled reliably; built-ins often can",
        never: "Polyfills are never needed",
        always: "Every new feature needs one",
      },
      "syntax",
      "New syntax (like ?.) can't be polyfilled; new built-in methods often can via core-js — depends on targets.",
    ),
  ],

  summary: [
    "TC39 standardizes JS via staged proposals (0–4); stage 4 = in ECMA-262.",
    "Stages mean: idea → championed → spec draft → implementing → ratified.",
    "tc39.es is the authoritative spec; MDN is the readable layer — use spec for edge cases.",
    "Baseline Widely = all engines + 30 months; Newly = all engines, fresh.",
    "Browser support lags spec status — check Baseline and your browserslist, not just stage.",
    "Proposals are tracked on GitHub at tc39/proposals.",
  ],

  sources: [
    { label: "tc39.es — ECMAScript spec", url: "https://tc39.es/ecma262/" },
    { label: "GitHub — tc39/proposals", url: "https://github.com/tc39/proposals" },
    { label: "MDN — JavaScript technologies overview", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript" },
    { label: "web-features — Baseline explorer", url: "https://web-platform-dx.github.io/web-features/" },
    { label: "MDN — Baseline", url: "https://developer.mozilla.org/en-US/docs/Glossary/Baseline" },
    { label: "TC39 — Process document", url: "https://tc39.es/process-document/" },
  ],
};
