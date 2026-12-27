# Exam System: separate tests, one rulebook

> Written 2026-12-09. What the exam feature is, how its tests are kept apart, and what is still needed. Cheating defenses are in `EXAM_INTEGRITY.md`, `VOICE_EXAM_INTEGRITY.md`, `CAPSTONE.md` and `CODING_CHALLENGES.md`. The voice exam has its own doc: `VOICE_EXAM.md`.

## Why separate tests

Each test proves a different thing, so each has its own rules, data and result. Mixing them makes it unclear what a pass means. Rule: **one test, one purpose, one module.**

| Test | Proves | Pass does | Module | Rules |
| --- | --- | --- | --- | --- |
| **Layer test** (multiple choice) | The learner studied the layer | **Unlocks the next layer** (the only thing that does) | `backend/modules/exams` | `shared/exam.js` |
| **Voice exam** | The learner can explain it live, unprompted | Gives the **Verified** badge on that layer; unlocks nothing | `backend/modules/voice-exam` | `voice-exam/lib/constants.js` |
| **Capstone defense** | The learner understands their own project | Capstone pass and certificate | `backend/modules/capstone` | in the module |
| **Arena challenge** | The learner can write working code | XP, mastery evidence | `backend/modules/coding-challenges` | in the module |

## Rules that hold for every test

- **The server decides.** Score, pass, timer and unlock are server-side. No route accepts a client score or a client pass.
- **Answer keys never leave the server.** Questions are shuffled per attempt.
- **XP only through `awardXp`; evidence only through `recomputeMastery`.** A test never writes either directly.
- **Gaps become weak spots,** on a pass too. A proven subtopic closes the weak spot.
- **Integrity signals are review flags.** They never change a grade (the layer test's tab-leave rule is the one exception).
- **Say what the test proves, and no more.** The multiple choice test is practice and self-diagnosis. Only the voice exam and the defense are "defended".

## XP

- **Layer test:** 50 XP on the first pass, plus 25 more at 90%+ (`examXp`). First pass only, once per layer: retakes feed mastery and weak spots, never XP.
- **Voice exam:** pays no XP. The badge is the reward; paying for grades waits until grading is calibrated.
- **Capstone:** 300 once per track. **Team defense:** 300 once per member per team.
- **Teach-back explanation:** the idea is XP for a passing explanation, but LLM grading is not calibrated yet (κ target 0.7), so it stays off.
- **One ledger:** every award goes through `awardXp` (`backend/services/progress/xpService.js`), once per user + kind + source. XP is never written directly.
- **Never:** XP to unlock a layer, to skip the cooldown, or to buy extra attempts. Those undo the integrity work in `EXAM_INTEGRITY.md`. Never XP for "studying" or opening a resource: it rewards clicking and cannot be checked.
- **Never bought:** XP cannot be bought with money, and cannot be turned into money. See `docs/engineering/BILLING.md`.

## How tests fit the learning system

From `LEARNING_SYSTEM.md`. A track is layers, then a capstone and its defense. A layer is lessons, then the layer test.

- **Progress is recorded by the system, never ticked by hand.** Passing the layer test marks every lesson in that layer done.
- **Results feed one learner model.** Every test result goes to mastery (`recomputeMastery`). Gaps become weak spots, and weak topics come back in the daily warm-up after 1, 3, 7 and 14 days. A weak explanation marks a topic `shaky`.
- **Voice is optional for the pilot (decision D1).** It gives a "Verified" badge and is not a gate: gating users before we know they want the product only adds friction.
- **Layer ids are permanent** (`mern-5`). Exams, rubrics, challenges and saved progress all use them. A layer can grow inside but is never split or renumbered.
- **Pilot scope is MERN layers 1 to 3** (decided 2026-10-20), tests, challenges and capstone together. 60 test questions per layer are written (`docs/exam-prompts/fullstack/mern-output.md`); importing and hand-checking them is still pending.
- **Tests expose lesson gaps.** If an exam or challenge asks for something no lesson teaches, that's a coverage hole in the lesson, not a harder test. Use the question banks as input to the layer audit.
- **A test must not check what the lesson gets wrong.** The known bug is `mern-3` "Synthetic events and event pooling" (React 17 removed pooling). Check the bank for questions that assume it when the topic is fixed.
- **Stale in `LEARNING_SYSTEM.md`:** it lists the voice defense as frozen and as stage 8. The voice exam is live, so that table needs updating.

## What is needed

**Separation**
1. **One place that says what each test proves.** This table is it. Keep it in step with the code, and let the UI copy (exam intro, badge, certificate) match it.
2. **A shared shape for integrity events.** The layer test, capstone and Arena each store leaves and pastes their own way. One event shape (`type`, `at`, `attemptId`, `testKind`) lets one review screen read all of them.
3. **Rules in `shared/` where the page shows them.** The layer test does this already. The voice exam's limits (time, tries) are shown on the intro screen and should be read from `shared/` too, so the page can't drift from the server.

**Layer test**
4. Re-seed the banks to 60 per layer and hand-check them, MERN layers 1 to 3 first (the pilot). Live layers may still serve the old 15.
5. Varied wording of each question per attempt, on top of the reviewed bank.

**Voice exam**
6. Rubrics for more than the 15 fullstack paths. A layer with no reviewed rubric has no voice exam.
7. Everything in `VOICE_EXAM.md` under "What is needed".

**Review**
8. One admin review screen for flagged attempts across all tests (today there is none for voice exams or Arena flags).
9. A flag policy: flag, review, live check, hold the badge. See `VOICE_EXAM_INTEGRITY.md`.

**Data**
10. Per-test pass rates and time taken, from `trackEvent`, so limits and thresholds are set from data after the pilot.
11. Watch the two pilot numbers next to the tests: lesson completion and 7-day return. If a layer's test pass rate is low while lesson completion is also low, the lessons are the problem, not the test.

## Not needed now

Webcam proctoring, voice biometrics, one combined "exam" that mixes the test types.
