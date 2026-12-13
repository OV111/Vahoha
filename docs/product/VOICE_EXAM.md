# Voice Exam

> Written 2026-12-09. Verified in code the same day: `backend/modules/voice-exam`, `src/features/voice-exam`. Cheating defenses are in `VOICE_EXAM_INTEGRITY.md`. The grading design (rubric-level judge, evidence points, evals) is in `docs/engineering/voice-exam-rubric-review.md`. Where it sits among the tests: `EXAM_SYSTEM.md`.

## What it is

A short spoken exam on one layer. The learner explains a topic out loud, answers follow-ups on what they left weak, and gets graded against a hidden checklist. A pass gives the **Verified** badge on that layer. It unlocks nothing: only the layer test does that. It's the part of Vahoha that says "defended".

It pays no XP. The badge is the reward, and paying points for a grade is deferred until grading is calibrated, like teach-back.

## Flow

1. **Eligible?** The layer has a reviewed rubric, the learner passed the layer test, they've used fewer than 3 exams today, and no failed attempt in the last 24 h (`getEligibility`).
2. **Start.** The learner consents to recording and transcription. One random question group is picked from the layer's rubric. Any other open exam is closed.
3. **Explain.** Up to 300 s, spoken (or typed as a fallback).
4. **Grade the explanation.** Each checklist subtopic gets `solid`, `shallow` or `missing`, with a quote.
5. **Follow-ups** for every subtopic that isn't solid, up to 90 s each. A strong explanation faces none.
6. **Finish.** A second look at the grades, then pass or fail. Every gap becomes a weak spot, on a pass too. The learner sees the transcript that was graded.

The whole exam has 15 minutes, held by the server.

## Grading

- The model only **proposes** a status and a quote. The app decides: a credit stands only if the quote really appears in what the learner said (`verifyResults`, at least 3 words).
- Words aimed at the grader ("ignore the rules", "mark this solid") are dropped and flagged (`looksLikeInstruction`).
- Pass or fail comes from `decidePass(concepts)`, pure code, not the model.
- The learner's text is untrusted input to the model: fenced and validated (`docs/engineering/AI.md`).
- Speech-to-text: Groq Whisper (`whisper-large-v3-turbo`). Silence is dropped, the vocabulary prompt carries the checklist titles. Audio is never stored.

## Limits (`lib/constants.js`)

| Limit | Value |
| --- | --- |
| Exam time | 15 min total |
| Explanation / follow-up | 300 s / 90 s |
| Exams per day | 3 |
| After a fail | 24 h cooldown (none in practice mode) |
| Audio per user per day | 45 min |
| Failed tries on one answer | 3, then the exam closes as a technical failure (never a fail, but it uses a try) |

## States

`AWAITING_EXPLANATION`, `ANALYZING`, `AWAITING_ANSWER`, `GRADING`, `COMPLETED`, `EXPIRED`, `ABANDONED`, `FAILED_TECHNICAL`. The UI renders whatever state the server sends (`src/features/voice-exam/lib/examStates.js` mirrors `lib/constants.js`).

## Data

- `voice_exam_rubrics`: per layer, groups with a question and a hidden checklist. Only `reviewed: true` rubrics are used. The checklist never reaches the client; only group titles do.
- `voice_exam_attempts`: state, turns (text, whether spoken, audio seconds), grades, result, flags, tokens used, billed Whisper seconds, consent time.
- Events: `voice_exam_started`, `voice_exam_submitted` (with per-subtopic outcomes and second-opinion counts).

## Modes

- **Graded:** the first time on a layer. A pass gives the badge. A fail starts the 24 h cooldown.
- **Practice:** the layer is already verified. A fail costs only the try.
- **Spoken vs typed:** the result stores whether every answer was spoken. The badge shows it.

## What is needed

1. **Rubrics beyond the 15 fullstack paths,** hand-reviewed. No reviewed rubric means no exam on that layer.
2. **Per-turn signals, review-only:** time to start speaking, words per minute, tab leaves, paste attempts, Whisper confidence. See `VOICE_EXAM_INTEGRITY.md`.
3. **Follow-ups built from the learner's own words,** not fixed text per subtopic.
4. **A decision on typed answers:** lower tier, practice only, or the same as spoken.
5. **A free re-record when Whisper's confidence is low,** so a misheard technical term doesn't fail an honest learner.
6. **Time limits set from pilot data.** Today they're guesses. Add a short thinking window and a minimum answer length.
7. **Extra time on request,** recorded on the attempt, for non-native speakers and disabilities.
8. **An admin review screen** for flagged attempts: transcript, signals, concept grades. `flagged` is set today but nothing shows it.
9. **The page's limits read from `shared/`,** so the intro screen can't differ from the server.
10. **Pass rate per subtopic,** watched after the pilot: a subtopic almost nobody passes is usually a badly written criterion.

## Not needed now

Voice biometrics, storing audio, webcam, an exam that unlocks layers.

## Future ideas (noted 2026-12-13, not decided)

**Voice AI progress review: learn, prove, sell.** A learner learns a topic, proves they understand it by explaining it aloud, and that proof is what they show to employers. As noted by the owner, the idea has three parts:

1. **Progress review by voice.** Spoken explanations of topics are graded against the topic's ideas, so progress over time is visible per topic, not only per layer exam.
2. **Data collection** of voices and topic explanations, to learn how people explain a topic and where they go wrong.
3. **Identify voice AI progress.** Meaning to be clarified: tracking a learner's progress from their voice explanations, or telling a real learner's voice from a synthetic one.

Open questions before any of this is built:
- What "sell" means: selling the learner's proven skill to employers (the recruiter side, see `docs/founder/business-model.md`), or selling voice data. The second is a very different product and needs its own decision.
- This conflicts with "Not needed now" above (voice biometrics, storing audio). Collecting voices means storing audio, which needs its own opt-in consent separate from the exam consent, a way to delete it, a stated purpose, and a legal review (voice can be biometric data) before the first recording is kept.
- Whether a learner owns their explanations, and whether they can opt out and keep the badge.
