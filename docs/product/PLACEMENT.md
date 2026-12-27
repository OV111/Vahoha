# Placement: finding a learner's real level

Status 2026-12-13: idea and plan, nothing built. Product decisions in "Open decisions" belong to the owner.

Related: the free **Fog Check** (`docs/product/FOG.md`) is placement's public front door. Both produce the same evidence into `learnerMastery`, and a placement result clears fog on the map.

## Why

Two kinds of learner arrive:

1. **Learning something new.** Picks a track, starts at layer 1.
2. **Levelling up.** Already knows part of a track and doesn't want to sit through layers they know.

Today the app can't tell them apart. Onboarding only shows tours, and layers unlock strictly in order, each by a passed exam. A strong developer must pass every exam from layer 1 to reach where they belong.

A quiz is not a good way to find a level: answers can be guessed or pasted from an AI. Placement should look at things the learner **produces**.

## The three signals

1. **Explain aloud, on the key topics.** For the track the learner wants, pick the important topics of its layers and ask them to explain each in about a minute. Graded against the topic's `ideas` (every topic already has `ideas` and `explain.modelAnswer`). Start in a middle layer and move up or down depending on the result, so a placement is 4 to 6 explanations, not a test of every layer.
2. **Repo scan, then explain it.** The learner links their own repo. The scan (`backend/modules/system-map/services/scanService.js`) finds what it is built from. The learner then explains why it is built that way, with follow-up questions drawn from the scan. Real code is the strongest signal of level.
3. **Judgment case.** A scenario for the track where the learner picks a decision and defends it (`docs/product/JUDGMENT_SIMULATOR.md`). It shows mid-level thinking that facts questions can't: trade-offs, risk, what they'd do under pressure.

## What it produces

- A **recommended start layer** for the track, the weak spots found, and a short written summary.
- A stage name (Beginner, Junior, Mid, Senior) **derived from verified evidence**, never typed in by the learner.
- It is evidence for `learnerMastery` through `recomputeMastery`. No second score.

## Rules that must not break

- **Placement never unlocks a layer.** Layer N+1 opens only on a passed exam stored server-side (`services/progress/layerUnlock.js`). Placement only recommends. How a learner skips ahead is decided in "Open decisions".
- **No stage is self-claimed**, and no XP levels (XP measures effort, never proof).
- **Untrusted text** (spoken transcripts, repo content, the learner's reasons) is fenced before it reaches the model, like the voice exam and the judgment simulator.
- **Answer keys, rubrics and scenario quality scores stay on the server.**

## What exists and what is missing

| Piece | Today | Needed |
|---|---|---|
| Explain aloud | Voice exam grades a whole layer. Rubrics are reviewed for 15 fullstack paths only. No reviewed rubric means no exam. | A per-topic spoken explanation, graded against the topic's `ideas`, plus a marker for which topics are "key" (2 to 3 per layer). |
| Repo scan | Built in the system map. | Reuse it, add "explain your repo" questions built from what the scan found. |
| Judgment case | One scenario (backend startup). Feeds nothing today. | A starter scenario per track, and the decision that it counts as evidence (decision 4 in `JUDGMENT_SIMULATOR.md`). |
| Entry fork | None. | "New to this" or "levelling up", then the target track. |
| Result | None. | Start layer, weak spots, stage, written to mastery. |
| Skipping ahead | Only passing each exam in order. | See open decisions. |

## Build order (smallest slice first)

1. **One track, explain aloud only.** Entry fork, 4 to 6 key topics of one track, a recommended start layer. Use the track that has the most written topics and reviewed rubrics.
2. **Judgment case** for that track, counted into the result.
3. **Repo scan and explain it.**
4. **Skipping ahead** (decision below), once real learners show the wait is a problem.
5. More tracks, one at a time, as topics and rubrics are written.

## Open decisions (owner)

- **How a placed learner moves on.**
  - A. Recommend only. They start at the suggested layer but still pass each exam in order. Smallest change.
  - B. Test-out exams: they take the exam of their layer directly, and passing credits the layers below it. Needs a change to the unlock rule.
  - C. Placement credits lower layers automatically. Breaks "only an exam unlocks", so not recommended.
- **Free or Pro.** Placement costs Whisper and Groq calls per learner. Pricing is the owner's call.
- **Which topics are "key".** Chosen by hand per layer, or marked in the roadmap JSON.
- **Retaking.** How often a learner can redo placement, and whether a new result replaces the old.

## Not needed now

Proctoring or webcam (nothing is unlocked, so a faked result costs little), a public stage badge, AI-written scenarios, placement for every track at once.
